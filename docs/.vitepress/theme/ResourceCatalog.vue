<script setup>
import { computed, onMounted, ref } from 'vue'
import { withBase } from 'vitepress'

const props = defineProps({
  type: { type: String, default: '' }
})

const catalog = ref(null)
const error = ref('')
const keyword = ref('')
const activeType = ref(props.type || 'all')
const expandedKey = ref('')
const copiedKey = ref('')
const copiedMirrorKey = ref('')
const importedKey = ref('')
const previews = ref({})
const previewLoading = ref('')
const themePreview = ref(null)
const themePreviewTheme = computed(() => {
  if (!themePreview.value) return null
  const themes = themePreview.value.data && themePreview.value.data.themes
  if (!Array.isArray(themes)) return null
  return themes[themePreview.value.themeIndex] || themes[0] || null
})
const themePreviewLoading = ref('')
const themePreviewError = ref('')
const themeDataCache = {}
const fontPreviewState = ref({})
const loadedFontFamilies = new Set()

const typeMap = computed(() => {
  const map = {}
  for (const t of catalog.value ? catalog.value.types : []) map[t.key] = t
  return map
})

const activeLabel = computed(() => {
  if (activeType.value === 'all') return '全部资源'
  const t = typeMap.value[activeType.value]
  return t ? t.label : activeType.value
})

const filtered = computed(() => {
  if (!catalog.value) return []
  const kw = keyword.value.trim().toLowerCase()
  return catalog.value.resources.filter((r) => {
    if (activeType.value !== 'all' && r.type !== activeType.value) return false
    if (!kw) return true
    const hay = [r.name, r.description, r.author, r.id, ...(r.tags || [])].join(' ').toLowerCase()
    return hay.includes(kw)
  })
})

function fmtSize(bytes) {
  if (!bytes && bytes !== 0) return ''
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${bytes} B`
}

function summaryText(r) {
  const s = r.summary || {}
  const items = (s.items || []).join('、')
  switch (r.type) {
    case 'book-source':
      return `含 ${s.count || 0} 个书源${items ? '：' + items : ''}`
    case 'theme':
      return `含 ${s.count || 0} 个主题${items ? '：' + items : ''} · ${s.dualMode ? '浅色/深色双模式齐备' : '单模式或混合模式'}`
    case 'font':
      return `${s.family || ''} · ${String(s.format || '').toUpperCase()} · ${fmtSize(s.size)}`
    case 'ai-rule': {
      const kinds = (s.kinds || []).map((k) => (k === 'assign' ? '音色分配' : '识别规则')).join(' / ')
      return `含 ${s.count || 0} 条规则（${kinds}）${items ? '：' + items : ''}`
    }
    case 'tts-engine':
      return `含 ${s.count || 0} 个引擎${items ? '：' + items : ''}`
    case 'voice-cast':
      return `含 ${s.count || 0} 个方案（${s.roleCount || 0} 个角色，${s.engineCount || 0} 个引用引擎）${items ? '：' + items : ''}`
    case 'replace-rule':
      return `含 ${s.count || 0} 条规则（正则 ${s.regexCount || 0} 条）${items ? '：' + items : ''}`
    default:
      return ''
  }
}

function typeLabel(t) {
  const info = typeMap.value[t]
  return info ? info.label : t
}

function importHint(t) {
  const info = typeMap.value[t]
  return info ? info.importHint : ''
}

function payloadHref(r) {
  return r.payload ? withBase('/' + r.payload) : ''
}

function importUrl(r) {
  if (!r.payload) return ''
  const origin = typeof window !== 'undefined' ? window.location.origin : ''
  return origin + withBase('/' + r.payload)
}

function mirrorUrl(r) {
  if (!r.payload) return ''
  return `https://cdn.jsdelivr.net/gh/crazypig321/FQHouseOH-Resources@main/${r.payload}`
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text)
  } catch (e) {
    const ta = document.createElement('textarea')
    ta.value = text
    document.body.appendChild(ta)
    ta.select()
    document.execCommand('copy')
    document.body.removeChild(ta)
  }
}

