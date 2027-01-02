export const SUBMIT_RESOURCE_TYPES = [
  {
    key: 'ai-rule',
    label: 'AI 规则（识别 / 音色分配）',
    payloadFile: 'data.json',
    payloadLabel: '规则 JSON（单条对象 / 数组 / {rules:[]}）',
    accept: '.json,.txt',
    sample: '{\n  "kind": "recognize",\n  "name": "我的识别规则",\n  "description": "规则说明",\n  "prompt": "引号外文字一律判为旁白……",\n  "roles": [],\n  "exclude": [],\n  "genderVoices": []\n}'
  },
  {
    key: 'book-source',
    label: 'Legado 书源',
    payloadFile: 'data.json',
    payloadLabel: 'Legado 书源 JSON（单对象或数组）',
    accept: '.json,.txt',
    sample: '{\n  "bookSourceName": "示例书源",\n  "bookSourceUrl": "https://example.com",\n  "bookSourceType": 0,\n  "enabled": true,\n  "searchUrl": "https://example.com/search?q={{key}}&page={{page}}",\n  "ruleSearch": {},\n  "ruleToc": {},\n  "ruleContent": {}\n}'
  },
  {
    key: 'theme',
    label: '阅读主题（.fqtheme）',
    payloadFile: 'data.fqtheme',
    payloadLabel: '主题文件内容（.fqtheme JSON）',
    accept: '.fqtheme,.json,.txt',
    sample: '{\n  "magic": "fqhouse-reader-theme",\n  "version": 1,\n  "themes": [\n    {\n      "name": "我的主题",\n      "lightBgColor": "#F6F1E7",\n      "lightFontColor": "#1F2329",\n      "lightFontSize": 0,\n      "lightFontIndex": -1,\n      "lightLineHeight": 0,\n      "lightDialogue": { "override": false },\n      "darkBgColor": "#111315",\n      "darkFontColor": "#9AA0A6",\n      "darkFontSize": 0,\n      "darkFontIndex": -1,\n      "darkLineHeight": 0,\n      "darkDialogue": { "override": false }\n    }\n  ]\n}'
  },
  {
    key: 'tts-engine',
    label: 'TTS 引擎配置',
    payloadFile: 'data.json',
    payloadLabel: 'httpTTS 引擎 JSON（单对象或数组，不含密钥）',
    accept: '.json,.txt',
    sample: '{\n  "name": "示例引擎",\n  "url": "https://api.example.com/v1/tts?text={{speakText}}&rate={{speedRate}}",\n  "method": "GET",\n  "format": "mp3",\n  "maxChars": 280\n}'
  },
  {
    key: 'voice-cast',
    label: '分角色朗读方案',
    payloadFile: 'data.json',
    payloadLabel: '方案配置 JSON（{s:"voiceCast", v:[...], e:[...]}）',
    accept: '.json,.txt',
    sample: '{\n  "s": "voiceCast",\n  "v": [\n    {\n      "id": "vc-my-cast",\n      "name": "我的方案",\n      "narratorEngineId": "builtin-edge-xiaoxiao",\n      "roles": [],\n      "pool": []\n    }\n  ],\n  "e": []\n}'
  },
  {
    key: 'replace-rule',
    label: '正文替换规则',
    payloadFile: 'data.json',
    payloadLabel: '替换规则 JSON 数组',
    accept: '.json,.txt',
    sample: '[\n  {\n    "id": "rr-my-rule-1",\n    "pattern": "需要匹配的内容",\n    "replacement": "",\n    "isRegex": false,\n    "enabled": true,\n    "bookId": ""\n  }\n]'
  },
  {
    key: 'font',
    label: '阅读字体（ttf / otf / ttc）',
    payloadFile: '',
    payloadLabel: '字体文件（必填，≤30MB）',
    accept: '.ttf,.otf,.ttc',
    sample: ''
  }
]

export function getTypeDef(type) {
  return SUBMIT_RESOURCE_TYPES.find((t) => t.key === type) || SUBMIT_RESOURCE_TYPES[0]
}

