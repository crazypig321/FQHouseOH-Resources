<script setup>
import DefaultTheme from 'vitepress/theme'
import { nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vitepress'

const route = useRoute()
const wrap = ref(null)
const progress = ref(0)
const glowEl = ref(null)
const dotEl = ref(null)

let scrollRaf = 0
let revealIO = null
let mutationObserver = null
let mutationTimer = 0
let pointerRaf = 0
let pendingPointer = null
let cursorRaf = 0
let cursorEnabled = false
let mouseX = -9999
let mouseY = -9999
let glowX = -9999
let glowY = -9999
let dotX = -9999
let dotY = -9999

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

function updateCursor() {
  if (!cursorEnabled) return
  mouseX = pendingPointer ? pendingPointer.x : mouseX
  mouseY = pendingPointer ? pendingPointer.y : mouseY
  // 光晕缓动跟随，圆点快速跟随
  glowX += (mouseX - glowX) * 0.12
  glowY += (mouseY - glowY) * 0.12
  dotX += (mouseX - dotX) * 0.45
  dotY += (mouseY - dotY) * 0.45
  const glow = glowEl.value
  const dot = dotEl.value
  if (glow) glow.style.transform = `translate3d(${glowX.toFixed(1)}px, ${glowY.toFixed(1)}px, 0)`
  if (dot) dot.style.transform = `translate3d(${dotX.toFixed(1)}px, ${dotY.toFixed(1)}px, 0)`
  cursorRaf = requestAnimationFrame(updateCursor)
}

function onCursorMove(e) {
  if (!cursorEnabled) return
  mouseX = e.clientX
  mouseY = e.clientY
  if (glowEl.value && !glowEl.value.classList.contains('is-active')) {
    glowX = mouseX
    glowY = mouseY
    dotX = mouseX
    dotY = mouseY
    glowEl.value.classList.add('is-active')
    if (dotEl.value) dotEl.value.classList.add('is-active')
  }
}

function onCursorLeave() {
  if (glowEl.value) glowEl.value.classList.remove('is-active')
  if (dotEl.value) dotEl.value.classList.remove('is-active')
}

function initCursor() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const coarse = window.matchMedia('(pointer: coarse)').matches
  if (reduced || coarse) return
  cursorEnabled = true
  window.addEventListener('pointermove', onCursorMove, { passive: true })
  document.addEventListener('pointerleave', onCursorLeave, { passive: true })
  window.addEventListener('blur', onCursorLeave)
  cursorRaf = requestAnimationFrame(updateCursor)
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

  initCursor()

  await nextTick()
  playRouteEnter()
  markReveal()
  updateProgress()
})

onUnmounted(() => {
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', onScroll)
  window.removeEventListener('pointermove', onPointerMove)
  window.removeEventListener('pointermove', onCursorMove)
  window.removeEventListener('blur', onCursorLeave)
  document.removeEventListener('pointerleave', onCursorLeave)
  if (revealIO) revealIO.disconnect()
  if (mutationObserver) mutationObserver.disconnect()
  if (scrollRaf) cancelAnimationFrame(scrollRaf)
  if (pointerRaf) cancelAnimationFrame(pointerRaf)
  if (cursorRaf) cancelAnimationFrame(cursorRaf)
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
    <div ref="glowEl" class="fq-cursor-glow" aria-hidden="true"></div>
    <div ref="dotEl" class="fq-cursor-dot" aria-hidden="true"></div>
    <DefaultTheme.Layout />
  </div>
</template>
