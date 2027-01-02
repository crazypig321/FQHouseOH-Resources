import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import Ajv from 'ajv'
import addFormats from 'ajv-formats'

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
export const RESOURCES_DIR = path.join(ROOT, 'resources')
export const SCHEMAS_DIR = path.join(ROOT, 'schemas')
export const PUBLIC_RESOURCES_DIR = path.join(ROOT, 'docs', 'public', 'resources')

/** 七类资源定义（type → 载荷文件、应用入口、目录页）。 */
export const RESOURCE_TYPES = [
  {
    key: 'book-source',
    label: 'Legado 书源',
    description: '兼容 Legado（开源阅读）格式的书源 JSON，可在书源页粘贴、导入文件或网络导入。',
    payload: () => 'data.json',
    payloadKind: 'json',
    importHint: 'FQHouseOH → 书源页 → 右上角 + → 粘贴 / 导入 JSON 文件 / 网络导入',
    schema: 'book-source.data.schema.json'
  },
  {
    key: 'theme',
    label: '阅读主题',
    description: '项目专属 .fqtheme 阅读主题文件，支持浅色/深色双模式与对话高亮配置。',
    payload: () => 'data.fqtheme',
    payloadKind: 'file',
    importHint: 'FQHouseOH → 阅读主题页 → 右上角 + → 导入主题文件',
    schema: 'theme.data.schema.json'
  },
  {
    key: 'font',
    label: '阅读字体',
    description: '阅读页自定义字体（ttf/otf/ttc），放入 fonts 目录后在字体设置中选择使用。',
    payload: (meta) => (meta && meta.font ? meta.font.file : ''),
    payloadKind: 'font',
    importHint: 'FQHouseOH → 阅读页 → 字体 → 添加字体（选择下载的字体文件）',
    schema: null
  },
  {
    key: 'ai-rule',
    label: 'AI 规则',
    description: '分角色朗读 AI 识别规则（recognize）与 AI 音色分配规则（assign）。',
    payload: () => 'data.json',
    payloadKind: 'json',
    importHint: 'FQHouseOH → 分角色朗读 → AI 规则仓库 → 右上角 + → 粘贴 JSON / 导入文件 / 网络导入',
    schema: 'ai-rule.data.schema.json'
  },
  {
    key: 'tts-engine',
    label: 'TTS 引擎配置',
    description: 'FQHouseOH httpTTS 在线朗读引擎配置（兼容 Legado httpTTS 子集），不含任何密钥。',
    payload: () => 'data.json',
    payloadKind: 'json',
    importHint: 'FQHouseOH → 朗读引擎页 → 添加/导入引擎 → 粘贴 / 导入文件 / 网络导入',
    schema: 'tts-engine.data.schema.json'
  },
  {
    key: 'voice-cast',
    label: '分角色朗读方案',
    description: '.fqvoice.json 格式的方案配置，含旁白引擎、角色音色绑定、随机音色池与引用引擎。',
    payload: () => 'data.json',
    payloadKind: 'json',
    importHint: 'FQHouseOH → 分角色朗读方案页 → 导入方案文件（选择 data.json）',
    schema: 'voice-cast.data.schema.json'
  },
  {
    key: 'replace-rule',
    label: '正文替换规则',
    description: '阅读正文替换规则数组（普通文本 / 正则，可全局或按书生效）。',
    payload: () => 'data.json',
    payloadKind: 'json',
    importHint: 'FQHouseOH → 正文规则页 → 右上角 + → 输入添加 / 文件导入 / 网络导入',
    schema: 'replace-rule.data.schema.json'
  }
]

export const TYPE_KEYS = RESOURCE_TYPES.map((t) => t.key)

export const FONT_MAX_BYTES = 30 * 1024 * 1024
export const THEME_BG_MAX_BYTES = 16 * 1024 * 1024

