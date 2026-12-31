<script setup>
import { computed, onMounted, ref } from 'vue'
import { withBase } from 'vitepress'

const REPO = 'crazypig321/FQHouseOH-Resources'
const DISCUSSIONS_URL = `https://github.com/${REPO}/discussions`
const NEW_DISCUSSION_URL = `${DISCUSSIONS_URL}/new/choose`

const CATEGORY_META = {
  announcements: { name: '社区公告', emoji: '📢', desc: '维护者发布的更新、资源站规则与活动公告' },
  general: { name: '综合讨论', emoji: '💬', desc: '关于 FQHouseOH、阅读、书源、主题等各类话题' },
  ideas: { name: '建议反馈', emoji: '💡', desc: '资源站或 FQHouseOH 的功能建议与改进想法' },
  polls: { name: '投票', emoji: '🗳️', desc: '发起投票，听听社区的选择' },
  'q-a': { name: '问题求助', emoji: '❓', desc: '使用、导入或投稿遇到问题来这里提问（可标记最佳回答）' },
  'show-and-tell': { name: '作品展示', emoji: '🙌', desc: '展示你制作的阅读主题、字体、规则与朗读方案' }
}

const data = ref(null)
const error = ref('')

function catName(c) {
  if (!c) return '讨论'
  const meta = CATEGORY_META[c.slug]
  return meta ? meta.name : (c.name || '讨论')
}

function catEmoji(c) {
  if (!c) return '💬'
  const meta = CATEGORY_META[c.slug]
  if (meta) return meta.emoji
  return String(c.emoji || '').replace(/^:|:$/g, '') || '💬'
}

function catDesc(c) {
  if (!c) return ''
  const meta = CATEGORY_META[c.slug]
  return meta ? meta.desc : (c.description || '')
}

function catUrl(c) {
  return `${DISCUSSIONS_URL}/categories/${encodeURIComponent(c.slug || 'general')}`
}

function formatDate(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

const categories = computed(() => {
  const list = data.value && Array.isArray(data.value.categories) ? data.value.categories : []
  // 将自定义未识别分类排在后面，已知分类按固定顺序展示
  const order = ['announcements', 'general', 'q-a', 'show-and-tell', 'ideas', 'polls']
  return [...list].sort((a, b) => {
    const ia = order.indexOf(a.slug)
    const ib = order.indexOf(b.slug)
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib)
  })
})

const GISCUS_TERM = 'FQHouseOH 社区留言板'

const discussions = computed(() => {
  const list = data.value && Array.isArray(data.value.discussions) ? data.value.discussions : []
  // 过滤 giscus 生成的留言板讨论，避免混入常规帖子列表
  return list.filter((d) => {
    if (!d) return false
    if (d.title === GISCUS_TERM) return false
    if (typeof d.title === 'string' && (d.title.startsWith('/') || d.title.endsWith('.html'))) return false
    return true
  })
})

onMounted(async () => {
  try {
    const url = `${withBase('/community/discussions.json')}?t=${Date.now()}`
    const res = await fetch(url, { cache: 'no-store' })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    data.value = await res.json()
  } catch (e) {
    error.value = `社区数据加载失败：${e.message || e}。你仍可直接前往 GitHub Discussions 浏览与发帖。`
  }
})
</script>

<template>
  <div class="fq-community">
    <div class="fq-community-hero">
      <div class="fq-community-hero-text">
        <h2>FQHouseOH 社区</h2>
        <p>
          社区基于 <strong>GitHub Discussions</strong> 搭建：使用 GitHub 账号即可<strong>发帖、评论、回复与点赞</strong>，
          无需额外注册。欢迎分享阅读主题、书源、字体、AI 规则与朗读方案，交流使用技巧或反馈问题。
        </p>
        <p class="fq-help">
          站内页面底部已嵌入评论框，可直接在本页留言评论；新开话题请点击「前往社区发帖」在 GitHub Discussions 选择分类发布。
        </p>
        <p class="fq-community-rule">
          社区仅用于学习与技术交流，请勿发布付费/商业广告、盗版内容、违法违规信息或他人隐私；遵守「使用须知与免责声明」。
        </p>
      </div>
      <div class="fq-community-actions">
        <a class="fq-btn is-primary" :href="NEW_DISCUSSION_URL" target="_blank" rel="noreferrer">前往社区发帖</a>
        <a class="fq-btn" :href="DISCUSSIONS_URL" target="_blank" rel="noreferrer">打开 GitHub Discussions</a>
        <a class="fq-btn" :href="withBase('/about')">查看社区规则</a>
      </div>
    </div>

    <h3 class="fq-community-section-title">讨论分类</h3>
    <div v-if="categories.length" class="fq-community-cats">
      <a v-for="c in categories" :key="c.slug" class="fq-community-cat" :href="catUrl(c)" target="_blank" rel="noreferrer">
        <span class="fq-community-cat-emoji">{{ catEmoji(c) }}</span>
        <span class="fq-community-cat-body">
          <strong>{{ catName(c) }}</strong>
          <span>{{ catDesc(c) }}</span>
        </span>
      </a>
    </div>
    <div v-else class="fq-empty">
      <a :href="DISCUSSIONS_URL" target="_blank" rel="noreferrer">前往 GitHub Discussions 查看分类 →</a>
    </div>

    <h3 class="fq-community-section-title">最新讨论</h3>
    <div v-if="error" class="fq-errors">{{ error }}</div>
    <div v-else-if="!data" class="fq-empty">正在加载社区讨论…</div>
    <div v-else-if="discussions.length === 0" class="fq-empty">
      还没有讨论，<a :href="NEW_DISCUSSION_URL" target="_blank" rel="noreferrer">来发起第一个话题 →</a>
    </div>
    <div v-else class="fq-community-posts">
      <a v-for="d in discussions" :key="d.number" class="fq-community-post" :href="d.url" target="_blank" rel="noreferrer">
        <div class="fq-community-post-head">
          <span class="fq-community-post-title">{{ d.title }}</span>
          <span class="fq-community-post-cat">{{ catEmoji(d.category) }} {{ catName(d.category) }}</span>
        </div>
        <p v-if="d.excerpt" class="fq-community-post-excerpt">{{ d.excerpt }}</p>
        <div class="fq-community-post-meta">
          <span v-if="d.author">@{{ d.author.login }}</span>
          <span>更新于 {{ formatDate(d.updatedAt) }}</span>
          <span>💬 {{ d.comments }} 条评论</span>
          <span v-if="d.upvoteCount">👍 {{ d.upvoteCount }}</span>
          <span>#{{ d.number }}</span>
        </div>
      </a>
    </div>

    <div class="fq-community-foot">
      <span>讨论数据每 6 小时自动同步一次，发帖/评论后会尽快显示；所有互动均在 GitHub Discussions 完成。</span>
    </div>
  </div>
</template>
