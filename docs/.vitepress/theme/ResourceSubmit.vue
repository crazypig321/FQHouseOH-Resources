<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import {
  SUBMIT_RESOURCE_TYPES,
  getTypeDef,
  validateMeta,
  validatePayload,
  utf8ToBase64,
  bytesToBase64,
  parseTags,
  todayStr,
  FONT_MAX_BYTES
} from './submitCore.js'

const API = 'https://api.github.com'
const TOKEN_KEY = 'fq_submit_token'

const type = ref('ai-rule')
const typeDef = computed(() => getTypeDef(type.value))

const meta = reactive({
  id: '',
  name: '',
  version: '1.0.0',
  description: '',
  author: '',
  tagsText: '',
  license: 'MIT',
  updatedAt: todayStr(),
  aiGenerated: true,
  notes: ''
})

const fontMeta = reactive({
  family: '',
  language: 'zh-CN',
  previewText: ''
})

const payloadMode = ref('paste')
const payloadText = ref('')
const payloadFile = ref(null)
const fontFile = ref(null)
const fontFileInfo = ref(null)
const lightBgImg = ref(null)
const darkBgImg = ref(null)
const themeBgError = ref('')
const copiedBg = ref('')

const token = ref('')
const authUser = ref('')
const repoInput = ref('crazypig321/FQHouseOH-Resources')

const busy = ref('')
const errors = ref([])
const warnings = ref([])
const result = ref(null)

const submitMode = ref('issue')
const issueContent = ref('')
const issueUrl = ref('')
const issuePrefilled = ref(true)
const issueCopied = ref(false)
const issueOpened = ref(false)
const issueTooLarge = ref(false)
const issuePayloadSize = ref(0)

watch(type, () => {
  payloadText.value = ''
  payloadFile.value = null
  fontFile.value = null
  fontFileInfo.value = null
  errors.value = []
  warnings.value = []
  result.value = null
  issueContent.value = ''
  issueOpened.value = false
  issueTooLarge.value = false
  issuePayloadSize.value = 0
  revokeBgUrl(lightBgImg.value)
  revokeBgUrl(darkBgImg.value)
  lightBgImg.value = null
  darkBgImg.value = null
  themeBgError.value = ''
  copiedBg.value = ''
})

watch(submitMode, () => {
  errors.value = []
  warnings.value = []
  result.value = null
  issueContent.value = ''
  issueOpened.value = false
  issueCopied.value = false
  issueTooLarge.value = false
  issuePayloadSize.value = 0
})

function useSample() {
  payloadMode.value = 'paste'
  payloadFile.value = null
  payloadText.value = typeDef.value.sample
}

function onPayloadFileChange(e) {
  const f = e.target.files && e.target.files[0] ? e.target.files[0] : null
  payloadFile.value = f
  if (f) payloadText.value = ''
}

async function onFontFileChange(e) {
  const f = e.target.files && e.target.files[0] ? e.target.files[0] : null
  fontFile.value = f
  if (!f) {
    fontFileInfo.value = null
    return
  }
  const info = { name: f.name, size: f.size, magicOk: false, ext: (f.name.split('.').pop() || '').toLowerCase() }
  try {
    const buf = await f.slice(0, 4).arrayBuffer()
    const head = new Uint8Array(buf)
    const hex = Array.from(head).map((b) => b.toString(16).padStart(2, '0')).join('')
    const ascii = String.fromCharCode(...head)
    info.magicOk = hex === '00010000' || ascii === 'true' || ascii === 'OTTO' || ascii === 'ttcf'
  } catch (err) {
    info.magicOk = false
  }
  fontFileInfo.value = info
  if (!fontMeta.family) {
    fontMeta.family = f.name.replace(/\.[^.]+$/, '')
  }
}

function buildMeta() {
  const m = {
    schema: 'fqhouse-resource@1',
    type: type.value,
    id: meta.id.trim(),
    name: meta.name.trim(),
    version: meta.version.trim(),
    description: meta.description.trim(),
    author: meta.author.trim(),
    tags: parseTags(meta.tagsText),
    license: meta.license.trim(),
    updatedAt: meta.updatedAt.trim()
  }
  if (meta.aiGenerated) m.aiGenerated = true
  if (meta.notes.trim()) m.notes = meta.notes.trim()
  if (type.value === 'font') {
    const f = fontFile.value
    const ext = f ? (f.name.split('.').pop() || '').toLowerCase() : ''
    m.font = {
      file: f ? f.name : '',
      format: ext,
      family: fontMeta.family.trim(),
      language: fontMeta.language.trim(),
      previewText: fontMeta.previewText.trim()
    }
  }
  return m
}