async function copyMirrorUrl(r) {
  await copyText(mirrorUrl(r))
  const key = keyOf(r)
  copiedMirrorKey.value = key
  setTimeout(() => {
    if (copiedMirrorKey.value === key) copiedMirrorKey.value = ''
  }, 2500)
}

function importDeepLink(r) {
  if (!r.payload) return ''
  const payload = {
    s: 'import',
    type: r.type,
    id: r.id,
    name: r.name,
    url: mirrorUrl(r),
    fallbackUrl: importUrl(r)
  }
  if (r.type === 'font') {
    payload.file = r.payloadFile
  }
  return `fqhouse://open?d=${encodeURIComponent(JSON.stringify(payload))}`
}

function importToApp(r) {
  const link = importDeepLink(r)
  if (!link) return
  const key = keyOf(r)
  const a = document.createElement('a')
  a.href = link
  a.rel = 'noopener'
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  importedKey.value = key
  setTimeout(() => {
    if (importedKey.value === key) importedKey.value = ''
  }, 6000)
}

function keyOf(r) {
  return `${r.type}/${r.id}`
}

function canPreview(r) {
  return r.payloadKind === 'json'
}

function fontPreviewKey(r) {
  return `font_${r.type}_${r.id}`
}

function fontPreviewFamily(r) {
  return `fqresfont_${String(r.id).replace(/[^A-Za-z0-9_-]/g, '_')}`
}

function fontPreviewStateOf(r) {
  return fontPreviewState.value[fontPreviewKey(r)] || { status: 'idle', message: '' }
}

async function loadFontPreview(r) {
  const key = fontPreviewKey(r)
  if (!r.payload) {
    fontPreviewState.value = {
      ...fontPreviewState.value,
      [key]: { status: 'error', message: '字体载荷文件缺失' }
    }
    return
  }
  const family = fontPreviewFamily(r)
  if (loadedFontFamilies.has(family)) {
    fontPreviewState.value = {
      ...fontPreviewState.value,
      [key]: { status: 'loaded', message: '' }
    }
    return
  }
  fontPreviewState.value = {
    ...fontPreviewState.value,
    [key]: { status: 'loading', message: '' }
  }
  try {
    const face = new FontFace(family, `url("${payloadHref(r)}")`)
    await face.load()
    document.fonts.add(face)
    loadedFontFamilies.add(family)
    fontPreviewState.value = {
      ...fontPreviewState.value,
      [key]: { status: 'loaded', message: '' }
    }
  } catch (e) {
    const msg = e && e.message ? e.message : String(e)
    fontPreviewState.value = {
      ...fontPreviewState.value,
      [key]: { status: 'error', message: `字体预览加载失败：${msg}` }
    }
  }
}

async function togglePreview(r) {
  const key = keyOf(r)
  if (expandedKey.value === key) {
    expandedKey.value = ''
    return
  }
  expandedKey.value = key
  if (previews.value[key] || !canPreview(r)) return
  previewLoading.value = key
  try {
    const res = await fetch(payloadHref(r))
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const text = await res.text()
    let pretty = text
    try {
      pretty = JSON.stringify(JSON.parse(text), null, 2)
    } catch (e) {
      // 非 JSON 保持原文
    }
    previews.value = { ...previews.value, [key]: pretty }
  } catch (e) {
    previews.value = { ...previews.value, [key]: `加载失败：${e.message || e}` }
  } finally {
    previewLoading.value = ''
  }
}

async function openThemePreview(r) {
  const key = keyOf(r)
  themePreviewError.value = ''
  let data = themeDataCache[key]
  if (!data) {
    themePreviewLoading.value = key
    try {
      const res = await fetch(payloadHref(r), { cache: 'no-store' })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      data = await res.json()
      themeDataCache[key] = data
    } catch (e) {
      themePreviewError.value = `主题预览加载失败：${e.message || e}`
      return
    } finally {
      themePreviewLoading.value = ''
    }
  }
  if (!data || !Array.isArray(data.themes) || data.themes.length === 0) {
    themePreviewError.value = '主题文件中没有可预览的主题'
    return
  }
  themePreview.value = { r, data, themeIndex: 0 }
}