/** 与 FQHouseOH 工程 FqVoiceCastConfig 中写死密钥特征一致。 */
export const SECRET_HINT =
  /(bearer\s+[A-Za-z0-9._+/-]{8,}|sk-[A-Za-z0-9_-]{8,}|(api[_-]?key|access[_-]?key|secret|authorization|token)["'\s=:_-]{1,4}[A-Za-z0-9+/_-]{8,})/i

const ajv = new Ajv({ allErrors: true, strict: false })
addFormats(ajv)

const schemaCache = new Map()
export function getValidator(name) {
  if (schemaCache.has(name)) {
    return schemaCache.get(name)
  }
  const file = path.join(SCHEMAS_DIR, name)
  const schema = JSON.parse(fs.readFileSync(file, 'utf8'))
  const validate = ajv.compile(schema)
  schemaCache.set(name, validate)
  return validate
}

function fmtAjvErrors(errors) {
  return (errors || []).map((e) => {
    const loc = e.instancePath ? `${e.instancePath}` : '(root)'
    return `${loc} ${e.message}`.trim()
  })
}

function isObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

function asArray(v) {
  return Array.isArray(v) ? v : null
}

export function readJson(file) {
  const text = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '')
  return JSON.parse(text)
}

/** 扫描 resources/<type>/<id>/ 目录，返回按 type 分组列表。 */
export function scanResourceDirs() {
  const result = {}
  for (const type of TYPE_KEYS) {
    result[type] = []
    const typeDir = path.join(RESOURCES_DIR, type)
    if (!fs.existsSync(typeDir)) {
      continue
    }
    for (const entry of fs.readdirSync(typeDir, { withFileTypes: true })) {
      if (!entry.isDirectory() || entry.name.startsWith('.') || entry.name.startsWith('_')) {
        continue
      }
      result[type].push(entry.name)
    }
    result[type].sort()
  }
  return result
}

function listFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => e.name)
    .sort()
}

function scanSecrets(engine, errors, prefix) {
  const chunks = []
  if (typeof engine.url === 'string') chunks.push(engine.url)
  if (typeof engine.body === 'string') chunks.push(engine.body)
  if (isObject(engine.headers)) {
    for (const [k, v] of Object.entries(engine.headers)) {
      if (typeof v === 'string') chunks.push(`${k}: ${v}`)
    }
  }
  for (const chunk of chunks) {
    if (SECRET_HINT.test(chunk)) {
      errors.push(`${prefix} 疑似写死密钥或凭证，请改用 token 声明（由用户在应用内填写）`)
      break
    }
  }
}

function validateEnginesList(list, errors, prefix, { allowTokenValueEmpty = false } = {}) {
  list.forEach((engine, i) => {
    const p = `${prefix}[${i}]`
    if (!isObject(engine)) return
    const method = typeof engine.method === 'string' ? engine.method : undefined
    if (method !== undefined && method !== method.toUpperCase()) {
      errors.push(`${p}.method 需为大写 GET / POST`)
    }
    if (engine.format !== undefined && !['auto', 'mp3', 'wav'].includes(engine.format)) {
      errors.push(`${p}.format 只能是 auto / mp3 / wav`)
    }
    const styles = asArray(engine.styles) || []
    const styleValues = new Set()
    styles.forEach((s, si) => {
      if (isObject(s) && typeof s.value === 'string') {
        if (styleValues.has(s.value)) errors.push(`${p}.styles[${si}].value 重复：${s.value}`)
        styleValues.add(s.value)
      }
    })
    if (typeof engine.styleValue === 'string' && engine.styleValue.length > 0 && styles.length > 0
      && !styleValues.has(engine.styleValue)) {
      errors.push(`${p}.styleValue 不在 styles 声明列表中`)
    }
    if (engine.tokenValue !== undefined && engine.tokenValue !== '') {
      errors.push(`${p}.tokenValue 必须留空或省略（严禁提交密钥）`)
    }
    if (!allowTokenValueEmpty && engine.tokenValue !== undefined) {
      errors.push(`${p}.tokenValue 不应出现在引擎配置中`)
    }
    scanSecrets(engine, errors, p)
  })
}