async function resolvePayloadText() {
  let text = payloadMode.value === 'file' && payloadFile.value
    ? await payloadFile.value.text()
    : payloadText.value
  if (type.value === 'theme' && (lightBgImg.value || darkBgImg.value) && text && text.trim()) {
    try {
      const data = JSON.parse(text.replace(/^\uFEFF/, ''))
      const themes = data && Array.isArray(data.themes) ? data.themes : null
      if (themes && themes.length > 0) {
        if (lightBgImg.value) themes[0].lightBgData = lightBgImg.value.b64
        if (darkBgImg.value) themes[0].darkBgData = darkBgImg.value.b64
        text = JSON.stringify(data, null, 2)
      }
    } catch (e) {
      // JSON 错误由后续校验统一提示
    }
  }
  return text
}

function revokeBgUrl(rec) {
  if (rec && rec.url) {
    try { URL.revokeObjectURL(rec.url) } catch (e) { /* ignore */ }
  }
}

async function readBgImage(file) {
  if (!file) return null
  if (!/^image\//.test(file.type)) {
    themeBgError.value = `「${file.name}」不是图片文件，请选择 jpg / png / webp 等背景图`
    return null
  }
  if (file.size > 16 * 1024 * 1024) {
    themeBgError.value = `「${file.name}」超过 16MB 上限`
    return null
  }
  const bytes = new Uint8Array(await file.arrayBuffer())
  return { name: file.name, size: file.size, b64: bytesToBase64(bytes), url: URL.createObjectURL(file) }
}

async function onLightBgChange(e) {
  themeBgError.value = ''
  copiedBg.value = ''
  const f = e.target.files && e.target.files[0] ? e.target.files[0] : null
  const rec = await readBgImage(f)
  if (rec || !f) {
    revokeBgUrl(lightBgImg.value)
    lightBgImg.value = rec
  }
}

async function onDarkBgChange(e) {
  themeBgError.value = ''
  copiedBg.value = ''
  const f = e.target.files && e.target.files[0] ? e.target.files[0] : null
  const rec = await readBgImage(f)
  if (rec || !f) {
    revokeBgUrl(darkBgImg.value)
    darkBgImg.value = rec
  }
}

async function copyBgBase64(kind) {
  const rec = kind === 'light' ? lightBgImg.value : darkBgImg.value
  if (!rec) return
  try {
    await navigator.clipboard.writeText(rec.b64)
  } catch (e) {
    const ta = document.createElement('textarea')
    ta.value = rec.b64
    document.body.appendChild(ta)
    ta.select()
    document.execCommand('copy')
    document.body.removeChild(ta)
  }
  copiedBg.value = kind
  setTimeout(() => {
    if (copiedBg.value === kind) copiedBg.value = ''
  }, 2500)
}

async function runValidate() {
  errors.value = []
  warnings.value = []
  const m = buildMeta()
  const metaErrors = validateMeta(m, type.value)
  const text = type.value === 'font' ? '' : await resolvePayloadText()
  const payloadRes = validatePayload(type.value, {
    text,
    fontFileInfo: fontFileInfo.value
  })
  errors.value = [...metaErrors, ...payloadRes.errors]
  warnings.value = payloadRes.warnings
  return errors.value.length === 0
}

