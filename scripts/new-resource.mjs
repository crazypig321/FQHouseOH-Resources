import fs from 'node:fs'
import path from 'node:path'
import { RESOURCES_DIR, RESOURCE_TYPES } from './lib/resources.mjs'

function parseArgs(argv) {
  const out = {}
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
    }
  }
  return out
}

const args = parseArgs(process.argv.slice(2))
const type = args.type
const id = args.id
const name = args.name || id
const author = args.author || 'your-name'
const today = new Date().toISOString().slice(0, 10)

if (!type || !id) {
  console.error('用法：node scripts/new-resource.mjs --type <类型> --id <资源id> --name "资源名称" [--author "作者"]')
  console.error(`可用类型：${RESOURCE_TYPES.map((t) => t.key).join(', ')}`)
  process.exit(1)
}
if (!RESOURCE_TYPES.some((t) => t.key === type)) {
  console.error(`未知类型：${type}；可用类型：${RESOURCE_TYPES.map((t) => t.key).join(', ')}`)
  process.exit(1)
}
if (!/^[a-z0-9][a-z0-9-]{1,47}$/.test(id)) {
  console.error('id 只能包含小写字母、数字和连字符，长度 2~48，且以字母或数字开头')
  process.exit(1)
}

const dir = path.join(RESOURCES_DIR, type, id)
if (fs.existsSync(dir)) {
  console.error(`目录已存在：${dir}`)
  process.exit(1)
}
fs.mkdirSync(dir, { recursive: true })

const meta = {
  schema: 'fqhouse-resource@1',
  type,
  id,
  name,
  version: '1.0.0',
  description: `${name}（请填写不超过 200 字的资源说明）`,
  author,
  tags: [],
  license: 'MIT',
  updatedAt: today
}

const payloadTemplates = {
  'book-source': {
    bookSourceName: name,
    bookSourceUrl: 'https://example.com',
    bookSourceGroup: '示例',
    bookSourceType: 0,
    enabled: true,
    enabledExplore: false,
    header: '',
    loginUrl: '',
    searchUrl: '',
    exploreUrl: '',
    ruleSearch: {},
    ruleExplore: {},
    ruleBookInfo: {},
    ruleToc: {},
    ruleContent: {}
  },
  theme: {
    magic: 'fqhouse-reader-theme',
    version: 1,
    exportedAt: Date.now(),
    themes: [
      {
        name: name.slice(0, 12),
        lightBgColor: '#F6F1E7',
        lightFontColor: '#1F2329',
        lightFontSize: 0,
        lightFontIndex: -1,
        lightLineHeight: 0,
        lightDialogue: { override: false },
        darkBgColor: '#121212',
        darkFontColor: '#9AA0A6',
        darkFontSize: 0,
        darkFontIndex: -1,
        darkLineHeight: 0,
        darkDialogue: { override: false }
      }
    ]
  },
  'ai-rule': {
    kind: 'recognize',
    name: name.slice(0, 40),
    description: '',
    prompt: '',
    roles: [],
    exclude: [],
    genderVoices: []
  },
  'tts-engine': {
    name: name.slice(0, 80),
    url: 'https://example.com/tts?text={{speakText}}&rate={{speedRate}}',
    method: 'GET',
    format: 'auto',
    maxChars: 280
  },
  'voice-cast': {
    s: 'voiceCast',
    v: [
      {
        id: `vc-${id}`,
        name: name.slice(0, 32),
        narratorEngineId: '',
        roles: [],
        pool: []
      }
    ],
    e: []
  },
  'replace-rule': [
    {
      id: `rr-${id}-1`,
      pattern: '请填写要匹配的文本或正则',
      replacement: '',
      isRegex: false,
      enabled: true,
      bookId: '',
      createdAt: Date.now()
    }
  ]
}

let payloadFile = ''
if (type === 'font') {
  meta.font = {
    file: 'font.ttf',
    format: 'ttf',
    family: name.slice(0, 64),
    language: 'zh-CN',
    previewText: '春风又绿江南岸，明月何时照我还。'
  }
  payloadFile = 'font.ttf'
} else if (type === 'theme') {
  payloadFile = 'data.fqtheme'
} else {
  payloadFile = 'data.json'
}

fs.writeFileSync(path.join(dir, 'meta.json'), JSON.stringify(meta, null, 2) + '\n', 'utf8')
if (type !== 'font') {
  fs.writeFileSync(path.join(dir, payloadFile), JSON.stringify(payloadTemplates[type], null, 2) + '\n', 'utf8')
}

console.log(`✓ 已创建资源目录：resources/${type}/${id}/`)
console.log(`  1. 编辑 meta.json（名称 / 版本 / 说明 / 作者 / 标签 / 许可）`)
if (type === 'font') {
  console.log(`  2. 将字体文件放到 resources/${type}/${id}/font.ttf（或修改 meta.font.file 指向实际文件名）`)
} else {
  console.log(`  2. 编辑 ${payloadFile}（可直接使用 FQHouseOH 导出/导入的原生 JSON 格式）`)
}
console.log(`  3. 运行 npm run validate 校验，再提交 PR`)