function validateThemePayload(data, errors) {
  if (!isObject(data)) return
  const themes = asArray(data.themes) || []
  themes.forEach((theme, ti) => {
    const p = `themes[${ti}]`
    for (const mode of ['light', 'dark']) {
      const idx = theme[`${mode}FontIndex`]
      const family = theme[`${mode}SystemFontFamily`]
      if (idx === 4 && (!family || family.trim().length === 0)) {
        errors.push(`${p}.${mode}FontIndex=4（系统字体）时必须填写 ${mode}SystemFontFamily`)
      }
      for (const key of ['HeaderOffset', 'FooterOffset']) {
        const ov = theme[`${mode}${key}On`]
        if (ov !== undefined && typeof ov !== 'boolean') {
          errors.push(`${p}.${mode}${key}On 必须是布尔值`)
        }
        const v = theme[`${mode}${key}`]
        if (v !== undefined && (!Number.isInteger(v) || v < -20 || v > 20)) {
          errors.push(`${p}.${mode}${key} 必须是 -20~20 的整数（单位 vp）`)
        }
      }
      const sideOn = theme[`${mode}SideAvoidOn`]
      if (sideOn !== undefined && typeof sideOn !== 'boolean') {
        errors.push(`${p}.${mode}SideAvoidOn 必须是布尔值`)
      }
      const sideAvoid = theme[`${mode}SideAvoid`]
      if (sideAvoid !== undefined && (!Number.isInteger(sideAvoid) || sideAvoid < 0 || sideAvoid > 60)) {
        errors.push(`${p}.${mode}SideAvoid 必须是 0~60 的整数（单位 vp）`)
      }
      const bg = theme[`${mode}BgData`]
      if (typeof bg === 'string' && bg.length > 0) {
        if (!/^[A-Za-z0-9+/=\r\n]+$/.test(bg)) {
          errors.push(`${p}.${mode}BgData 不是合法 base64`)
        } else {
          const bytes = Buffer.from(bg, 'base64').length
          if (bytes > THEME_BG_MAX_BYTES) {
            errors.push(`${p}.${mode}BgData 超过 16MB 上限（当前 ${bytes} 字节）`)
          }
        }
      }
      const dialogue = theme[`${mode}Dialogue`]
      if (isObject(dialogue) && dialogue.override === true) {
        if (typeof dialogue.color !== 'string' || dialogue.color.length === 0) {
          errors.push(`${p}.${mode}Dialogue 覆盖全局时 color 不能为空`)
        }
        if (!dialogue.bgOn && !dialogue.underlineOn && !dialogue.fontColorOn) {
          errors.push(`${p}.${mode}Dialogue 覆盖全局时至少开启底色/下划线/字色之一`)
        }
      }
    }
    if (theme.lightFontIndex === undefined) {
      // 缺省由应用回退跟随全局，合法
    }
  })
}