function closeThemePreview() {
  themePreview.value = null
}

function parseThemeColor(hex) {
  if (typeof hex !== 'string') return null
  const h = hex.trim()
  if (/^#[0-9a-fA-F]{6}$/.test(h)) {
    return {
      r: parseInt(h.slice(1, 3), 16),
      g: parseInt(h.slice(3, 5), 16),
      b: parseInt(h.slice(5, 7), 16),
      a: 1
    }
  }
  if (/^#[0-9a-fA-F]{8}$/.test(h)) {
    return {
      r: parseInt(h.slice(3, 5), 16),
      g: parseInt(h.slice(5, 7), 16),
      b: parseInt(h.slice(7, 9), 16),
      a: parseInt(h.slice(1, 3), 16) / 255
    }
  }
  return null
}

function colorWithAlpha(hex, fallbackAlpha, fallback) {
  const c = parseThemeColor(hex)
  if (!c) return fallback
  return `rgba(${c.r}, ${c.g}, ${c.b}, ${c.a === 1 ? fallbackAlpha : c.a})`
}

function colorSolid(hex, fallback) {
  const c = parseThemeColor(hex)
  if (!c) return fallback
  return `rgba(${c.r}, ${c.g}, ${c.b}, ${c.a})`
}

function detectImageMime(b64) {
  if (typeof b64 !== 'string' || !b64) return 'image/png'
  if (b64.startsWith('/9j/')) return 'image/jpeg'
  if (b64.startsWith('iVBOR')) return 'image/png'
  if (b64.startsWith('UklGR')) return 'image/webp'
  if (b64.startsWith('R0lGOD')) return 'image/gif'
  return 'image/png'
}

function themeFontFamily(theme, mode) {
  const idx = theme[`${mode}FontIndex`]
  if (idx === 4 && theme[`${mode}SystemFontFamily`]) return `"${theme[`${mode}SystemFontFamily`]}", serif`
  if (idx === 1) return '"Songti SC", "SimSun", serif'
  if (idx === 2) return '"Heiti SC", "SimHei", sans-serif'
  return 'inherit'
}

function themePreviewStyle(theme, mode) {
  if (!theme) return {}
  const bgColor = theme[`${mode}BgColor`] || (mode === 'light' ? '#FFFFFF' : '#121212')
  const fontColor = theme[`${mode}FontColor`] || (mode === 'light' ? '#1F2329' : '#9AA0A6')
  const fontSize = theme[`${mode}FontSize`] || 16
  const lineHeight = theme[`${mode}LineHeight`] || 1.85
  const style = {
    backgroundColor: bgColor,
    color: fontColor,
    fontSize: `${fontSize}px`,
    lineHeight: String(lineHeight),
    fontFamily: themeFontFamily(theme, mode)
  }
  if (theme[`${mode}SideAvoidOn`] === true) {
    const avoid = Number(theme[`${mode}SideAvoid`]) || 0
    style.paddingLeft = `${16 + avoid}px`
    style.paddingRight = `${16 + avoid}px`
  }
  const bgData = theme[`${mode}BgData`]
  if (typeof bgData === 'string' && bgData.length > 0) {
    style.backgroundImage = `url("data:${detectImageMime(bgData)};base64,${bgData}")`
    style.backgroundSize = 'cover'
    style.backgroundPosition = 'center'
  }
  return style
}

function themeDialogueStyle(theme, mode) {
  if (!theme) return {}
  const dlg = theme[`${mode}Dialogue`]
  if (!dlg || dlg.override !== true) {
    return { background: 'rgba(249, 115, 22, 0.16)', borderRadius: '6px', padding: '1px 4px' }
  }
  const style = {}
  const color = dlg.color
  if (dlg.bgOn) {
    style.background = colorWithAlpha(color, 0.24, 'rgba(249, 115, 22, 0.2)')
    style.borderRadius = '6px'
    style.padding = '1px 4px'
  }
  if (dlg.fontColorOn) style.color = colorSolid(color, 'inherit')
  if (dlg.underlineOn) {
    const styles = ['solid', 'double', 'dotted', 'dashed', 'wavy']
    style.textDecorationLine = 'underline'
    style.textDecorationStyle = styles[dlg.underlineStyle || 0] || 'solid'
    style.textDecorationColor = colorSolid(color, 'currentColor')
    style.textUnderlineOffset = '4px'
    style.textDecorationThickness = '2px'
  }
  return style
}

