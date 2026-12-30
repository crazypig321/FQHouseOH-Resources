import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { ROOT, RESOURCES_DIR, TYPE_KEYS, readJson, validateAll } from './lib/resources.mjs'

function parseArgs(argv) {
  const out = { _: [] }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a.startsWith('--')) {
      const key = a.slice(2)
      const next = argv[i + 1]
      if (next && !next.startsWith('--')) {
        out[key] = next
        i++
      } else {
        out[key] = true
      }
    } else {
      out._.push(a)
    }
  }
  return out
}

function quoteWinArg(a) {
  return /[\s"&|<>^]/.test(a) ? `"${a.replace(/"/g, '\\"')}"` : a
}

function run(cmd, args) {
  let res = spawnSync(cmd, args, {
    cwd: ROOT,
    encoding: 'utf8',
    windowsHide: true
  })
  if (res.error && res.error.code === 'ENOENT' && process.platform === 'win32') {
    res = spawnSync(cmd + '.cmd', args.map(quoteWinArg), {
      cwd: ROOT,
      encoding: 'utf8',
      windowsHide: true,
      shell: true
    })
  }
  return {
    status: res.status,
    stdout: res.stdout || '',
    stderr: res.stderr || '',
    error: res.error
  }
}

function ensureGh() {
  const probe = run('gh', ['--version'])
  if (probe.error || probe.status !== 0) {
    console.error('未检测到 GitHub CLI（gh）。')
    console.error('请先安装并登录：')
    console.error('  winget install --id GitHub.cli -e')
    console.error('  gh auth login')
    console.error('安装后重新运行 npm run submit 即可，无需在网页填写 Token。')
    process.exit(1)
  }
  const auth = run('gh', ['auth', 'status'])
  if (auth.status !== 0) {
    console.error('GitHub CLI 尚未登录，请先运行：gh auth login')
    if (auth.stderr) console.error(auth.stderr.trim())
    process.exit(1)
  }
}

let ghTempSeq = 0
function ghApi(method, apiPath, body) {
  const args = ['api', '--method', method, apiPath]
  let tmpFile = ''
  try {
    if (body !== undefined) {
      ghTempSeq += 1
      tmpFile = path.join(os.tmpdir(), `fq-gh-body-${process.pid}-${Date.now()}-${ghTempSeq}.json`)
      fs.writeFileSync(tmpFile, JSON.stringify(body), 'utf8')
      args.push('--input', tmpFile)
    }
    const res = run('gh', args)
    if (res.status !== 0) {
      const err = new Error((res.stderr || res.stdout || `gh api ${method} ${apiPath} 失败`).trim())
      err.isGhError = true
      throw err
    }
    const text = res.stdout.trim()
    if (!text) return null
    try {
      return JSON.parse(text)
    } catch (e) {
      return text
    }
  } finally {
    if (tmpFile) {
      try { fs.unlinkSync(tmpFile) } catch (e) { /* ignore */ }
    }
  }
}

function detectRepo(override) {
  if (override && typeof override === 'string') return override
  const res = run('git', ['remote', 'get-url', 'origin'])
  const url = (res.stdout || '').trim()
  const m = url.match(/github\.com[:/]+([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+?)(?:\.git)?$/)
  if (m) return `${m[1]}/${m[2]}`
  return 'crazypig321/FQHouseOH-Resources'
}

function detectTargets(args) {
  const type = typeof args.type === 'string' ? args.type : ''
  const id = typeof args.id === 'string' ? args.id : ''
  if (type && id) return [{ type, id }]

  if (args._.length > 0) {
    return args._.map((spec) => {
      const parts = spec.replace(/\\/g, '/').split('/')
      const ti = parts.findIndex((p) => TYPE_KEYS.includes(p))
      if (ti < 0 || !parts[ti + 1]) {
        console.error(`无法解析资源标识：${spec}（示例：ai-rule/my-rule 或 resources/ai-rule/my-rule）`)
        process.exit(1)
      }
      return { type: parts[ti], id: parts[ti + 1] }
    })
  }

  // 未指定参数：自动收集 resources/ 下有未提交改动的资源目录
  const targets = []
  for (const t of TYPE_KEYS) {
    const typeDir = path.join(RESOURCES_DIR, t)
    if (!fs.existsSync(typeDir)) continue
    for (const entry of fs.readdirSync(typeDir, { withFileTypes: true })) {
      if (!entry.isDirectory() || entry.name.startsWith('.') || entry.name.startsWith('_')) continue
      const rel = `resources/${t}/${entry.name}`
      const st = run('git', ['status', '--porcelain', '--', rel])
      if ((st.stdout || '').trim().length > 0) targets.push({ type: t, id: entry.name })
    }
  }
  return targets
}

function listResourceFiles(type, id) {
  const dir = path.join(RESOURCES_DIR, type, id)
  const files = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isFile() || entry.name.startsWith('.')) continue
    const abs = path.join(dir, entry.name)
    files.push({
      rel: `resources/${type}/${id}/${entry.name}`,
      abs
    })
  }
  return files.sort((a, b) => a.rel.localeCompare(b.rel))
}

function main() {
  const args = parseArgs(process.argv.slice(2))
  ensureGh()

  const { errors, warnings } = validateAll()
  if (warnings.length > 0) {
    console.log(`⚠ 警告 ${warnings.length} 条：`)
    for (const w of warnings) console.log(`  - ${w}`)
  }
  if (errors.length > 0) {
    console.error('✗ 资源校验失败，请先修复：')
    for (const e of errors) console.error(`  - ${e}`)
    process.exit(1)
  }

  const targets = detectTargets(args)
  if (targets.length === 0) {
    console.error('未找到要提交的资源。用法：')
    console.error('  npm run submit -- ai-rule/my-rule')
    console.error('  或 npm run submit -- --type ai-rule --id my-rule')
    console.error('  或先在 resources/<type>/<id>/ 下创建/修改资源后直接运行 npm run submit（自动收集有改动的资源）')
    process.exit(1)
  }

  const repoFull = detectRepo(args.repo)
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repoFull)) {
    console.error(`目标仓库格式应为 owner/repo：${repoFull}`)
    process.exit(1)
  }
  const [owner, repoName] = repoFull.split('/')

  try {
    const repo = ghApi('GET', `repos/${owner}/${repoName}`)
    const base = repo.default_branch || 'main'
    const refData = ghApi('GET', `repos/${owner}/${repoName}/git/ref/heads/${base}`)
    const baseCommitSha = refData.object.sha
    const baseCommit = ghApi('GET', `repos/${owner}/${repoName}/git/commits/${baseCommitSha}`)
    const baseTreeSha = baseCommit.tree.sha

    for (const target of targets) {
      const { type, id } = target
      const dir = path.join(RESOURCES_DIR, type, id)
      if (!fs.existsSync(dir)) {
        throw new Error(`资源目录不存在：resources/${type}/${id}`)
      }
      const meta = readJson(path.join(dir, 'meta.json'))
      const metaPath = `resources/${type}/${id}/meta.json`

      let exists = false
      try {
        ghApi('GET', `repos/${owner}/${repoName}/contents/${metaPath}?ref=${base}`)
        exists = true
      } catch (e) {
        if (!/\b404\b|Not Found/i.test(e.message)) throw e
      }

      const files = listResourceFiles(type, id)
      const treeItems = []
      for (const f of files) {
        const buf = fs.readFileSync(f.abs)
        const blob = ghApi('POST', `repos/${owner}/${repoName}/git/blobs`, {
          content: buf.toString('base64'),
          encoding: 'base64'
        })
        treeItems.push({ path: f.rel, mode: '100644', type: 'blob', sha: blob.sha })
      }

      const tree = ghApi('POST', `repos/${owner}/${repoName}/git/trees`, {
        base_tree: baseTreeSha,
        tree: treeItems
      })
      const branch = `resource-submit/${type}-${id}-${Date.now().toString(36)}`
      const commitMsg = `${exists ? 'update' : 'add'}(${type}): ${id} - ${meta.name}`
      const newCommit = ghApi('POST', `repos/${owner}/${repoName}/git/commits`, {
        message: commitMsg,
        tree: tree.sha,
        parents: [baseCommitSha]
      })
      ghApi('POST', `repos/${owner}/${repoName}/git/refs`, {
        ref: `refs/heads/${branch}`,
        sha: newCommit.sha
      })

      const fileList = files.map((f) => `- \`${f.rel}\``).join('\n')
      const prBody = [
        '## 资源投稿（GitHub CLI 提交）',
        '',
        `- 资源类型：\`${type}\``,
        `- 资源 id：\`${id}\``,
        `- 资源名称：${meta.name}`,
        `- 版本：${meta.version}`,
        `- 作者：${meta.author}`,
        `- 许可：${meta.license}`,
        `- 标签：${(meta.tags || []).join('、') || '（无）'}`,
        `- AI 生成：${meta.aiGenerated ? '是' : '否'}`,
        `- 更新已有资源：${exists ? '是' : '否'}`,
        '',
        '### 资源说明',
        '',
        meta.description,
        '',
        '### 备注',
        '',
        meta.notes || '（无）',
        '',
        '### 本次提交文件',
        '',
        fileList,
        '',
        '### 自检',
        '',
        '- [x] 已通过 `npm run validate` 本地校验（由 submit-resource 脚本检查）',
        '- [x] 不含任何密钥、Token、Cookie、账号密码',
        '- [ ] 已在 FQHouseOH 中按导入说明实测可用',
        '',
        '> 本 PR 由 `npm run submit`（GitHub CLI 登录态）自动创建，合并前请以 GitHub Actions 校验结果与人工审核为准。'
      ].join('\n')

      const pr = ghApi('POST', `repos/${owner}/${repoName}/pulls`, {
        title: `${exists ? 'update' : 'add'}(${type}): ${id} - ${meta.name}`,
        head: branch,
        base,
        body: prBody
      })
      console.log(`✓ 已创建 PR #${pr.number}：${pr.html_url}`)
      console.log(`  分支：${branch}`)
    }
  } catch (e) {
    console.error(`✗ 提交失败：${e.message}`)
    console.error('请检查：gh auth login 的账号对目标仓库有写入权限（Contents 与 Pull requests），以及网络是否可用。')
    process.exit(1)
  }
}

main()