function validateAiRulesPayload(data, errors, warnings) {
  let rules = []
  if (Array.isArray(data)) {
    rules = data
  } else if (isObject(data) && Array.isArray(data.rules)) {
    rules = data.rules
  } else if (isObject(data)) {
    rules = [data]
  }
  rules.forEach((rule, ri) => {
    if (!isObject(rule)) return
    const p = rules.length > 1 ? `rules[${ri}]` : 'rule'
    const kindRaw = typeof rule.kind === 'string' ? rule.kind.trim().toLowerCase() : ''
    const kind = kindRaw === 'assign' || kindRaw === 'assignment' || kindRaw === '分配' ? 'assign' : 'recognize'
    const prompt = typeof rule.prompt === 'string' ? rule.prompt.trim() : ''
    const roles = asArray(rule.roles) || []
    const exclude = asArray(rule.exclude) || []
    const genderVoices = asArray(rule.genderVoices) || []
    if (prompt.length === 0 && roles.length === 0 && exclude.length === 0 && genderVoices.length === 0) {
      errors.push(`${p} prompt / roles / exclude / genderVoices 至少有一项非空`)
    }
    if (kind === 'recognize' && genderVoices.length > 0) {
      warnings.push(`${p} 是识别规则（recognize），genderVoices 不参与拼接，建议留空`)
    }
    if (kind === 'assign' && exclude.length > 0) {
      warnings.push(`${p} 是音色分配规则（assign），exclude 不参与分配，建议留空`)
    }
    const roleNames = new Set()
    for (const role of roles) {
      if (!isObject(role)) continue
      if (roleNames.has(role.name)) errors.push(`${p}.roles 角色名重复：${role.name}`)
      roleNames.add(role.name)
      const aliases = asArray(role.aliases) || []
      const aliasSet = new Set()
      for (const a of aliases) {
        if (aliasSet.has(a)) errors.push(`${p}.roles「${role.name}」别名重复：${a}`)
        aliasSet.add(a)
      }
      const roleTags = asArray(role.tags) || []
      const roleTagSet = new Set()
      for (const tag of roleTags) {
        if (roleTagSet.has(tag)) warnings.push(`${p}.roles「${role.name}」特点标签重复：${tag}`)
        roleTagSet.add(tag)
      }
      const ageRaw = typeof role.age === 'string' ? role.age.trim().toLowerCase() : ''
      if (ageRaw.length > 0 && ageRaw !== 'unknown'
        && !/child|young|middle|elder|童|孩|老|翁|叟|妪|媪|中年|壮|妇人|大叔|少|青|姑娘|小伙/.test(ageRaw)) {
        warnings.push(`${p}.roles「${role.name}」age「${role.age}」无法识别为 child/young/middle/elder，导入后按未指定处理`)
      }
    }
    const excludeSet = new Set()
    for (const w of exclude) {
      if (excludeSet.has(w)) errors.push(`${p}.exclude 排除词重复：${w}`)
      excludeSet.add(w)
    }
    const gvGenders = new Set()
    for (const gv of genderVoices) {
      if (!isObject(gv)) continue
      const g = gv.gender === '男' ? 'male' : gv.gender === '女' ? 'female' : gv.gender
      if (gvGenders.has(g)) errors.push(`${p}.genderVoices 性别重复：${gv.gender}`)
      gvGenders.add(g)
    }
  })
}

function validateTtsPayload(data, errors) {
  if (!isObject(data) && !Array.isArray(data)) return
  const list = Array.isArray(data) ? data : [data]
  validateEnginesList(list, errors, 'engine', { allowTokenValueEmpty: false })
}

function validateVoiceCastPayload(data, errors, warnings) {
  if (!isObject(data)) return
  const engines = asArray(data.e) || []
  validateEnginesList(engines, errors, 'e', { allowTokenValueEmpty: true })
  const engineIds = new Set()
  engines.forEach((e, i) => {
    if (isObject(e) && typeof e.id === 'string') {
      if (engineIds.has(e.id)) errors.push(`e[${i}].id 重复：${e.id}`)
      engineIds.add(e.id)
    }
  })
  const casts = asArray(data.v) || []
  const castIds = new Set()
  casts.forEach((cast, ci) => {
    if (!isObject(cast)) return
    const p = `v[${ci}]`
    if (typeof cast.id === 'string') {
      if (castIds.has(cast.id)) errors.push(`v[${ci}].id 重复：${cast.id}`)
      castIds.add(cast.id)
    }
    const roleIds = new Set()
    const roleNames = new Set()
    const roles = asArray(cast.roles) || []
    roles.forEach((role, ri) => {
      if (!isObject(role)) return
      if (roleIds.has(role.id)) errors.push(`${p}.roles[${ri}].id 重复：${role.id}`)
      roleIds.add(role.id)
      if (roleNames.has(role.name)) errors.push(`${p}.roles[${ri}].name 重复：${role.name}`)
      roleNames.add(role.name)
      const eid = role.engineId
      if (typeof eid === 'string' && eid.length > 0 && !engineIds.has(eid)) {
        warnings.push(`${p}.roles[${ri}]「${role.name}」引用的引擎 ${eid} 未包含在 e 列表中（仅当接收方本机已有该引擎时可用）`)
      }
    })
    const pool = asArray(cast.pool) || []
    pool.forEach((item, pi) => {
      if (isObject(item) && typeof item.engineId === 'string' && !engineIds.has(item.engineId)) {
        warnings.push(`${p}.pool[${pi}] 引用的引擎 ${item.engineId} 未包含在 e 列表中`)
      }
    })
    const narrator = cast.narratorEngineId
    if (typeof narrator === 'string' && narrator.length > 0 && !engineIds.has(narrator)) {
      warnings.push(`${p}.narratorEngineId=${narrator} 未包含在 e 列表中（仅当接收方本机已有该引擎时可用）`)
    }
  })
}

