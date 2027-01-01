import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { ROOT, RESOURCES_DIR, TYPE_KEYS, validateResource } from './lib/resources.mjs'

const token = process.env.GH_TOKEN || process.env.GITHUB_TOKEN || ''
const repoFull = process.env.GITHUB_REPOSITORY || ''
const issueNumber = process.env.ISSUE_NUMBER || ''
const dryRun = process.env.PUBLISH_DRY_RUN === '1'
const bodyFile = process.env.ISSUE_BODY_FILE || ''

async function gh(method, apiPath, body) {
  const res = await fetch(`https://api.github.com${apiPath}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
      'X-GitHub-Api-Version': '2022-11-28'
    },
    body: body === undefined ? undefined : JSON.stringify(body)
  })
  const text = await res.text()
  let data = null
  try {
    data = text ? JSON.parse(text) : null
  } catch (e) {
    data = text
  }
  if (!res.ok) {
    throw new Error(`${method} ${apiPath} -> HTTP ${res.status}: ${data && data.message ? data.message : text}`)
  }
  return data
}

function runGit(args) {
  const res = spawnSync('git', args, { cwd: ROOT, encoding: 'utf8' })
  if (res.status !== 0) {
    throw new Error(`git ${args.join(' ')} 失败：${(res.stderr || res.stdout || '').trim()}`)
  }
  return (res.stdout || '').trim()
}

function extractSection(body, headingPattern) {
  const re = new RegExp(`^###\\s*(?:${headingPattern})[^\\n]*\\r?\\n([\\s\\S]*?)(?=^###\\s|^##\\s|\\n##\\s|(?![\\s\\S]))`, 'mi')
  const m = body.match(re)
  if (!m) return null
  let content = m[1].trim()
  const fence = content.match(/```(?:json)?\s*\r?\n([\s\S]*?)```/i)
  if (fence) content = fence[1].trim()
  return content
}

function extractFontUrl(body) {
  const section = extractSection(body, '字体文件')
  if (!section) return ''
  const urls = section.match(/https?:\/\/[^\s<>()"'\]]+/g) || []
  for (const raw of urls) {
    const url = raw.replace(/[.,;!?]+$/, '')
    // 排除示例/占位链接或明显不是文件下载的地址
    if (!/example\.(com|org)|pan\.baidu\.com|lanzou|aliyundrive|123pan/i.test(url)) {
      return url
    }
  }
  return ''
}

function parseIssueBody(body) {
  const metaText = extractSection(body, 'meta\\.json')
  if (!metaText) throw new Error('未找到 `### meta.json` 段落的 JSON 内容')
  const payloadText = extractSection(body, '载荷内容')
  let meta
  try {
    meta = JSON.parse(metaText.replace(/^\uFEFF/, ''))
  } catch (e) {
    throw new Error(`meta.json 解析失败：${e.message}`)
  }
  if (!meta || typeof meta !== 'object' || Array.isArray(meta)) {
    throw new Error('meta.json 不是对象')
  }
  if (!TYPE_KEYS.includes(meta.type)) {
    throw new Error(`不支持的资源类型：${meta.type}`)
  }
  if (meta.type === 'font') {
    const fontUrl = extractFontUrl(body)
    if (!fontUrl) {
      throw new Error('字体资源需要在 Issue 的「### 字体文件」段落中提供可直接下载的字体文件链接（GitHub Issue 附件不支持 .ttf/.otf/.ttc，请使用公开仓库 Raw / jsDelivr 等直链；不支持需要打开网页的网盘链接；或改用 PR / CLI 直接上传字体文件）')
    }
    return { meta, payload: null, fontUrl }
  }
  if (!payloadText) {
    throw new Error('未找到 `### 载荷内容` 段落。载荷过大被精简时无法自动发布，请将载荷文件上传附件或链接后手动合并')
  }
  let payload
  try {
    payload = JSON.parse(payloadText.replace(/^\uFEFF/, ''))
  } catch (e) {
    throw new Error(`载荷 JSON 解析失败：${e.message}`)
  }
  return { meta, payload }
}

const FONT_FILE_MAX_BYTES = 30 * 1024 * 1024

async function downloadFontFile(url) {
  const res = await fetch(url, {
    redirect: 'follow',
    headers: { 'User-Agent': 'FQHouseOH-Resources-Bot' }
  })
  if (!res.ok) {
    throw new Error(`字体文件下载失败：HTTP ${res.status}`)
  }
  const len = Number(res.headers.get('content-length') || 0)
  if (len > FONT_FILE_MAX_BYTES) {
    throw new Error(`字体文件超过 30MB 上限（Content-Length ${len}）`)
  }
  const buf = Buffer.from(await res.arrayBuffer())
  if (buf.length === 0) throw new Error('字体文件内容为空')
  if (buf.length > FONT_FILE_MAX_BYTES) {
    throw new Error(`字体文件超过 30MB 上限（当前 ${(buf.length / 1024 / 1024).toFixed(1)} MB）`)
  }
  return buf
}

function writeResource(meta, payload, fontBuffer = null) {
  const type = meta.type
  const id = String(meta.id || '')
  if (!/^[a-z0-9][a-z0-9-]{1,47}$/.test(id)) {
    throw new Error('meta.id 格式不正确')
  }
  let payloadName = 'data.json'
  if (type === 'theme') {
    payloadName = 'data.fqtheme'
  } else if (type === 'font') {
    const fontFile = meta.font && typeof meta.font.file === 'string' ? meta.font.file : ''
    if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}\.(ttf|otf|ttc)$/.test(fontFile)) {
      throw new Error('meta.font.file 格式不正确')
    }
    if (!fontBuffer) throw new Error('缺少字体文件内容')
    payloadName = fontFile
  }
  const dir = path.join(RESOURCES_DIR, type, id)
  const existed = fs.existsSync(dir)
  const backup = []
  if (existed) {
    for (const name of fs.readdirSync(dir)) {
      backup.push({ name, content: fs.readFileSync(path.join(dir, name)) })
    }
  }
  fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(path.join(dir, 'meta.json'), JSON.stringify(meta, null, 2) + '\n', 'utf8')
  if (type === 'font') {
    fs.writeFileSync(path.join(dir, payloadName), fontBuffer)
  } else {
    fs.writeFileSync(path.join(dir, payloadName), JSON.stringify(payload, null, 2) + '\n', 'utf8')
  }
  const res = validateResource(type, id)
  if (res.errors.length > 0) {
    // 回滚写入
    if (existed) {
      for (const name of fs.readdirSync(dir)) {
        const keep = backup.some((b) => b.name === name)
        if (!keep) fs.rmSync(path.join(dir, name), { force: true })
      }
      for (const b of backup) fs.writeFileSync(path.join(dir, b.name), b.content)
    } else {
      fs.rmSync(dir, { recursive: true, force: true })
    }
    throw new Error('资源校验未通过：\n- ' + res.errors.join('\n- '))
  }
  return { type, id, dir, payloadName, existed, backup, warnings: res.warnings }
}

async function main() {
  let issue = null
  let body = ''
  let issueTitle = ''

  if (dryRun && bodyFile) {
    body = fs.readFileSync(bodyFile, 'utf8')
    issueTitle = '(dry-run)'
  } else {
    if (!token || !repoFull || !issueNumber) {
      throw new Error('缺少 GH_TOKEN / GITHUB_REPOSITORY / ISSUE_NUMBER 环境变量')
    }
    const [owner, repo] = repoFull.split('/')
    issue = await gh('GET', `/repos/${owner}/${repo}/issues/${issueNumber}`)
    if (issue.pull_request) {
      console.log('目标不是 Issue，跳过')
      return
    }
    const labels = (issue.labels || []).map((l) => (typeof l === 'string' ? l : l.name))
    if (labels.includes('resource-published')) {
      console.log('Issue 已发布过（resource-published），跳过')
      return
    }
    body = issue.body || ''
    issueTitle = issue.title || ''
  }

  const comment = async (text) => {
    if (dryRun || !issue) return
    const [owner, repo] = repoFull.split('/')
    await gh('POST', `/repos/${owner}/${repo}/issues/${issueNumber}/comments`, { body: text })
  }

  const addLabel = async (name) => {
    if (dryRun || !issue) return
    const [owner, repo] = repoFull.split('/')
    try {
      await gh('POST', `/repos/${owner}/${repo}/issues/${issueNumber}/labels`, { labels: [name] })
    } catch (e) {
      console.warn(`添加标签 ${name} 失败：${e.message}`)
    }
  }

  const closeIssue = async () => {
    if (dryRun || !issue) return
    const [owner, repo] = repoFull.split('/')
    try {
      await gh('PATCH', `/repos/${owner}/${repo}/issues/${issueNumber}`, { state: 'closed', state_reason: 'completed' })
    } catch (e) {
      console.warn(`关闭 Issue 失败：${e.message}`)
    }
  }

  try {
    const parsed = parseIssueBody(body)
    const meta = parsed.meta
    const payload = parsed.payload
    let fontBuffer = null
    if (meta.type === 'font') {
      console.log(`正在下载字体文件：${parsed.fontUrl}`)
      fontBuffer = await downloadFontFile(parsed.fontUrl)
    }
    const written = writeResource(meta, payload, fontBuffer)
    if (written.warnings.length > 0) {
      console.log(`⚠ 警告 ${written.warnings.length} 条：`)
      for (const w of written.warnings) console.log(`  - ${w}`)
    }

    if (dryRun) {
      // dry-run 不留下任何改动
      if (written.existed) {
        for (const name of fs.readdirSync(written.dir)) {
          if (!written.backup.some((b) => b.name === name)) fs.rmSync(path.join(written.dir, name), { force: true })
        }
        for (const b of written.backup) fs.writeFileSync(path.join(written.dir, b.name), b.content)
      } else {
        fs.rmSync(written.dir, { recursive: true, force: true })
      }
      console.log(`✓ dry-run 校验通过：resources/${written.type}/${written.id}/${written.payloadName}`)
      return
    }

    const relDir = `resources/${written.type}/${written.id}`
    runGit(['config', 'user.name', 'github-actions[bot]'])
    runGit(['config', 'user.email', '41898282+github-actions[bot]@users.noreply.github.com'])
    runGit(['add', relDir])
    const staged = runGit(['diff', '--cached', '--name-only']).split(/\r?\n/).filter(Boolean)
    const unexpected = staged.filter((f) => !f.startsWith(relDir + '/'))
    if (unexpected.length > 0) {
      throw new Error(`出现预期之外的改动文件：${unexpected.join(', ')}`)
    }
    if (staged.length === 0) {
      await comment(`资源内容与仓库现有 \`${relDir}\` 完全一致，无需更新。`)
      await addLabel('resource-published')
      await closeIssue()
      return
    }
    runGit(['commit', '-m', `${written.existed ? 'update' : 'add'}(${written.type}): ${written.id} - ${meta.name} (from issue #${issueNumber})`])
    const newSha = runGit(['rev-parse', '--short', 'HEAD'])
    runGit(['push', 'origin', 'HEAD:main'])

    // GITHUB_TOKEN 的 push 不会触发其他 workflow，这里显式派发 Pages 部署
    try {
      const [owner, repo] = repoFull.split('/')
      await gh('POST', `/repos/${owner}/${repo}/actions/workflows/deploy.yml/dispatches`, { ref: 'main' })
    } catch (e) {
      console.warn(`派发部署工作流失败（可稍后手动重跑 Deploy）：${e.message}`)
    }

    try {
      await comment(
        `✅ 已自动发布并提交到 \`main\`（commit \`${newSha}\`）：\n\n- 目录：\`${relDir}/\`\n- 名称：${meta.name}\n- 版本：${meta.version}\n\nGitHub Actions 会自动重新构建并部署站点，稍后即可在资源库看到该资源。`
      )
      await addLabel('resource-published')
      await closeIssue()
    } catch (e) {
      console.warn(`已提交但回写 Issue 状态失败（可忽略）：${e.message}`)
    }
    console.log(`✓ 已发布 resources/${written.type}/${written.id}（${newSha}）`)
  } catch (e) {
    console.error(e.message)
    try {
      await comment(
        `❌ 自动发布失败，请修正后由维护者重新操作：\n\n\`\`\`\n${e.message}\n\`\`\`\n\n修正后请给本 Issue 重新打 \`approved\` 标签或在评论中回复 \`/publish\`。`
      )
      await addLabel('needs-fix')
    } catch (inner) {
      console.warn(`回写 Issue 失败：${inner.message}`)
    }
    process.exitCode = 1
  }
}

main().catch((e) => {
  console.error(e.message)
  process.exit(1)
})