const ID_RE = /^[a-z0-9][a-z0-9-]{1,47}$/
const VERSION_RE = /^[0-9]+\.[0-9]+\.[0-9]+$/
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const FONT_FILE_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}\.(ttf|otf|ttc)$/
const SECRET_HINT = /(bearer\s+[A-Za-z0-9._+/-]{8,}|sk-[A-Za-z0-9_-]{8,}|(api[_-]?key|access[_-]?key|secret|authorization|token)["'\s=:_-]{1,4}[A-Za-z0-9+/_-]{8,})/i

export const FONT_MAX_BYTES = 30 * 1024 * 1024
export const THEME_BG_MAX_BYTES = 16 * 1024 * 1024
export const PAYLOAD_TEXT_MAX = 2 * 1024 * 1024

function isObj(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

function asArr(v) {
  return Array.isArray(v) ? v : null
}

function checkLen(errors, label, value, max) {
  if (value !== undefined && value !== null && typeof value === 'string' && value.length > max) {
    errors.push(`${label} 超过 ${max} 字（当前 ${value.length} 字）`)
  }
}

export function validateMeta(meta, type) {
  const errors = []
  if (!meta || typeof meta !== 'object') return ['meta 数据为空']
  if (!ID_RE.test(meta.id || '')) errors.push('资源 id 只能包含小写字母、数字、连字符，长度 2~48，且以字母或数字开头')
  if (!meta.name || meta.name.length > 40) errors.push('资源名称必填且不超过 40 字')
  if (!VERSION_RE.test(meta.version || '')) errors.push('版本号需为 x.y.z 形式（如 1.0.0）')
  if (!meta.description || meta.description.length > 200) errors.push('资源说明必填且不超过 200 字')
  if (!meta.author || meta.author.length > 40) errors.push('作者必填且不超过 40 字')
  const tags = meta.tags || []
  if (!Array.isArray(tags)) errors.push('标签格式错误')
  else {
    if (tags.length > 8) errors.push('标签最多 8 个')
    const seen = new Set()
    for (const tag of tags) {
      if (typeof tag !== 'string' || tag.length === 0 || tag.length > 16) errors.push('每个标签需为 1~16 字')
      if (seen.has(tag)) errors.push(`标签重复：${tag}`)
      seen.add(tag)
    }
  }
  if (!meta.license || meta.license.length > 40) errors.push('许可必填且不超过 40 字')
  if (!DATE_RE.test(meta.updatedAt || '')) errors.push('更新日期需为 YYYY-MM-DD')
  checkLen(errors, 'notes', meta.notes, 1000)
  checkLen(errors, 'homepage', meta.homepage, 300)
  checkLen(errors, 'minAppVersion', meta.minAppVersion, 20)
  if (type === 'font') {
    const f = meta.font || {}
    if (!FONT_FILE_RE.test(f.file || '')) errors.push('字体文件名只能包含字母/数字/点/下划线/连字符，扩展名必须为 ttf/otf/ttc')
    if (!['ttf', 'otf', 'ttc'].includes(f.format)) errors.push('字体格式必须为 ttf/otf/ttc')
    if (!f.family || f.family.length > 64) errors.push('字体族名必填且不超过 64 字')
    if (!f.previewText || f.previewText.length > 64) errors.push('预览文案必填且不超过 64 字')
    checkLen(errors, 'font.language', f.language, 32)
  }
  return errors
}

function scanSecrets(engine, errors, p) {
  const chunks = []
  if (typeof engine.url === 'string') chunks.push(engine.url)
  if (typeof engine.body === 'string') chunks.push(engine.body)
  if (isObj(engine.headers)) {
    for (const [k, v] of Object.entries(engine.headers)) {
      if (typeof v === 'string') chunks.push(`${k}: ${v}`)
    }
  }
  for (const c of chunks) {
    if (SECRET_HINT.test(c)) {
      errors.push(`${p} 疑似写死密钥或凭证，请改用 token 声明（由用户在应用内填写），并删除任何令牌`)
      break
    }
  }
}

function validateEngines(list, errors, prefix, { allowTokenValueEmpty = false } = {}) {
  list.forEach((engine, i) => {
    const p = `${prefix}[${i}]`
    if (!isObj(engine)) {
      errors.push(`${p} 不是对象`)
      return
    }
    if (typeof engine.url !== 'string' || !/^(https?:\/\/|fqbackend:\/\/)/.test(engine.url)) {
      errors.push(`${p}.url 必须以 http://、https:// 或 fqbackend:// 开头`)
    }
    checkLen(errors, `${p}.url`, engine.url, 2000)
    checkLen(errors, `${p}.name`, engine.name, 80)
    if (engine.method !== undefined && engine.method !== 'GET' && engine.method !== 'POST') {
      errors.push(`${p}.method 必须为大写 GET 或 POST`)
    }
    if (engine.format !== undefined && !['auto', 'mp3', 'wav'].includes(engine.format)) {
      errors.push(`${p}.format 只能是 auto / mp3 / wav`)
    }
    if (engine.maxChars !== undefined && (!Number.isInteger(engine.maxChars) || engine.maxChars < 50 || engine.maxChars > 1000)) {
      errors.push(`${p}.maxChars 需为 50~1000 的整数`)
    }
    if (engine.tokenValue !== undefined && engine.tokenValue !== '') {
      errors.push(`${p}.tokenValue 必须留空或省略（严禁提交密钥）`)
    }
    if (!allowTokenValueEmpty && engine.tokenValue !== undefined) {
      errors.push(`${p}.tokenValue 不应出现在引擎配置中`)
    }
    if (engine.token !== undefined) {
      if (!isObj(engine.token) || typeof engine.token.header !== 'string' || !engine.token.header.trim()) {
        errors.push(`${p}.token.header 必填`)
      }
    }
    const styles = asArr(engine.styles) || []
    if (styles.length > 20) errors.push(`${p}.styles 最多 20 项`)
    const styleValues = new Set()
    styles.forEach((s, si) => {
      if (isObj(s) && typeof s.value === 'string' && s.value.length > 0) {
        if (s.value.length > 64) errors.push(`${p}.styles[${si}].value 不超过 64 字`)
        if (styleValues.has(s.value)) errors.push(`${p}.styles[${si}].value 重复：${s.value}`)
        styleValues.add(s.value)
      } else {
        errors.push(`${p}.styles[${si}].value 必填`)
      }
    })
    if (typeof engine.styleValue === 'string' && engine.styleValue.length > 0 && styles.length > 0 && !styleValues.has(engine.styleValue)) {
      errors.push(`${p}.styleValue 不在 styles 声明列表中`)
    }
    scanSecrets(engine, errors, p)
  })
}

function normalizeAgeHint(raw) {
  const t = String(raw || '').trim().toLowerCase()
  if (!t) return ''
  if (t.includes('child') || t.includes('童') || t.includes('孩')) return 'child'
  if (t.includes('elder') || t.includes('老') || t.includes('翁') || t.includes('叟') || t.includes('妪') || t.includes('媪')) return 'elder'
  if (t.includes('middle') || t.includes('中年') || t.includes('壮') || t.includes('妇人') || t.includes('大叔')) return 'middle'
  if (t.includes('young') || t.includes('少') || t.includes('青') || t.includes('姑娘') || t.includes('小伙')) return 'young'
  return ''
}

function validateAiRules(data, errors, warnings) {
  let rules = []
  if (Array.isArray(data)) rules = data
  else if (isObj(data) && Array.isArray(data.rules)) rules = data.rules
  else if (isObj(data)) rules = [data]
  if (rules.length === 0) errors.push('未找到任何规则')
  if (rules.length > 50) errors.push('规则数量最多 50 条')
  rules.forEach((rule, ri) => {
    const p = rules.length > 1 ? `rules[${ri}]` : 'rule'
    if (!isObj(rule)) {
      errors.push(`${p} 不是对象`)
      return
    }
    const kindRaw = typeof rule.kind === 'string' ? rule.kind.trim().toLowerCase() : ''
    const kindKnown = ['recognize', 'assign', '识别', '分配', 'assignment'].includes(kindRaw)
    if (!kindKnown) errors.push(`${p}.kind 必须为 recognize（识别）或 assign（音色分配）`)
    const kind = kindRaw === 'assign' || kindRaw === 'assignment' || kindRaw === '分配' ? 'assign' : 'recognize'
    checkLen(errors, `${p}.id`, rule.id, 80)
    checkLen(errors, `${p}.name`, rule.name, 40)
    checkLen(errors, `${p}.description`, rule.description, 200)
    checkLen(errors, `${p}.prompt`, rule.prompt, 4000)
    const roles = asArr(rule.roles) || []
    const exclude = asArr(rule.exclude) || []
    const genderVoices = asArr(rule.genderVoices) || []
    if (rule.roles !== undefined && !Array.isArray(rule.roles)) errors.push(`${p}.roles 需为数组`)
    if (rule.exclude !== undefined && !Array.isArray(rule.exclude)) errors.push(`${p}.exclude 需为数组`)
    if (rule.genderVoices !== undefined && !Array.isArray(rule.genderVoices)) errors.push(`${p}.genderVoices 需为数组`)
    if (roles.length > 40) errors.push(`${p}.roles 最多 40 个`)
    if (exclude.length > 40) errors.push(`${p}.exclude 最多 40 个`)
    if (genderVoices.length > 2) errors.push(`${p}.genderVoices 最多 2 组`)
    const prompt = typeof rule.prompt === 'string' ? rule.prompt.trim() : ''
    if (prompt.length === 0 && roles.length === 0 && exclude.length === 0 && genderVoices.length === 0) {
      errors.push(`${p} prompt / roles / exclude / genderVoices 至少有一项非空`)
    }
    if (kind === 'recognize' && genderVoices.length > 0) warnings.push(`${p} 是识别规则，genderVoices 不参与拼接，建议留空`)
    if (kind === 'assign' && exclude.length > 0) warnings.push(`${p} 是音色分配规则，exclude 不参与分配，建议留空`)
    const roleNames = new Set()
    roles.forEach((role, i) => {
      const rp = `${p}.roles[${i}]`
      if (!isObj(role) || typeof role.name !== 'string' || role.name.length === 0 || role.name.length > 24) {
        errors.push(`${rp}.name 必填且 ≤24 字`)
        return
      }
      if (roleNames.has(role.name)) errors.push(`${p}.roles 角色名重复：${role.name}`)
      roleNames.add(role.name)
      if (role.aliases !== undefined) {
        if (!Array.isArray(role.aliases) || role.aliases.length > 12) errors.push(`${rp}.aliases 最多 12 个`)
        else {
          const aset = new Set()
          for (const a of role.aliases) {
            if (typeof a !== 'string' || a.length === 0 || a.length > 24) errors.push(`${rp}.aliases 每项需为 1~24 字`)
            if (aset.has(a)) errors.push(`${rp}.aliases 别名重复：${a}`)
            aset.add(a)
          }
        }
      }
      if (role.gender !== undefined && !['male', 'female', '男', '女', ''].includes(role.gender)) {
        errors.push(`${rp}.gender 只能为 male / female / 空串`)
      }
      if (role.age !== undefined) {
        if (typeof role.age !== 'string' || role.age.length > 24) errors.push(`${rp}.age 需为 ≤24 字的字符串`)
        else {
          const ageRaw = role.age.trim()
          if (ageRaw.length > 0 && ageRaw.toLowerCase() !== 'unknown' && normalizeAgeHint(ageRaw) === '') {
            warnings.push(`${rp}.age「${role.age}」无法识别为 child/young/middle/elder，导入后按未指定处理`)
          }
        }
      }
      if (role.tags !== undefined) {
        if (!Array.isArray(role.tags) || role.tags.length > 8) errors.push(`${rp}.tags 最多 8 个`)
        else {
          const tset = new Set()
          for (const tag of role.tags) {
            if (typeof tag !== 'string' || tag.length === 0 || tag.length > 12) errors.push(`${rp}.tags 每项需为 1~12 字`)
            if (tset.has(tag)) errors.push(`${rp}.tags 特点标签重复：${tag}`)
            tset.add(tag)
          }
        }
      }
      checkLen(errors, `${rp}.voice`, role.voice, 80)
    })
    const eset = new Set()
    for (const w of exclude) {
      if (typeof w !== 'string' || w.length === 0 || w.length > 24) errors.push(`${p}.exclude 每项需为 1~24 字`)
      if (eset.has(w)) errors.push(`${p}.exclude 排除词重复：${w}`)
      eset.add(w)
    }
    const gset = new Set()
    genderVoices.forEach((gv, gi) => {
      const gp = `${p}.genderVoices[${gi}]`
      if (!isObj(gv) || !['male', 'female', '男', '女'].includes(gv.gender)) {
        errors.push(`${gp}.gender 需为 male 或 female`)
        return
      }
      const g = gv.gender === '男' ? 'male' : gv.gender === '女' ? 'female' : gv.gender
      if (gset.has(g)) errors.push(`${p}.genderVoices 性别重复：${gv.gender}`)
      gset.add(g)
      if (gv.voices !== undefined) {
        if (!Array.isArray(gv.voices) || gv.voices.length > 30) errors.push(`${gp}.voices 最多 30 个`)
        else {
          for (const v of gv.voices) {
            if (typeof v !== 'string' || v.length === 0 || v.length > 80) errors.push(`${gp}.voices 每项需为 1~80 字`)
          }
        }
      }
    })
  })
}

function validateBookSources(data, errors, warnings) {
  const list = Array.isArray(data) ? data : [data]
  if (list.length === 0) errors.push('书源内容为空')
  if (list.length > 200) errors.push('单资源最多 200 条书源')
  const urls = new Set()
  list.forEach((src, i) => {
    const p = list.length > 1 ? `sources[${i}]` : 'source'
    if (!isObj(src)) {
      errors.push(`${p} 不是对象`)
      return
    }
    const url = typeof src.bookSourceUrl === 'string' ? src.bookSourceUrl.trim() : ''
    if (!/^https?:\/\//.test(url)) errors.push(`${p}.bookSourceUrl 必填且必须以 http(s):// 开头`)
    if (urls.has(url)) errors.push(`${p}.bookSourceUrl 重复：${url}`)
    urls.add(url)
    const name = typeof src.bookSourceName === 'string' ? src.bookSourceName.trim() : ''
    if (!name || name.length > 100) errors.push(`${p}.bookSourceName 必填且不超过 100 字`)
    if (!(isObj(src.ruleSearch) || isObj(src.ruleExplore) || isObj(src.ruleBookInfo) || isObj(src.ruleToc) || isObj(src.ruleContent))) {
      warnings.push(`${p} 未定义任何 ruleSearch / ruleExplore / ruleBookInfo / ruleToc / ruleContent`)
    }
  })
}

function validateTheme(data, errors) {
  if (typeof data.magic !== 'string' || data.magic !== 'fqhouse-reader-theme') {
    errors.push('magic 必须为 "fqhouse-reader-theme"')
  }
  if (data.version !== 1) errors.push('version 必须为 1')
  const themes = asArr(data.themes) || []
  if (themes.length === 0) errors.push('themes 不能为空')
  if (themes.length > 20) errors.push('themes 最多 20 个')
  const colorRe = /^(#[0-9A-Fa-f]{6})?$/
  const dlgColorRe = /^(#[0-9A-Fa-f]{6}|#[0-9A-Fa-f]{8})?$/
  themes.forEach((theme, ti) => {
    const p = `themes[${ti}]`
    if (!isObj(theme)) {
      errors.push(`${p} 不是对象`)
      return
    }
    if (typeof theme.name !== 'string' || !theme.name.trim() || theme.name.length > 24) errors.push(`${p}.name 必填且 ≤24 字`)
    const hasBg = (theme.lightBgColor && theme.lightBgColor.length > 0) || (theme.darkBgColor && theme.darkBgColor.length > 0)
      || (theme.lightBgData && theme.lightBgData.length > 0) || (theme.darkBgData && theme.darkBgData.length > 0)
    if (!hasBg) errors.push(`${p} 至少需要浅色或深色之一的背景色/背景图`)
    for (const mode of ['light', 'dark']) {
      for (const key of ['BgColor', 'FontColor']) {
        const v = theme[`${mode}${key}`]
        if (v !== undefined && (typeof v !== 'string' || !colorRe.test(v))) {
          errors.push(`${p}.${mode}${key} 需为空串或 #RRGGBB`)
        }
      }
      const fs = theme[`${mode}FontSize`]
      if (fs !== undefined && !(fs === 0 || (Number.isInteger(fs) && fs >= 12 && fs <= 32))) {
        errors.push(`${p}.${mode}FontSize 只能为 0 或 12~32 的整数`)
      }
      const lh = theme[`${mode}LineHeight`]
      if (lh !== undefined && !(lh === 0 || (typeof lh === 'number' && lh >= 1.2 && lh <= 2.6))) {
        errors.push(`${p}.${mode}LineHeight 只能为 0 或 1.2~2.6`)
      }
      const fi = theme[`${mode}FontIndex`]
      if (fi !== undefined && ![-1, 0, 1, 2, 4].includes(fi)) {
        errors.push(`${p}.${mode}FontIndex 只能为 -1/0/1/2/4（不要使用 3 自定义字体）`)
      }
      if (fi === 4 && (typeof theme[`${mode}SystemFontFamily`] !== 'string' || !theme[`${mode}SystemFontFamily`].trim())) {
        errors.push(`${p}.${mode}FontIndex=4 时必须填写 ${mode}SystemFontFamily`)
      }
      for (const key of ['HeaderOffset', 'FooterOffset']) {
        const ov = theme[`${mode}${key}On`]
        if (ov !== undefined && typeof ov !== 'boolean') errors.push(`${p}.${mode}${key}On 必须为布尔值`)
        const v = theme[`${mode}${key}`]
        if (v !== undefined && (!Number.isInteger(v) || v < -20 || v > 20)) {
          errors.push(`${p}.${mode}${key} 必须为 -20~20 的整数（单位 vp）`)
        }
      }
      const sideOn = theme[`${mode}SideAvoidOn`]
      if (sideOn !== undefined && typeof sideOn !== 'boolean') errors.push(`${p}.${mode}SideAvoidOn 必须为布尔值`)
      const sideAvoid = theme[`${mode}SideAvoid`]
      if (sideAvoid !== undefined && (!Number.isInteger(sideAvoid) || sideAvoid < 0 || sideAvoid > 60)) {
        errors.push(`${p}.${mode}SideAvoid 必须为 0~60 的整数（单位 vp）`)
      }
      if (theme[`${mode}CustomFontId`] !== undefined && theme[`${mode}CustomFontId`] !== '') {
        errors.push(`${p}.${mode}CustomFontId 必须留空或省略（主题不携带自定义字体）`)
      }
      const dlg = theme[`${mode}Dialogue`]
      if (dlg !== undefined) {
        if (!isObj(dlg)) errors.push(`${p}.${mode}Dialogue 需为对象`)
        else if (dlg.override === true) {
          if (typeof dlg.color !== 'string' || !dlg.color || !dlgColorRe.test(dlg.color)) {
            errors.push(`${p}.${mode}Dialogue.color 覆盖全局时必填（#RRGGBB 或 #AARRGGBB）`)
          }
          if (!dlg.bgOn && !dlg.underlineOn && !dlg.fontColorOn) {
            errors.push(`${p}.${mode}Dialogue 覆盖全局时至少开启底色/下划线/字色之一`)
          }
          if (dlg.underlineStyle !== undefined && (!Number.isInteger(dlg.underlineStyle) || dlg.underlineStyle < 0 || dlg.underlineStyle > 4)) {
            errors.push(`${p}.${mode}Dialogue.underlineStyle 需为 0~4`)
          }
        }
      }
      const bg = theme[`${mode}BgData`]
      if (typeof bg === 'string' && bg.length > 0) {
        if (!/^[A-Za-z0-9+/=\r\n]+$/.test(bg)) errors.push(`${p}.${mode}BgData 不是合法 base64`)
        else {
          const bytes = Math.floor(bg.replace(/\s/g, '').length * 3 / 4)
          if (bytes > THEME_BG_MAX_BYTES) errors.push(`${p}.${mode}BgData 超过 16MB 上限`)
        }
      }
    }
  })
}

function validateTts(data, errors) {
  const list = Array.isArray(data) ? data : [data]
  if (list.length > 50) errors.push('单个资源最多 50 个引擎')
  validateEngines(list, errors, 'engine', { allowTokenValueEmpty: false })
}

function validateVoiceCast(data, errors, warnings) {
  if (data.s !== 'voiceCast') errors.push('s 必须为 "voiceCast"')
  const casts = asArr(data.v) || []
  if (casts.length === 0) errors.push('v（方案列表）不能为空')
  if (casts.length > 20) errors.push('方案最多 20 个')
  if (data.v !== undefined && !Array.isArray(data.v)) errors.push('v 需为数组')
  const engines = asArr(data.e) || []
  if (data.e !== undefined && !Array.isArray(data.e)) errors.push('e 需为数组')
  if (engines.length > 50) errors.push('e（引用引擎）最多 50 个')
  validateEngines(engines, errors, 'e', { allowTokenValueEmpty: true })
  const engineIds = new Set()
  engines.forEach((e, i) => {
    if (!isObj(e)) return
    if (typeof e.id !== 'string' || !e.id) errors.push(`e[${i}].id 必填`)
    else {
      if (engineIds.has(e.id)) errors.push(`e[${i}].id 重复：${e.id}`)
      engineIds.add(e.id)
    }
  })
  const castIds = new Set()
  casts.forEach((cast, ci) => {
    const p = `v[${ci}]`
    if (!isObj(cast)) {
      errors.push(`${p} 不是对象`)
      return
    }
    if (typeof cast.id !== 'string' || !cast.id || cast.id.length > 256) errors.push(`${p}.id 必填且 ≤256 字`)
    else {
      if (castIds.has(cast.id)) errors.push(`v[${ci}].id 重复：${cast.id}`)
      castIds.add(cast.id)
    }
    if (typeof cast.name !== 'string' || !cast.name.trim() || cast.name.length > 32) errors.push(`${p}.name 必填且 ≤32 字`)
    const roles = asArr(cast.roles) || []
    if (roles.length > 12) errors.push(`${p}.roles 最多 12 个`)
    if (cast.roles !== undefined && !Array.isArray(cast.roles)) errors.push(`${p}.roles 需为数组`)
    const roleIds = new Set()
    const roleNames = new Set()
    roles.forEach((role, ri) => {
      const rp = `${p}.roles[${ri}]`
      if (!isObj(role)) {
        errors.push(`${rp} 不是对象`)
        return
      }
      if (typeof role.id !== 'string' || !role.id || role.id.length > 256) errors.push(`${rp}.id 必填且 ≤256 字`)
      else {
        if (roleIds.has(role.id)) errors.push(`${rp}.id 重复：${role.id}`)
        roleIds.add(role.id)
      }
      if (typeof role.name !== 'string' || !role.name.trim() || role.name.length > 32) errors.push(`${rp}.name 必填且 ≤32 字`)
      else {
        if (roleNames.has(role.name)) errors.push(`${rp}.name 重复：${role.name}`)
        roleNames.add(role.name)
      }
      if (role.gender !== undefined && !['male', 'female', ''].includes(role.gender)) errors.push(`${rp}.gender 需为 male/female/空串`)
      if (typeof role.engineId === 'string' && role.engineId && !engineIds.has(role.engineId)) {
        warnings.push(`${rp}「${role.name}」引用的引擎 ${role.engineId} 未包含在 e 列表中`)
      }
    })
    const pool = asArr(cast.pool) || []
    if (pool.length > 16) errors.push(`${p}.pool 最多 16 条`)
    if (cast.pool !== undefined && !Array.isArray(cast.pool)) errors.push(`${p}.pool 需为数组`)
    pool.forEach((item, pi) => {
      const pp = `${p}.pool[${pi}]`
      if (!isObj(item) || typeof item.engineId !== 'string' || !item.engineId) {
        errors.push(`${pp}.engineId 必填`)
        return
      }
      if (item.gender !== undefined && !['male', 'female', ''].includes(item.gender)) errors.push(`${pp}.gender 需为 male/female/空串`)
      if (!engineIds.has(item.engineId)) warnings.push(`${pp} 引用的引擎 ${item.engineId} 未包含在 e 列表中`)
    })
    if (typeof cast.narratorEngineId === 'string' && cast.narratorEngineId && !engineIds.has(cast.narratorEngineId)) {
      warnings.push(`${p}.narratorEngineId=${cast.narratorEngineId} 未包含在 e 列表中`)
    }
  })
}

function validateReplaceRules(data, errors) {
  if (!Array.isArray(data)) {
    errors.push('载荷必须是规则对象数组（不要用 {rules:[...]} 包装）')
    return
  }
  if (data.length === 0) errors.push('规则数组不能为空')
  if (data.length > 200) errors.push('规则最多 200 条')
  const ids = new Set()
  data.forEach((rule, i) => {
    const p = `rules[${i}]`
    if (!isObj(rule)) {
      errors.push(`${p} 不是对象`)
      return
    }
    if (typeof rule.id !== 'string' || !rule.id || rule.id.length > 80) errors.push(`${p}.id 必填且 ≤80 字`)
    else {
      if (ids.has(rule.id)) errors.push(`${p}.id 重复：${rule.id}`)
      ids.add(rule.id)
    }
    if (typeof rule.pattern !== 'string' || !rule.pattern || rule.pattern.length > 500) errors.push(`${p}.pattern 必填且 ≤500 字`)
    checkLen(errors, `${p}.replacement`, rule.replacement, 500)
    if (rule.isRegex === true && typeof rule.pattern === 'string') {
      try {
        new RegExp(rule.pattern)
      } catch (e) {
        errors.push(`${p}.pattern 不是合法正则：${e.message}`)
      }
    }
  })
}

/**
 * 校验载荷。
 * @param {string} type
 * @param {{ text?: string, fontFileInfo?: { name: string, size: number, magicOk: boolean, ext: string } }} ctx
 */
export function validatePayload(type, ctx) {
  const errors = []
  const warnings = []
  if (type === 'font') {
    const info = ctx.fontFileInfo
    if (!info) {
      errors.push('请选择字体文件')
      return { errors, warnings }
    }
    if (!FONT_FILE_RE.test(info.name)) errors.push('字体文件名只能包含字母/数字/点/下划线/连字符，扩展名必须为 ttf/otf/ttc（请重命名后再上传）')
    if (info.size === 0) errors.push('字体文件为空')
    if (info.size > FONT_MAX_BYTES) errors.push(`字体文件超过 30MB（当前 ${(info.size / 1024 / 1024).toFixed(1)} MB）`)
    const ext = info.name.split('.').pop().toLowerCase()
    if (!['ttf', 'otf', 'ttc'].includes(ext)) errors.push('字体扩展名必须为 ttf / otf / ttc')
    if (!info.magicOk) errors.push('字体文件头异常，不是有效的 ttf/otf/ttc 字体')
    return { errors, warnings }
  }
  const raw = (ctx.text || '').trim()
  if (!raw) {
    errors.push('载荷内容为空：请粘贴 JSON 或选择文件')
    return { errors, warnings }
  }
  if (raw.length > PAYLOAD_TEXT_MAX) errors.push('载荷文本过大（超过 2MB），请拆分或检查是否误粘贴')
  let data
  try {
    data = JSON.parse(raw.replace(/^\uFEFF/, ''))
  } catch (e) {
    errors.push(`JSON 解析失败：${e.message}`)
    return { errors, warnings }
  }
  if (type === 'ai-rule') validateAiRules(data, errors, warnings)
  if (type === 'book-source') validateBookSources(data, errors, warnings)
  if (type === 'theme') validateTheme(data, errors, warnings)
  if (type === 'tts-engine') validateTts(data, errors)
  if (type === 'voice-cast') validateVoiceCast(data, errors, warnings)
  if (type === 'replace-rule') validateReplaceRules(data, errors)
  return { errors, warnings }
}

export function utf8ToBase64(text) {
  const bytes = new TextEncoder().encode(text)
  return bytesToBase64(bytes)
}

export function bytesToBase64(bytes) {
  let binary = ''
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk))
  }
  return btoa(binary)
}

export function parseTags(text) {
  return String(text || '')
    .split(/[,，\s]+/)
    .map((s) => s.trim())
    .filter(Boolean)
}

export function todayStr() {
  const d = new Date()
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}