function validateBookSourcePayload(data, errors, warnings) {
  const list = Array.isArray(data) ? data : [data]
  const urls = new Set()
  list.forEach((src, i) => {
    if (!isObject(src)) return
    const p = list.length > 1 ? `sources[${i}]` : 'source'
    const url = typeof src.bookSourceUrl === 'string' ? src.bookSourceUrl.trim() : ''
    if (urls.has(url)) errors.push(`${p}.bookSourceUrl 重复：${url}`)
    urls.add(url)
    const hasRule = isObject(src.ruleSearch) || isObject(src.ruleExplore)
      || isObject(src.ruleBookInfo) || isObject(src.ruleToc) || isObject(src.ruleContent)
    if (!hasRule) warnings.push(`${p} 未定义任何 ruleSearch/ruleExplore/ruleBookInfo/ruleToc/ruleContent`)
  })
}

function validateReplaceRulesPayload(data, errors) {
  const list = asArray(data) || []
  const ids = new Set()
  list.forEach((rule, i) => {
    if (!isObject(rule)) return
    const p = `rules[${i}]`
    if (typeof rule.id === 'string') {
      if (ids.has(rule.id)) errors.push(`${p}.id 重复：${rule.id}`)
      ids.add(rule.id)
    }
    if (rule.isRegex === true && typeof rule.pattern === 'string') {
      try {
        new RegExp(rule.pattern)
      } catch (e) {
        errors.push(`${p}.pattern 不是合法正则：${e.message}`)
      }
    }
  })
}

function validateFontFile(meta, dir, errors) {
  const font = meta.font
  if (!isObject(font)) return null
  const file = font.file
  const filePath = path.join(dir, file)
  if (!fs.existsSync(filePath)) {
    errors.push(`缺少字体文件 ${file}`)
    return null
  }
  const stat = fs.statSync(filePath)
  if (stat.size === 0) errors.push(`字体文件 ${file} 为空`)
  if (stat.size > FONT_MAX_BYTES) errors.push(`字体文件 ${file} 超过 30MB（当前 ${stat.size} 字节）`)
  const ext = path.extname(file).slice(1).toLowerCase()
  if (ext !== font.format) errors.push(`font.format=${font.format} 与文件扩展名 .${ext} 不一致`)
  const head = Buffer.alloc(4)
  const fd = fs.openSync(filePath, 'r')
  try {
    fs.readSync(fd, head, 0, 4, 0)
  } finally {
    fs.closeSync(fd)
  }
  const hex = head.toString('hex')
  const ascii = head.toString('latin1')
  const ok = hex === '00010000' || ascii === 'true' || ascii === 'OTTO' || ascii === 'ttcf'
  if (!ok) errors.push(`字体文件 ${file} 文件头异常，不是有效的 ttf/otf/ttc 字体`)
  return { file, size: stat.size }
}

