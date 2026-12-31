<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'

const REPO = 'crazypig321/FQHouseOH-Resources'
const REPO_ID = 'R_kgDOWntDGQ'
const CATEGORY = 'General'
const CATEGORY_ID = 'DIC_kwDOWntDGc4DO1OP'
const TERM = 'FQHouseOH 社区留言板'
const DISCUSSIONS_URL = `https://github.com/${REPO}/discussions/categories/general`
const GISCUS_APP_URL = 'https://github.com/apps/giscus'

const container = ref(null)
const loaded = ref(false)
const slow = ref(false)
let themeObserver = null
let themeTimer = 0
let slowTimer = 0

function currentTheme() {
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light'
}

function applyFrameTheme() {
  const el = container.value
  if (!el) return
  const iframe = el.querySelector('iframe.giscus-frame')
  if (iframe && iframe.contentWindow) {
    try {
      iframe.contentWindow.postMessage({ giscus: { setConfig: { theme: currentTheme() } } }, 'https://giscus.app')
    } catch (e) {
      // ignore
    }
  }
}

function renderGiscus() {
  const el = container.value
  if (!el) return
  el.innerHTML = ''
  const s = document.createElement('script')
  s.src = 'https://giscus.app/client.js'
  s.async = true
  s.crossOrigin = 'anonymous'
  const attrs = {
    'data-repo': REPO,
    'data-repo-id': REPO_ID,
    'data-category': CATEGORY,
    'data-category-id': CATEGORY_ID,
    'data-mapping': 'specific',
    'data-term': TERM,
    'data-strict': '0',
    'data-reactions-enabled': '1',
    'data-emit-metadata': '0',
    'data-input-position': 'top',
    'data-theme': currentTheme(),
    'data-lang': 'zh-CN',
    'data-loading': 'eager'
  }
  for (const [k, v] of Object.entries(attrs)) s.setAttribute(k, v)
  el.appendChild(s)
}

function onGiscusMessage(event) {
  if (event.origin !== 'https://giscus.app') return
  const data = event.data
  if (data && typeof data === 'object' && data.giscus) {
    loaded.value = true
    slow.value = false
  }
}

onMounted(() => {
  renderGiscus()
  window.addEventListener('message', onGiscusMessage)
  slowTimer = window.setTimeout(() => {
    if (!loaded.value) slow.value = true
  }, 8000)
  if (typeof MutationObserver !== 'undefined') {
    themeObserver = new MutationObserver(() => {
      if (themeTimer) clearTimeout(themeTimer)
      themeTimer = setTimeout(applyFrameTheme, 120)
    })
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('message', onGiscusMessage)
  if (themeObserver) themeObserver.disconnect()
  if (themeTimer) clearTimeout(themeTimer)
  if (slowTimer) clearTimeout(slowTimer)
  if (container.value) container.value.innerHTML = ''
})
</script>

<template>
  <section class="fq-giscus-section">
    <div class="fq-giscus-head">
      <h3 class="fq-community-section-title">站内留言 / 评论</h3>
      <p class="fq-help">
        使用 GitHub 账号登录即可<strong>在本页直接评论、回复与点赞</strong>（基于 giscus + GitHub Discussions，首次评论会弹 GitHub 授权登录）。
        新开话题/发帖仍在 GitHub Discussions 进行；若评论区提示未安装或无法加载，请由仓库维护者先安装 giscus App。
      </p>
      <div class="fq-actions">
        <a class="fq-btn" :href="GISCUS_APP_URL" target="_blank" rel="noreferrer">安装 giscus App（维护者）</a>
        <a class="fq-btn" :href="DISCUSSIONS_URL" target="_blank" rel="noreferrer">在 GitHub 查看留言讨论</a>
      </div>
    </div>
    <div class="fq-giscus-container">
      <div ref="container" class="fq-giscus-mount"></div>
      <div v-if="slow && !loaded" class="fq-giscus-fallback">
        <strong>评论组件加载较慢或 giscus.app 当前无法访问。</strong>
        可稍等片刻或刷新重试；也可以直接前往
        <a :href="DISCUSSIONS_URL" target="_blank" rel="noreferrer">GitHub 留言讨论</a>
        发表评论。
      </div>
    </div>
  </section>
</template>
