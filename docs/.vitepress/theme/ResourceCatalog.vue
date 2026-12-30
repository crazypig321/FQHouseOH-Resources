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
const previews = ref({})
const previewLoading = ref('')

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
      return `${s.family || ''} · ${String(s.format || '').toUpperCase()} · ${fmtSize(s.size)} · 预览：${s.previewText || ''}`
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

function keyOf(r) {
  return `${r.type}/${r.id}`
}

function canPreview(r) {
  return r.payloadKind === 'json'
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
    const res = await fetch(withBase('/resources/index.json'))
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

          <div v-if="r.notes" class="fq-summary">{{ r.notes }}</div>

          <div class="fq-actions">
            <a
              v-if="r.payload"
              class="fq-btn is-primary"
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
</template>