function themeFontSummary(theme, mode) {
  if (!theme) return ''
  const idx = theme[`${mode}FontIndex`]
  const names = {
    '-1': '跟随全局',
    '0': '系统默认',
    '1': '书宋',
    '2': '黑体',
    '4': theme[`${mode}SystemFontFamily`] || '系统字体'
  }
  const fi = idx === undefined ? '跟随全局' : (names[String(idx)] || '跟随全局')
  const fs = theme[`${mode}FontSize`] || 0
  const lh = theme[`${mode}LineHeight`] || 0
  return `字号 ${fs > 0 ? fs + 'px' : '跟随全局'} · 行距 ${lh > 0 ? lh : '跟随全局'} · 字体 ${fi}`
}

function themeDlgSummary(theme, mode) {
  const dlg = theme && theme[`${mode}Dialogue`]
  if (!dlg || dlg.override !== true) return '对话高亮：跟随全局'
  const parts = []
  if (dlg.bgOn) parts.push('底色')
  if (dlg.underlineOn) parts.push('下划线')
  if (dlg.fontColorOn) parts.push('字色')
  return `对话高亮：${parts.join(' + ') || '覆盖'}`
}

function fmtVp(n) {
  const v = Number(n) || 0
  return `${v > 0 ? '+' : ''}${v}vp`
}

function themeLayoutSummary(theme, mode) {
  if (!theme) return ''
  const headerOn = theme[`${mode}HeaderOffsetOn`] === true
  const footerOn = theme[`${mode}FooterOffsetOn`] === true
  const sideOn = theme[`${mode}SideAvoidOn`] === true
  const header = headerOn ? `眉页 ${fmtVp(theme[`${mode}HeaderOffset`])}` : '眉页跟随全局'
  const footer = footerOn ? `眉脚 ${fmtVp(theme[`${mode}FooterOffset`])}` : '眉脚跟随全局'
  const side = sideOn ? `左右避让 ${Number(theme[`${mode}SideAvoid`]) || 0}vp` : '左右避让跟随全局'
  return `${header} · ${footer} · ${side}`
}

async function copyUrl(r) {
  const key = keyOf(r)
  await copyText(importUrl(r))
  copiedKey.value = key
  setTimeout(() => {
    if (copiedKey.value === key) copiedKey.value = ''
  }, 2500)
}

onMounted(async () => {
  try {
    const url = `${withBase('/resources/index.json')}?t=${Date.now()}`
    const res = await fetch(url, { cache: 'no-store' })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    catalog.value = await res.json()
  } catch (e) {
    error.value = `资源目录加载失败：${e.message || e}`
  }
})
</script>