async function gh(path, options = {}) {
  const res = await fetch(API + path, {
    method: options.method || 'GET',
    headers: {
      Authorization: `Bearer ${token.value.trim()}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
      'X-GitHub-Api-Version': '2022-11-28'
    },
    body: options.body ? JSON.stringify(options.body) : undefined
  })
  const raw = await res.text()
  let data = null
  try {
    data = raw ? JSON.parse(raw) : null
  } catch (e) {
    data = raw
  }
  if (!res.ok) {
    const msg = data && data.message ? data.message : `HTTP ${res.status}`
    const err = new Error(msg)
    err.status = res.status
    throw err
  }
  return data
}

function friendlyError(e) {
  if (e.status === 401) return 'GitHub Token 无效或已过期，请重新生成并填写'
  if (e.status === 403) return `GitHub 拒绝访问（403）：${e.message}。请确认 Token 具有 public_repo 权限，或稍后重试（可能触发了频率限制）`
  if (e.status === 404) return `仓库或分支不存在（404）：${e.message}。请检查目标仓库地址和 Token 权限`
  return e.message || String(e)
}

async function verifyToken() {
  errors.value = []
  if (!token.value.trim()) {
    errors.value = ['请先填写 GitHub Token']
    return false
  }
  busy.value = '正在验证 Token…'
  try {
    const user = await gh('/user')
    authUser.value = user.login || ''
    if (!meta.author.trim()) meta.author = authUser.value
    try {
      sessionStorage.setItem(TOKEN_KEY, token.value.trim())
    } catch (e) {
      // 会话存储不可用则仅在当前页面使用
    }
    warnings.value = [`已验证 GitHub 账号：${authUser.value}`]
    return true
  } catch (e) {
    authUser.value = ''
    errors.value = [friendlyError(e)]
    return false
  } finally {
    busy.value = ''
  }
}

function clearAuth() {
  authUser.value = ''
  token.value = ''
  try {
    sessionStorage.removeItem(TOKEN_KEY)
  } catch (e) {
    // ignore
  }
}

async function submit() {
  result.value = null
  const ok = await runValidate()
  if (!ok) {
    busy.value = ''
    return
  }
  if (!token.value.trim()) {
    errors.value = ['请先填写 GitHub Token 并验证']
    return
  }
  const repoMatch = repoInput.value.trim().match(/^([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)$/)
  if (!repoMatch) {
    errors.value = ['目标仓库格式应为 owner/repo']
    return
  }
  const owner = repoMatch[1]
  const repoName = repoMatch[2]
  const typeKey = type.value
  const m = buildMeta()

  try {
    busy.value = '正在验证 GitHub 账号…'
    const user = await gh('/user')
    authUser.value = user.login || ''
    if (!meta.author.trim()) m.author = authUser.value

    busy.value = '正在检查目标仓库与分支…'
    const repo = await gh(`/repos/${owner}/${repoName}`)
    const canWrite = repo.permissions && (repo.permissions.push || repo.permissions.admin)
    if (!canWrite) {
      throw new Error(`Token 对仓库 ${owner}/${repoName} 没有写入权限，请检查 Token 的仓库访问权限与 Contents / Pull requests 权限`)
    }
    const base = repo.default_branch || 'main'
    const refData = await gh(`/repos/${owner}/${repoName}/git/ref/heads/${base}`)
    const baseCommitSha = refData.object.sha
    const baseCommit = await gh(`/repos/${owner}/${repoName}/git/commits/${baseCommitSha}`)
    const baseTreeSha = baseCommit.tree.sha

    const metaPath = `resources/${typeKey}/${m.id}/meta.json`
    let exists = false
    busy.value = '正在检查资源是否已存在…'
    try {
      await gh(`/repos/${owner}/${repoName}/contents/${metaPath}?ref=${base}`)
      exists = true
    } catch (e) {
      if (e.status !== 404) throw e
    }

    const files = []
    files.push({
      path: metaPath,
      base64: utf8ToBase64(JSON.stringify(m, null, 2) + '\n')
    })

    busy.value = '正在读取载荷文件…'
    if (typeKey === 'font') {
      const buf = new Uint8Array(await fontFile.value.arrayBuffer())
      files.push({
        path: `resources/${typeKey}/${m.id}/${m.font.file}`,
        base64: bytesToBase64(buf)
      })
    } else {
      const text = await resolvePayloadText()
      files.push({
        path: `resources/${typeKey}/${m.id}/${typeDef.value.payloadFile}`,
        base64: utf8ToBase64(text.trim() + '\n')
      })
    }

    busy.value = '正在上传文件到新分支…'
    const treeItems = []
    for (const f of files) {
      const blob = await gh(`/repos/${owner}/${repoName}/git/blobs`, {
        method: 'POST',
        body: { content: f.base64, encoding: 'base64' }
      })
      treeItems.push({ path: f.path, mode: '100644', type: 'blob', sha: blob.sha })
    }

    const tree = await gh(`/repos/${owner}/${repoName}/git/trees`, {
      method: 'POST',
      body: { base_tree: baseTreeSha, tree: treeItems }
    })

    const branch = `resource-submit/${typeKey}-${m.id}-${Date.now().toString(36)}`
    const commitMsg = `${exists ? 'update' : 'add'}(${typeKey}): ${m.id} - ${m.name}`
    const newCommit = await gh(`/repos/${owner}/${repoName}/git/commits`, {
      method: 'POST',
      body: { message: commitMsg, tree: tree.sha, parents: [baseCommitSha] }
    })

    await gh(`/repos/${owner}/${repoName}/git/refs`, {
      method: 'POST',
      body: { ref: `refs/heads/${branch}`, sha: newCommit.sha }
    })

    busy.value = '正在创建 Pull Request…'
    const tagsLine = (m.tags || []).join('、') || '（无）'
    const prBody = [
      '## 资源投稿（网页提交）',
      '',
      `- 资源类型：\`${typeKey}\`（${typeDef.value.label}）`,
      `- 资源 id：\`${m.id}\``,
      `- 资源名称：${m.name}`,
      `- 版本：${m.version}`,
      `- 作者：${m.author}`,
      `- 许可：${m.license}`,
      `- 标签：${tagsLine}`,
      `- AI 生成：${m.aiGenerated ? '是' : '否'}`,
      `- 更新已有资源：${exists ? '是' : '否'}`,
      `- 提交账号：${authUser.value || user.login}`,
      '',
      '### 资源说明',
      '',
      m.description,
      '',
      '### 备注',
      '',
      m.notes || '（无）',
      '',
      '### 自检',
      '',
      '- [x] 已通过网页端格式与密钥校验（由 ResourceSubmit 自动生成）',
      '- [x] 不含任何密钥、Token、Cookie、账号密码',
      '- [ ] 已在 FQHouseOH 中按导入说明实测可用',
      '',
      '> 本 PR 由资源站网页投稿工具自动创建，合并前请以 GitHub Actions 校验结果与人工审核为准。'
    ].join('\n')

    const pr = await gh(`/repos/${owner}/${repoName}/pulls`, {
      method: 'POST',
      body: {
        title: `${exists ? 'update' : 'add'}(${typeKey}): ${m.id} - ${m.name}`,
        head: branch,
        base,
        body: prBody
      }
    })

    result.value = {
      url: pr.html_url,
      number: pr.number,
      branch,
      exists,
      repo: `${owner}/${repoName}`
    }
    busy.value = ''
  } catch (e) {
    busy.value = ''
    errors.value = [friendlyError(e)]
  }
}

function resetForm() {
  result.value = null
  errors.value = []
  warnings.value = []
}

function parseRepoInput() {
  const repoMatch = repoInput.value.trim().match(/^([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)$/)
  if (!repoMatch) return null
  return { owner: repoMatch[1], repoName: repoMatch[2] }
}

const ISSUE_BODY_LIMIT = 60000

async function prepareIssue() {
  issueContent.value = ''
  issueUrl.value = ''
  issueCopied.value = false
  issueOpened.value = false
  issueTooLarge.value = false
  issuePayloadSize.value = 0
  const ok = await runValidate()
  if (!ok) return false
  const repo = parseRepoInput()
  if (!repo) {
    errors.value = ['目标仓库格式应为 owner/repo']
    return false
  }
  const m = buildMeta()
  const typeKey = type.value
  const headerLines = []
  headerLines.push('## 资源投稿（网页生成）', '')
  headerLines.push(`- 资源类型：\`${typeKey}\`（${typeDef.value.label}）`)
  headerLines.push(`- 资源 id：\`${m.id}\``)
  headerLines.push(`- 资源名称：${m.name}`)
  headerLines.push(`- 作者：${m.author}`)
  headerLines.push(`- 许可：${m.license}`)
  headerLines.push(`- 版本：${m.version}`)
  headerLines.push(`- 标签：${(m.tags || []).join('、') || '（无）'}`)
  headerLines.push(`- AI 生成：${m.aiGenerated ? '是' : '否'}`)
  headerLines.push('')
  headerLines.push('### meta.json', '', '```json', JSON.stringify(m, null, 2), '```', '')

  let payloadSection = []
  let payloadSize = 0
  if (typeKey === 'font') {
    const info = fontFileInfo.value
    payloadSize = info ? info.size : 0
    payloadSection.push('### 字体文件', '')
    payloadSection.push(`- 文件名：\`${m.font.file}\`（${(payloadSize / 1024 / 1024).toFixed(2)} MB，${m.font.format.toUpperCase()}）`)
    payloadSection.push('- GitHub Issue 附件不支持 .ttf/.otf/.ttc 字体文件，请在下方粘贴可直接下载的字体文件直链（如公开仓库 Raw、jsDelivr 等；不支持需打开网页的网盘链接）；有仓库写权限时也可改用「自动创建 PR」或本地 npm run submit 直接上传字体：', '', '<在此粘贴字体文件直链>', '')
  } else {
    const payloadText = (await resolvePayloadText()).trim()
    payloadSize = payloadText.length
    payloadSection.push(`### 载荷内容（${typeDef.value.payloadFile}）`, '', '```json', payloadText, '```', '')
  }

  const tailLines = []
  tailLines.push('### 使用说明 / 测试情况', '', m.notes || m.description || '（无）', '')
  tailLines.push('### 自检', '', '- [x] 已通过网页端格式与密钥校验（由网页投稿工具生成）', '- [x] 不含任何密钥、Token、Cookie、账号密码', '- [ ] 已在 FQHouseOH 中按导入说明实测可用')

  let body = [...headerLines, ...payloadSection, ...tailLines].join('\n')
  issuePayloadSize.value = payloadSize

  if (body.length > ISSUE_BODY_LIMIT) {
    issueTooLarge.value = true
    const compactPayload = typeKey === 'font'
      ? payloadSection
      : [
          `### 载荷文件（${typeDef.value.payloadFile}）`,
          '',
          `载荷共 ${payloadSize} 字符，超过 GitHub Issue 正文 65536 字符上限，已自动省略正文。`,
          '- 请将载荷文件保存为 `' + typeDef.value.payloadFile + '` 后直接拖拽到本 Issue 编辑框上传，或上传到网盘 / GitHub 并提供下载链接：',
          '',
          '<在此拖拽文件或粘贴载荷下载链接>',
          ''
        ]
    body = [
      '## 资源投稿（网页生成 · 载荷较大）',
      '',
      ...headerLines.slice(1),
      ...compactPayload,
      ...tailLines
    ].join('\n')
  }

  issueContent.value = body
  const title = `[资源投稿] ${typeKey}/${m.id} - ${m.name}`
  const baseUrl = `https://github.com/${repo.owner}/${repo.repoName}/issues/new`
  const encodedTitle = encodeURIComponent(title)
  const encodedBody = encodeURIComponent(body)
  const queryPrefill = `?title=${encodedTitle}&body=${encodedBody}&labels=resource-submission`
  // GitHub / 浏览器 URL 长度有限（约 8KB），超长时只能预填标题，正文自动复制由用户粘贴
  if (baseUrl.length + queryPrefill.length <= 7900) {
    issueUrl.value = `${baseUrl}${queryPrefill}`
    issuePrefilled.value = true
  } else {
    issueUrl.value = `${baseUrl}?title=${encodedTitle}&labels=resource-submission`
    issuePrefilled.value = false
  }
  return true
}

async function writeClipboard(text) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch (e) {
    const ta = document.createElement('textarea')
    ta.value = text
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(ta)
    return ok
  }
}

async function openIssue() {
  const ok = await prepareIssue()
  if (!ok) return
  if (!issuePrefilled.value && issueContent.value) {
    // 链接过长无法预填正文：先自动复制正文，用户到 Issue 页 Ctrl+V 即可
    await writeClipboard(issueContent.value)
    issueCopied.value = true
    setTimeout(() => {
      issueCopied.value = false
    }, 4000)
  }
  window.open(issueUrl.value, '_blank', 'noopener')
  issueOpened.value = true
}

async function copyIssueContent() {
  const ok = await prepareIssue()
  if (!ok) return
  await writeClipboard(issueContent.value)
  issueCopied.value = true
  setTimeout(() => {
    issueCopied.value = false
  }, 2500)
}

onMounted(() => {
  try {
    const saved = sessionStorage.getItem(TOKEN_KEY)
    if (saved) token.value = saved
  } catch (e) {
    // ignore
  }
})
</script>

<template>
  <div class="fq-submit">
    <div class="fq-notice">
      填写资源信息与载荷后，可选择两种投稿方式：
      <strong>Issue 投稿（无需 Token）</strong>——打开 GitHub Issue 并自动填好标题与正文（内容超长时自动复制正文并预填标题，粘贴即可），在 GitHub 上点提交即可；
      <strong>自动创建 PR（需 GitHub Token）</strong>——页面直接调用 GitHub API 创建分支并开启 Pull Request。
      Token 只保存在当前浏览器会话（sessionStorage），仅用于请求 <code>api.github.com</code>，不会写入仓库。
    </div>

    <div class="fq-mode-tabs">
      <button
        class="fq-tab"
        :class="{ 'is-active': submitMode === 'issue' }"
        type="button"
        @click="submitMode = 'issue'"
      >方式二：Issue 投稿（无需 Token）</button>
      <button
        class="fq-tab"
        :class="{ 'is-active': submitMode === 'pr' }"
        type="button"
        @click="submitMode = 'pr'"
      >方式一：自动创建 PR（需 GitHub Token）</button>
    </div>

    <section v-if="submitMode === 'pr'" class="fq-panel">
      <h3>1. 连接 GitHub</h3>
      <div class="fq-row">
        <div class="fq-field fq-grow">
          <label class="fq-label" for="fq-token">GitHub Token（必填）</label>
          <input
            id="fq-token"
            v-model="token"
            class="fq-input"
            type="password"
            autocomplete="off"
            placeholder="粘贴你的 GitHub Token"
          />
        </div>
        <div class="fq-field fq-actions-inline">
          <button class="fq-btn is-primary" type="button" :disabled="!!busy" @click="verifyToken">验证 Token</button>
          <button v-if="authUser" class="fq-btn" type="button" :disabled="!!busy" @click="clearAuth">清除</button>
        </div>
      </div>
      <div v-if="authUser" class="fq-ok">已连接 GitHub 账号：<strong>{{ authUser }}</strong></div>
      <details class="fq-details">
        <summary>如何获取 Token？（推荐 Fine-grained Token，或经典 Token）</summary>
        <div class="fq-help">
          <p><strong>方式 A（推荐）：Fine-grained personal access token</strong></p>
          <ol>
            <li>打开 GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token；</li>
            <li>Repository access 选择 <code>Only select repositories</code>，仅勾选目标仓库（默认 <code>crazypig321/FQHouseOH-Resources</code>）；</li>
            <li>Repository permissions 中开启 <code>Contents: Read and write</code> 与 <code>Pull requests: Read and write</code>（Metadata 自动为只读即可）；</li>
            <li>生成后复制以 <code>github_pat_</code> 开头的 Token 粘贴到上方。</li>
          </ol>
          <p><strong>方式 B：Classic token</strong>：Settings → Developer settings → Personal access tokens → Tokens (classic) → Generate new token，勾选 <code>public_repo</code> 即可。</p>
          <p>为了安全，建议只授权本仓库、仅在需要时创建 Token，并在不使用时到 GitHub 撤销。</p>
        </div>
      </details>
    </section>

    <section class="fq-panel">
      <h3>2. 资源信息（meta.json）</h3>
      <div class="fq-row">
        <div class="fq-field fq-grow">
          <label class="fq-label" for="fq-type">资源类型 *</label>
          <select id="fq-type" v-model="type" class="fq-select">
            <option v-for="t in SUBMIT_RESOURCE_TYPES" :key="t.key" :value="t.key">{{ t.label }}</option>
          </select>
        </div>
        <div class="fq-field">
          <label class="fq-label" for="fq-id">资源 id *</label>
          <input id="fq-id" v-model="meta.id" class="fq-input" placeholder="如 my-ai-rule（小写字母/数字/连字符）" />
          <div class="fq-help">资源 id 为资源唯一标识：不同资源请使用不同的 id；如需覆盖更新已有资源，则使用相同 id（并递增版本号）。</div>
        </div>
      </div>

      <div class="fq-row">
        <div class="fq-field fq-grow">
          <label class="fq-label" for="fq-name">名称 *</label>
          <input id="fq-name" v-model="meta.name" class="fq-input" maxlength="40" placeholder="不超过 40 字" />
        </div>
        <div class="fq-field">
          <label class="fq-label" for="fq-version">版本 *</label>
          <input id="fq-version" v-model="meta.version" class="fq-input" placeholder="1.0.0" />
        </div>
        <div class="fq-field">
          <label class="fq-label" for="fq-author">作者 *</label>
          <input id="fq-author" v-model="meta.author" class="fq-input" maxlength="40" placeholder="你的名字" />
        </div>
      </div>

      <div class="fq-field">
        <label class="fq-label" for="fq-desc">说明 *（≤200 字）</label>
        <textarea id="fq-desc" v-model="meta.description" class="fq-textarea" rows="2" maxlength="200" placeholder="资源用途与特点"></textarea>
      </div>

      <div class="fq-row">
        <div class="fq-field fq-grow">
          <label class="fq-label" for="fq-tags">标签（逗号或空格分隔，最多 8 个）</label>
          <input id="fq-tags" v-model="meta.tagsText" class="fq-input" placeholder="例如：AI规则, 识别规则, 通用" />
        </div>
        <div class="fq-field">
          <label class="fq-label" for="fq-license">许可 *</label>
          <input id="fq-license" v-model="meta.license" class="fq-input" placeholder="MIT / OFL-1.1" />
        </div>
        <div class="fq-field">
          <label class="fq-label" for="fq-updated">更新日期 *</label>
          <input id="fq-updated" v-model="meta.updatedAt" class="fq-input" placeholder="YYYY-MM-DD" />
        </div>
      </div>

      <div class="fq-row">
        <label class="fq-check"><input v-model="meta.aiGenerated" type="checkbox" /> AI 生成资源（aiGenerated）</label>
      </div>

      <div class="fq-field">
        <label class="fq-label" for="fq-notes">备注（可选，≤1000 字）</label>
        <textarea id="fq-notes" v-model="meta.notes" class="fq-textarea" rows="2" maxlength="1000" placeholder="适用场景、测试情况、已知限制等"></textarea>
      </div>

      <template v-if="type === 'font'">
        <h4 class="fq-subtitle">字体信息（meta.font）</h4>
        <div class="fq-row">
          <div class="fq-field fq-grow">
            <label class="fq-label" for="fq-family">字体族名 *</label>
            <input id="fq-family" v-model="fontMeta.family" class="fq-input" maxlength="64" placeholder="如 Source Han Serif SC" />
          </div>
          <div class="fq-field">
            <label class="fq-label" for="fq-lang">语言</label>
            <input id="fq-lang" v-model="fontMeta.language" class="fq-input" maxlength="32" placeholder="zh-CN" />
          </div>
          <div class="fq-field fq-grow">
            <label class="fq-label" for="fq-preview">预览文案 *（≤64 字）</label>
            <input id="fq-preview" v-model="fontMeta.previewText" class="fq-input" maxlength="64" placeholder="春风又绿江南岸，明月何时照我还。" />
          </div>
        </div>
      </template>
    </section>

    <div v-if="submitMode === 'issue'" class="fq-ok">
      Issue 投稿无需填写 Token：点击下方「打开 GitHub Issue（自动填好）」后，在已登录 GitHub 的浏览器页面点击 Submit new issue 即可；维护者审核后会代为添加资源目录并合并。
    </div>

    <section class="fq-panel">
      <h3>3. 资源载荷</h3>
      <p class="fq-help">
        {{ typeDef.payloadLabel }}。载荷必须是 FQHouseOH <strong>原生导入格式</strong>，不要额外包一层外壳；
        详细格式与 AI 生成提示词见各类型「资源标准」。
      </p>

      <template v-if="type === 'font'">
        <div class="fq-field">
          <label class="fq-label" for="fq-font-file">字体文件 *（ttf / otf / ttc，≤30MB，文件名仅字母数字._-）</label>
          <input id="fq-font-file" class="fq-input" type="file" accept=".ttf,.otf,.ttc" @change="onFontFileChange" />
        </div>
        <div v-if="fontFileInfo" class="fq-help">
          已选择：{{ fontFileInfo.name }}（{{ (fontFileInfo.size / 1024 / 1024).toFixed(2) }} MB，格式 {{ fontFileInfo.ext.toUpperCase() }}，文件头
          {{ fontFileInfo.magicOk ? '有效' : '异常' }}）
        </div>
      </template>

      <template v-else>
        <div class="fq-mode">
          <label class="fq-check"><input v-model="payloadMode" type="radio" value="paste" /> 粘贴 JSON 文本</label>
          <label class="fq-check"><input v-model="payloadMode" type="radio" value="file" /> 选择本地文件</label>
          <button class="fq-btn" type="button" @click="useSample">填入示例模板</button>
        </div>

        <template v-if="payloadMode === 'paste'">
          <div class="fq-field">
            <label class="fq-label" for="fq-payload">载荷内容 *</label>
            <textarea
              id="fq-payload"
              v-model="payloadText"
              class="fq-textarea fq-code"
              rows="12"
              spellcheck="false"
              placeholder="在此粘贴 data.json / data.fqtheme 的内容"
            ></textarea>
          </div>
        </template>
        <template v-else>
          <div class="fq-field">
            <label class="fq-label" for="fq-payload-file">选择载荷文件 *（{{ typeDef.accept }}）</label>
            <input id="fq-payload-file" class="fq-input" type="file" :accept="typeDef.accept" @change="onPayloadFileChange" />
          </div>
          <div v-if="payloadFile" class="fq-help">已选择：{{ payloadFile.name }}（{{ payloadFile.size }} 字节）</div>
        </template>
      </template>

      <template v-if="type === 'theme'">
        <h4 class="fq-subtitle">主题背景图（可选，自动合并到第 1 个主题）</h4>
        <div class="fq-row">
          <div class="fq-field fq-grow">
            <label class="fq-label" for="fq-theme-light-bg">浅色模式背景图（lightBgData）</label>
            <input id="fq-theme-light-bg" class="fq-input" type="file" accept="image/*" @change="onLightBgChange" />
          </div>
          <div class="fq-field fq-grow">
            <label class="fq-label" for="fq-theme-dark-bg">深色模式背景图（darkBgData）</label>
            <input id="fq-theme-dark-bg" class="fq-input" type="file" accept="image/*" @change="onDarkBgChange" />
          </div>
        </div>
        <div v-if="themeBgError" class="fq-errors"><ul><li>{{ themeBgError }}</li></ul></div>
        <div v-if="lightBgImg || darkBgImg" class="fq-ok">
          已选择：
          <span v-if="lightBgImg">浅色 {{ lightBgImg.name }}（{{ (lightBgImg.size / 1024 / 1024).toFixed(2) }} MB）</span>
          <span v-if="darkBgImg">深色 {{ darkBgImg.name }}（{{ (darkBgImg.size / 1024 / 1024).toFixed(2) }} MB）</span>
          ；校验/提交时会自动转 base64 写入第 1 个主题的 lightBgData / darkBgData。
        </div>
        <div v-if="lightBgImg || darkBgImg" class="fq-row">
          <div v-if="lightBgImg" class="fq-field fq-grow">
            <img class="fq-bg-preview" :src="lightBgImg.url" :alt="lightBgImg.name" />
            <div class="fq-help">浅色 base64：{{ lightBgImg.b64.length }} 字符</div>
            <div class="fq-actions">
              <button class="fq-btn" type="button" @click="copyBgBase64('light')">{{ copiedBg === 'light' ? '已复制 base64' : '复制 base64' }}</button>
            </div>
          </div>
          <div v-if="darkBgImg" class="fq-field fq-grow">
            <img class="fq-bg-preview" :src="darkBgImg.url" :alt="darkBgImg.name" />
            <div class="fq-help">深色 base64：{{ darkBgImg.b64.length }} 字符</div>
            <div class="fq-actions">
              <button class="fq-btn" type="button" @click="copyBgBase64('dark')">{{ copiedBg === 'dark' ? '已复制 base64' : '复制 base64' }}</button>
            </div>
          </div>
        </div>
        <div class="fq-help">
          不需要让 AI 输出 base64：用 DeepSeek 生成配色与结构后，在这里直接选择背景图片即可；单张图解码后不得超过 16MB，
          有背景图时对应的 lightBgColor / darkBgColor 会作为兜底色保留。仅合并到第 1 个主题，多主题请分别合并后再提交。
        </div>
      </template>

      <details class="fq-details">
        <summary>目标仓库（高级，默认 crazypig321/FQHouseOH-Resources）</summary>
        <div class="fq-field">
          <label class="fq-label" for="fq-repo">owner/repo</label>
          <input id="fq-repo" v-model="repoInput" class="fq-input" />
        </div>
        <div class="fq-help">PR 会提交到该仓库的默认分支；如需投稿到 Fork，可改为你的 fork 仓库或上游仓库（需 Token 有写入权限）。</div>
      </details>
    </section>

    <section class="fq-panel">
      <h3>{{ submitMode === 'issue' ? '4. 校验并打开 GitHub Issue' : '4. 校验并提交 PR' }}</h3>
      <div v-if="errors.length" class="fq-errors">
        <strong>校验/提交失败：</strong>
        <ul>
          <li v-for="(e, i) in errors" :key="i">{{ e }}</li>
        </ul>
      </div>
      <div v-if="warnings.length" class="fq-warnings">
        <ul>
          <li v-for="(w, i) in warnings" :key="i">{{ w }}</li>
        </ul>
      </div>

      <template v-if="submitMode === 'issue'">
        <div v-if="issueTooLarge" class="fq-warnings">
          <strong>载荷较大：</strong>当前载荷约 {{ issuePayloadSize.toLocaleString() }} 字符，加上 meta.json 会超过 GitHub Issue 正文 65536 字符上限。
          已自动生成<strong>精简版 Issue 正文</strong>（不含载荷正文），请将载荷文件拖拽到 Issue 编辑框上传或粘贴下载链接；
          更推荐改用「方式一：自动创建 PR」或本地 `npm run submit`（GitHub CLI）提交。
        </div>
        <div v-if="issueOpened" class="fq-result">
          <strong>已打开 GitHub Issue 页面。</strong>
          请在已登录 GitHub 的标签页中检查内容并点击 <em>Submit new issue</em>。
          <template v-if="!issuePrefilled">
            <div class="fq-help">
              内容较长无法通过链接预填正文：已自动复制 Issue 内容并打开带标题的新 Issue 页面，请在新页面正文处按 <strong>Ctrl+V</strong> 粘贴后提交（也可点击下方「复制 Issue 内容」再次复制）。
            </div>
          </template>
        </div>
        <div v-if="issueContent" class="fq-field">
          <div class="fq-help">
            已生成的 Issue 内容（也可手动复制粘贴到 GitHub Issue 表单）：
          </div>
          <pre class="fq-preview" style="max-height: 320px">{{ issueContent }}</pre>
        </div>
        <div class="fq-actions">
          <button class="fq-btn" type="button" :disabled="!!busy" @click="runValidate">仅本地校验</button>
          <button class="fq-btn" type="button" :disabled="!!busy" @click="copyIssueContent">
            {{ issueCopied ? '已复制 Issue 内容' : '复制 Issue 内容' }}
          </button>
          <button class="fq-btn is-primary" type="button" :disabled="!!busy" @click="openIssue">
            打开 GitHub Issue（自动填好 / 超长自动复制）
          </button>
        </div>
      </template>

      <template v-else>
        <div v-if="result" class="fq-result">
          <strong>PR 已创建：</strong>
          <a :href="result.url" target="_blank" rel="noreferrer">#{{ result.number }} {{ result.url }}</a>
          <div class="fq-help">
            分支：<code>{{ result.branch }}</code>；目标仓库：<code>{{ result.repo }}</code>。
            GitHub Actions 会自动校验该 PR；校验通过且审核合并后，资源将出现在资源库。
          </div>
          <div class="fq-help">
            提示：如需继续提交其他资源，<button class="fq-btn" type="button" @click="resetForm">重新填写</button>
          </div>
        </div>

        <div class="fq-actions">
          <button class="fq-btn" type="button" :disabled="!!busy" @click="runValidate">仅本地校验</button>
          <button class="fq-btn is-primary" type="button" :disabled="!!busy" @click="submit">
            {{ busy ? busy : '创建 Pull Request' }}
          </button>
        </div>
      </template>
      <p class="fq-help">
        提交前请确认：不含任何密钥 / Token / Cookie；资源内容与素材有权发布（字体/图片许可允许再分发）；载荷已在 FQHouseOH 中实测可用。
      </p>
    </section>
  </div>
</template>
