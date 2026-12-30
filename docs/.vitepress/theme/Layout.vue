<script setup>
import DefaultTheme from 'vitepress/theme'
import { nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vitepress'

const route = useRoute()
const wrap = ref(null)
const progress = ref(0)

let scrollRaf = 0
let revealIO = null
let mutationObserver = null
let mutationTimer = 0
let pointerRaf = 0
let pendingPointer = null

function updateProgress() {
  scrollRaf = 0
  const doc = document.documentElement
  const max = doc.scrollHeight - window.innerHeight
  const y = window.scrollY || doc.scrollTop || 0
  progress.value = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0
}

function onScroll() {
  if (scrollRaf) return
  scrollRaf = requestAnimationFrame(updateProgress)
}

function applyPointerSpotlight() {
  pointerRaf = 0
  const pending = pendingPointer
  pendingPointer = null
  if (!pending || !pending.target) return
  const target = pending.target.closest ? pending.target.closest('.fq-card, .VPFeature, .fq-panel') : null
  if (!target) return
  const rect = target.getBoundingClientRect()
  target.style.setProperty('--fq-mx', `${pending.x - rect.left}px`)
  target.style.setProperty('--fq-my', `${pending.y - rect.top}px`)
}

function onPointerMove(e) {
  pendingPointer = { target: e.target, x: e.clientX, y: e.clientY }
  if (pointerRaf) return
  pointerRaf = requestAnimationFrame(applyPointerSpotlight)
}

function markReveal() {
  if (!revealIO) return
  const nodes = document.querySelectorAll(
    '.vp-doc h2, .VPFeature, .fq-card, .fq-panel'
  )
  const parents = new Map()
  nodes.forEach((el) => {
    if (!el.classList.contains('fq-reveal')) {
      el.classList.add('fq-reveal')
      const parent = el.parentElement
      const idx = parents.get(parent) || 0
      parents.set(parent, idx + 1)
      el.style.setProperty('--fq-delay', `${Math.min(idx, 6) * 55}ms`)
      revealIO.observe(el)
    }
  })
  // 卡片本身不需要 hover 位移与 reveal 叠加时冲突，交给 CSS 控制
}

function scheduleMark() {
  if (mutationTimer) return
  mutationTimer = setTimeout(() => {
    mutationTimer = 0
    markReveal()
  }, 120)
}

function playRouteEnter() {
  const el = wrap.value
  if (!el) return
  el.classList.remove('fq-route-enter')
  void el.offsetWidth
  el.classList.add('fq-route-enter')
  window.setTimeout(() => el && el.classList.remove('fq-route-enter'), 420)
}

watch(
  () => route.path,
  async () => {
    await nextTick()
    playRouteEnter()
    markReveal()
    updateProgress()
  }
)

onMounted(async () => {
  document.documentElement.classList.add('fq-fx')
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onScroll, { passive: true })
  window.addEventListener('pointermove', onPointerMove, { passive: true })

  if (typeof IntersectionObserver !== 'undefined') {
    revealIO = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in')
            revealIO.unobserve(entry.target)
          }
        }
      },
      { threshold: 0.06, rootMargin: '0px 0px -36px 0px' }
    )
  }

  if (typeof MutationObserver !== 'undefined') {
    mutationObserver = new MutationObserver(scheduleMark)
    mutationObserver.observe(document.body, { childList: true, subtree: true })
  }

  await nextTick()
  playRouteEnter()
  markReveal()
  updateProgress()
})

onUnmounted(() => {
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', onScroll)
  window.removeEventListener('pointermove', onPointerMove)
  if (revealIO) revealIO.disconnect()
  if (mutationObserver) mutationObserver.disconnect()
  if (scrollRaf) cancelAnimationFrame(scrollRaf)
  if (pointerRaf) cancelAnimationFrame(pointerRaf)
  if (mutationTimer) clearTimeout(mutationTimer)
  document.documentElement.classList.remove('fq-fx')
})
</script>

<template>
  <div ref="wrap" class="fq-page-wrap">
    <div
      class="fq-progress"
      :style="{ transform: `scaleX(${progress})`, opacity: progress > 0.01 ? 1 : 0 }"
      aria-hidden="true"
    ></div>
    <DefaultTheme.Layout />
  </div>
</template>