<template>
  <div class="fq-catalog">
    <div v-if="error" class="fq-error">{{ error }}</div>
    <template v-else-if="catalog">
      <div class="fq-toolbar">
        <div v-if="!type" class="fq-chips">
          <button
            class="fq-chip"
            :class="{ 'is-active': activeType === 'all' }"
            type="button"
            @click="activeType = 'all'"
          >
            全部 ({{ catalog.resources.length }})
          </button>
          <button
            v-for="t in catalog.types"
            :key="t.key"
            class="fq-chip"
            :class="{ 'is-active': activeType === t.key }"
            type="button"
            @click="activeType = t.key"
          >
            {{ t.label }} ({{ t.count }})
          </button>
        </div>
        <input
          v-model="keyword"
          :placeholder="`在「${activeLabel}」中搜索名称 / 说明 / 作者 / 标签`"
          aria-label="搜索资源"
        />
      </div>

      <div v-if="themePreviewError" class="fq-errors">{{ themePreviewError }}</div>

      <div v-if="filtered.length === 0" class="fq-empty">
        暂无匹配资源。欢迎按「投稿指南」提交 PR 或 Issue 投稿。
      </div>

      <div v-else class="fq-grid">
        <article v-for="r in filtered" :key="keyOf(r)" class="fq-card">
          <div class="fq-card-head">
            <h3 class="fq-card-title">{{ r.name }}</h3>
            <span class="fq-card-type">{{ typeLabel(r.type) }}</span>
          </div>

          <p class="fq-card-desc">{{ r.description }}</p>

          <div class="fq-meta">
            <span>作者：{{ r.author }}</span>
            <span>v{{ r.version }}</span>
            <span>更新：{{ r.updatedAt }}</span>
            <span>许可：{{ r.license }}</span>
            <span v-if="r.aiGenerated">AI 生成</span>
          </div>

          <div v-if="r.tags && r.tags.length" class="fq-tags">
            <span v-for="tag in r.tags" :key="tag" class="fq-tag">#{{ tag }}</span>
          </div>

          <div v-if="summaryText(r)" class="fq-summary">{{ summaryText(r) }}</div>

          <div v-if="r.type === 'font'" class="fq-font-preview">
            <div
              class="fq-font-preview-text"
              :style="{
                fontFamily: fontPreviewStateOf(r).status === 'loaded'
                  ? `'${fontPreviewFamily(r)}', sans-serif`
                  : 'inherit'
              }"
            >{{ r.summary.previewText || '（无预览文案）' }}</div>
            <div class="fq-font-preview-foot">
              <button
                class="fq-btn"
                type="button"
                :disabled="fontPreviewStateOf(r).status === 'loading'"
                @click="loadFontPreview(r)"
              >{{
                fontPreviewStateOf(r).status === 'loading'
                  ? '加载字体预览…'
                  : fontPreviewStateOf(r).status === 'loaded'
                    ? '字体预览已加载'
                    : fontPreviewStateOf(r).status === 'error'
                      ? '重试字体预览'
                      : '预览字体效果'
              }}</button>
              <span v-if="fontPreviewStateOf(r).status === 'error'" class="fq-font-preview-err">
                {{ fontPreviewStateOf(r).message }}
              </span>
              <span v-else-if="fontPreviewStateOf(r).status === 'idle'" class="fq-help">
                点击加载字体文件后按实际上传字体渲染（大字体需等待下载）
              </span>
            </div>
          </div>

          <div v-if="r.notes" class="fq-summary">{{ r.notes }}</div>

          <div class="fq-actions">
            <button
              v-if="r.payload"
              class="fq-btn is-primary"
              type="button"
              title="在鸿蒙设备浏览器中点击可唤起 FQHouseOH 并自动下载导入"
              @click="importToApp(r)"
            >一键导入 FQHouseOH</button>

            <a
              v-if="r.payload"
              class="fq-btn"
              :href="payloadHref(r)"
              :download="r.payloadFile"
              target="_blank"
              rel="noreferrer"
            >下载{{ r.payloadKind === 'font' ? '字体文件' : '资源文件' }}</a>

            <button
              v-if="r.payloadKind === 'json'"
              class="fq-btn"
              type="button"
              @click="copyUrl(r)"
            >{{ copiedKey === keyOf(r) ? '已复制' : '复制网络导入地址' }}</button>

            <button
              v-if="r.payloadKind === 'json'"
              class="fq-btn"
              type="button"
              title="GitHub Pages 访问较慢时使用 jsDelivr 镜像地址"
              @click="copyMirrorUrl(r)"
            >{{ copiedMirrorKey === keyOf(r) ? '已复制镜像地址' : '复制镜像导入地址' }}</button>

            <button
              v-if="r.type === 'theme'"
              class="fq-btn is-primary"
              type="button"
              :disabled="themePreviewLoading === keyOf(r)"
              @click="openThemePreview(r)"
            >{{ themePreviewLoading === keyOf(r) ? '加载预览…' : '预览效果' }}</button>

            <button
              v-if="canPreview(r)"
              class="fq-btn"
              type="button"
              @click="togglePreview(r)"
            >{{ expandedKey === keyOf(r) ? '收起预览' : '预览 JSON' }}</button>
          </div>

          <div v-if="copiedKey === keyOf(r)" class="fq-copy-url">
            {{ importUrl(r) }}
            <div style="margin-top: 4px">
              导入位置：{{ importHint(r.type) }}
            </div>
          </div>

          <div v-if="copiedMirrorKey === keyOf(r)" class="fq-copy-url">
            {{ mirrorUrl(r) }}
            <div style="margin-top: 4px">
              jsDelivr 镜像地址（GitHub Pages 访问较慢时使用），导入位置同上
            </div>
          </div>

          <div v-if="importedKey === keyOf(r)" class="fq-copy-url">
            已尝试唤起 FQHouseOH（需已安装支持一键导入的新版本）。若未弹出打开应用提示：
            请在鸿蒙设备浏览器中点击，或改用「下载资源文件 / 复制网络导入地址」手动导入。
          </div>

          <template v-if="expandedKey === keyOf(r)">
            <div class="fq-preview-label">载荷内容（{{ r.payloadFile }}）</div>
            <pre class="fq-preview">{{
              previewLoading === keyOf(r)
                ? '加载中…'
                : (previews[keyOf(r)] || '')
            }}</pre>
          </template>
        </article>
      </div>
    </template>
    <div v-else class="fq-empty">正在加载资源目录…</div>
  </div>

  <Teleport to="body">
    <div v-if="themePreview" class="fq-theme-modal" @click.self="closeThemePreview">
      <div class="fq-theme-dialog" role="dialog" aria-modal="true" aria-label="主题效果预览">
        <div class="fq-theme-head">
          <div class="fq-theme-title">
            <strong>{{ themePreview.r.name }}</strong>
            <span class="fq-help">{{ themePreview.r.author }} · v{{ themePreview.r.version }} · {{ themePreview.r.license }}</span>
          </div>
          <button class="fq-btn" type="button" @click="closeThemePreview">关闭</button>
        </div>

        <div v-if="themePreview.data.themes.length > 1" class="fq-theme-tabs">
          <button
            v-for="(t, i) in themePreview.data.themes"
            :key="i"
            class="fq-chip"
            :class="{ 'is-active': themePreview.themeIndex === i }"
            type="button"
            @click="themePreview.themeIndex = i"
          >{{ t.name || `主题 ${i + 1}` }}</button>
        </div>

        <div class="fq-theme-modes">
          <div v-for="mode in ['light', 'dark']" :key="mode" class="fq-theme-mode">
            <div class="fq-theme-preview" :style="themePreviewStyle(themePreviewTheme, mode)">
              <div class="fq-theme-sample">
                <p>暮色漫过窗棂，屋里只剩下炭火偶尔爆开的轻响。</p>
                <p><span :style="themeDialogueStyle(themePreviewTheme, mode)">“你终于肯来了。”他放下手中的茶盏，语气听不出喜怒。</span></p>
                <p>她站在门口，指尖微微发凉，半晌才轻声应了一句，屋里重新安静下来。</p>
              </div>
            </div>
            <div class="fq-theme-caption">
              <strong>{{ mode === 'light' ? '浅色模式' : '深色模式' }}</strong>
              <span>{{ themeFontSummary(themePreviewTheme, mode) }}</span>
              <span>{{ themeDlgSummary(themePreviewTheme, mode) }}</span>
              <span>{{ themeLayoutSummary(themePreviewTheme, mode) }}</span>
              <span v-if="themePreviewTheme && themePreviewTheme[mode + 'BgData']">已内嵌背景图</span>
            </div>
          </div>
        </div>

        <div class="fq-theme-foot">
          <a
            class="fq-btn is-primary"
            :href="payloadHref(themePreview.r)"
            :download="themePreview.r.payloadFile"
            target="_blank"
            rel="noreferrer"
          >下载主题文件（.fqtheme）</a>
          <span class="fq-help">样式为近似预览，实际效果以 FQHouseOH 阅读页为准；配色、字号行距、对话高亮与背景图均取自主题文件。</span>
        </div>
      </div>
    </div>
  </Teleport>
</template>