function summarize(type, meta, payload, fontInfo) {
  if (type === 'book-source') {
    const list = Array.isArray(payload) ? payload : [payload]
    return { count: list.length, items: list.map((s) => s && s.bookSourceName).filter(Boolean).slice(0, 8) }
  }
  if (type === 'theme') {
    const themes = (payload && payload.themes) || []
    return {
      count: themes.length,
      items: themes.map((t) => t.name).filter(Boolean).slice(0, 8),
      dualMode: themes.every((t) => (t.lightBgColor || t.lightBgData) && (t.darkBgColor || t.darkBgData))
    }
  }
  if (type === 'font') {
    return {
      family: meta.font.family,
      format: meta.font.format,
      size: fontInfo ? fontInfo.size : 0,
      previewText: meta.font.previewText
    }
  }
  if (type === 'ai-rule') {
    let rules = []
    if (Array.isArray(payload)) rules = payload
    else if (payload && Array.isArray(payload.rules)) rules = payload.rules
    else if (payload) rules = [payload]
    const kinds = [...new Set(rules.map((r) => {
      const k = String(r.kind || '').toLowerCase()
      return (k === 'assign' || k === 'assignment' || k === '分配') ? 'assign' : 'recognize'
    }))]
    return { count: rules.length, kinds, items: rules.map((r) => r.name).filter(Boolean).slice(0, 8) }
  }
  if (type === 'tts-engine') {
    const list = Array.isArray(payload) ? payload : [payload]
    return { count: list.length, items: list.map((e) => e && (e.name || e.url)).filter(Boolean).slice(0, 8) }
  }
  if (type === 'voice-cast') {
    const casts = (payload && payload.v) || []
    return {
      count: casts.length,
      items: casts.map((c) => c.name).filter(Boolean).slice(0, 8),
      roleCount: casts.reduce((n, c) => n + ((c.roles && c.roles.length) || 0), 0),
      engineCount: ((payload && payload.e) || []).length
    }
  }
  if (type === 'replace-rule') {
    const rules = Array.isArray(payload) ? payload : []
    return {
      count: rules.length,
      regexCount: rules.filter((r) => r.isRegex === true).length,
      items: rules.map((r) => r.pattern).filter(Boolean).slice(0, 5)
    }
  }
  return {}
}

/**
 * 校验单个资源目录。
 * @returns {{errors: string[], warnings: string[], meta: any, payload: any, payloadFile: string, summary: any}}
 */
export function validateResource(type, id) {
  const errors = []
  const warnings = []
  const def = RESOURCE_TYPES.find((t) => t.key === type)
  if (!def) {
    return { errors: [`未知资源类型：${type}`], warnings, meta: null, payload: null, payloadFile: '', summary: {} }
  }
  const dir = path.join(RESOURCES_DIR, type, id)
  if (!fs.existsSync(dir)) {
    return { errors: [`目录不存在：resources/${type}/${id}`], warnings, meta: null, payload: null, payloadFile: '', summary: {} }
  }

  const metaPath = path.join(dir, 'meta.json')
  if (!fs.existsSync(metaPath)) {
    return { errors: ['缺少 meta.json'], warnings, meta: null, payload: null, payloadFile: '', summary: {} }
  }
  let meta
  try {
    meta = readJson(metaPath)
  } catch (e) {
    return { errors: [`meta.json 不是有效 JSON：${e.message}`], warnings, meta: null, payload: null, payloadFile: '', summary: {} }
  }
  const validateMeta = getValidator('meta.schema.json')
  if (!validateMeta(meta)) {
    for (const msg of fmtAjvErrors(validateMeta.errors)) errors.push(`meta.json ${msg}`)
  }
  if (isObject(meta)) {
    if (meta.type !== type) errors.push(`meta.type=${meta.type} 与目录类型 ${type} 不一致`)
    if (meta.id !== id) errors.push(`meta.id=${meta.id} 与目录名 ${id} 不一致`)
  }

  let payload = null
  let payloadFile = ''
  let fontInfo = null

  if (type === 'font') {
    fontInfo = validateFontFile(meta, dir, errors)
    payloadFile = meta.font && meta.font.file ? meta.font.file : ''
  } else {
    payloadFile = def.payload(meta)
    const payloadPath = path.join(dir, payloadFile)
    if (!fs.existsSync(payloadPath)) {
      errors.push(`缺少载荷文件 ${payloadFile}`)
    } else {
      try {
        payload = readJson(payloadPath)
      } catch (e) {
        errors.push(`${payloadFile} 不是有效 JSON：${e.message}`)
      }
    }
    if (payload !== null && def.schema) {
      const validate = getValidator(def.schema)
      if (!validate(payload)) {
        for (const msg of fmtAjvErrors(validate.errors)) errors.push(`${payloadFile} ${msg}`)
      }
      if (type === 'theme') validateThemePayload(payload, errors)
      if (type === 'ai-rule') validateAiRulesPayload(payload, errors, warnings)
      if (type === 'tts-engine') validateTtsPayload(payload, errors)
      if (type === 'voice-cast') validateVoiceCastPayload(payload, errors, warnings)
      if (type === 'book-source') validateBookSourcePayload(payload, errors, warnings)
      if (type === 'replace-rule') validateReplaceRulesPayload(payload, errors)
    }
  }

  // 目录文件白名单，防止夹带无关/敏感文件
  const allowed = new Set(['meta.json', 'README.md', payloadFile].filter(Boolean))
  for (const f of listFiles(dir)) {
    if (!allowed.has(f)) errors.push(`目录内存在多余文件：${f}`)
  }

  const summary = payload !== null || type === 'font' ? summarize(type, meta, payload, fontInfo) : {}
  return { errors, warnings, meta, payload, payloadFile, summary, dir }
}

/** 校验全部资源，返回 {items, errors, warnings}。 */
export function validateAll() {
  const scanned = scanResourceDirs()
  const items = []
  const errors = []
  const warnings = []
  const seenGlobal = new Map()
  for (const type of TYPE_KEYS) {
    for (const id of scanned[type]) {
      const res = validateResource(type, id)
      if (res.errors.length > 0) {
        for (const e of res.errors) errors.push(`[${type}/${id}] ${e}`)
      }
      if (res.warnings.length > 0) {
        for (const w of res.warnings) warnings.push(`[${type}/${id}] ${w}`)
      }
      if (res.meta) {
        const gid = `${res.meta.type}:${res.meta.id}`
        if (seenGlobal.has(gid)) errors.push(`[${type}/${id}] 与 ${seenGlobal.get(gid)} 资源标识重复`)
        seenGlobal.set(gid, `${type}/${id}`)
      }
      if (res.meta && res.errors.length === 0) {
        items.push({
          type,
          id,
          meta: res.meta,
          payloadFile: res.payloadFile,
          summary: res.summary,
          dir: res.dir
        })
      }
    }
  }
  return { items, errors, warnings, scanned }
}

export function buildCatalog(items, typeMeta = RESOURCE_TYPES) {
  const counts = {}
  for (const item of items) counts[item.type] = (counts[item.type] || 0) + 1
  const catalogItems = items.map((item) => {
    const m = item.meta
    const dirRel = `resources/${item.type}/${item.id}/`
    return {
      type: item.type,
      id: item.id,
      name: m.name,
      version: m.version,
      description: m.description,
      author: m.author,
      tags: m.tags || [],
      license: m.license,
      updatedAt: m.updatedAt,
      aiGenerated: m.aiGenerated === true,
      minAppVersion: m.minAppVersion || '',
      homepage: m.homepage || '',
      notes: m.notes || '',
      dir: dirRel,
      payload: item.payloadFile ? `${dirRel}${item.payloadFile}` : '',
      payloadFile: item.payloadFile,
      payloadKind: (RESOURCE_TYPES.find((t) => t.key === item.type) || {}).payloadKind || 'json',
      summary: item.summary || {}
    }
  })
  catalogItems.sort((a, b) => {
    const ta = TYPE_KEYS.indexOf(a.type)
    const tb = TYPE_KEYS.indexOf(b.type)
    if (ta !== tb) return ta - tb
    return a.name.localeCompare(b.name, 'zh-CN')
  })
  return {
    schema: 'fqhouse-resource-catalog@1',
    generatedAt: new Date().toISOString(),
    types: typeMeta.map((t) => ({
      key: t.key,
      label: t.label,
      description: t.description,
      importHint: t.importHint,
      payloadKind: t.payloadKind,
      count: counts[t.key] || 0
    })),
    resources: catalogItems
  }
}
