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

/* ---------------- 背景粒子特效 ---------------- */
let fxCanvas = null
let fxCtx = null
let fxRaf = 0
let fxEnabled = false
let fxFilled = false
let fxW = 0
let fxH = 0
let fxDpr = 1
let fxLast = 0
let lastTrailAt = 0
const ambient = []
const particles = []

function prefersReducedMotion() {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function rand(min, max) {
  return min + Math.random() * (max - min)
}

function resizeFx() {
  if (!fxCanvas || !fxCtx) return
  fxDpr = Math.min(window.devicePixelRatio || 1, 2)
  fxW = window.innerWidth
  fxH = window.innerHeight
  fxCanvas.width = Math.floor(fxW * fxDpr)
  fxCanvas.height = Math.floor(fxH * fxDpr)
  fxCanvas.style.width = `${fxW}px`
  fxCanvas.style.height = `${fxH}px`
  fxCtx.setTransform(fxDpr, 0, 0, fxDpr, 0, 0)
  fxFilled = true
}

function ambientTarget() {
  return Math.min(30, Math.max(12, Math.round((fxW * fxH) / 52000)))
}

function seedAmbient() {
  ambient.length = 0
  const n = ambientTarget()
  for (let i = 0; i < n; i++) {
    ambient.push({
      x: rand(0, fxW),
      y: rand(0, fxH),
      vx: rand(-14, 14),
      vy: rand(-10, 16),
      r: rand(2, 5),
      phase: rand(0, Math.PI * 2),
      sway: rand(0.3, 1.1),
      tomato: Math.random() < 0.3,
      rot: rand(0, Math.PI * 2),
      vr: rand(-0.6, 0.6),
      alpha: rand(0.18, 0.42)
    })
  }
}

function drawTomato(ctx, x, y, r, rot, alpha) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(rot)
  ctx.globalAlpha = alpha
  ctx.shadowColor = 'rgba(244, 67, 54, 0.65)'
  ctx.shadowBlur = r * 2.2

  const body = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.12, 0, 0, r * 1.05)
  body.addColorStop(0, '#ff9a76')
  body.addColorStop(0.45, '#ff5a3c')
  body.addColorStop(1, '#d32f2f')
  ctx.beginPath()
  ctx.ellipse(0, r * 0.08, r, r * 0.94, 0, 0, Math.PI * 2)
  ctx.fillStyle = body
  ctx.fill()

  ctx.shadowBlur = 0
  ctx.globalAlpha = alpha * 0.45
  ctx.beginPath()
  ctx.ellipse(-r * 0.34, -r * 0.24, r * 0.28, r * 0.18, -0.5, 0, Math.PI * 2)
  ctx.fillStyle = '#ffffff'
  ctx.fill()

  // 顶部绿叶
  ctx.globalAlpha = alpha
  ctx.fillStyle = '#43a047'
  ctx.save()
  ctx.translate(0, -r * 0.74)
  for (let i = 0; i < 5; i++) {
    ctx.save()
    ctx.rotate((i - 2) * 0.62)
    ctx.beginPath()
    ctx.ellipse(r * 0.42, 0, r * 0.46, r * 0.15, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
  // 果蒂
  ctx.fillStyle = '#2e7d32'
  ctx.beginPath()
  ctx.ellipse(0, -r * 0.18, r * 0.1, r * 0.28, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  ctx.restore()
}

function drawMote(ctx, x, y, r, alpha, color) {
  ctx.save()
  ctx.globalAlpha = alpha
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * 2.4)
  g.addColorStop(0, color || 'rgba(255, 138, 80, 0.95)')
  g.addColorStop(0.45, color ? 'rgba(255, 138, 80, 0.45)' : 'rgba(255, 138, 80, 0.45)')
  g.addColorStop(1, 'rgba(255, 138, 80, 0)')
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(x, y, r * 2.4, 0, Math.PI * 2)
  ctx.fill()
  ctx.globalAlpha = alpha * 0.9
  ctx.fillStyle = color || '#ff7a45'
  ctx.beginPath()
  ctx.arc(x, y, r * 0.72, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

function spawnTrail(x, y) {
  if (particles.length > 200) particles.shift()
  const tomato = Math.random() < 0.38
  particles.push({
    x,
    y,
    vx: rand(-26, 26),
    vy: rand(-36, 4),
    gravity: tomato ? 95 : -8,
    r: tomato ? rand(3.2, 6) : rand(1.6, 3),
    life: 0,
    maxLife: tomato ? rand(0.9, 1.5) : rand(0.7, 1.2),
    rot: rand(0, Math.PI * 2),
    vr: rand(-2, 2),
    tomato,
    alpha: tomato ? rand(0.55, 0.85) : rand(0.4, 0.7)
  })
}

function spawnBurst(x, y) {
  const count = 16
  for (let i = 0; i < count; i++) {
    if (particles.length > 220) particles.shift()
    const angle = rand(0, Math.PI * 2)
    const speed = rand(90, 300)
    const tomato = i < 12 || Math.random() < 0.5
    particles.push({
      x: x + rand(-4, 4),
      y: y + rand(-4, 4),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - rand(30, 90),
      gravity: rand(210, 330),
      r: tomato ? rand(4.5, 9.5) : rand(2, 3.6),
      life: 0,
      maxLife: tomato ? rand(0.9, 1.6) : rand(0.6, 1.1),
      rot: rand(0, Math.PI * 2),
      vr: rand(-6, 6),
      tomato,
      alpha: tomato ? rand(0.75, 1) : rand(0.5, 0.85)
    })
  }
}

function stepFx(dt, time) {
  const ctx = fxCtx
  if (!ctx) return
  ctx.clearRect(0, 0, fxW, fxH)

  const px = pendingPointer && pendingPointer.x >= 0 ? pendingPointer.x : -9999
  const py = pendingPointer && pendingPointer.y >= 0 ? pendingPointer.y : -9999

  // 背景漂浮微粒 + 小番茄
  for (let i = 0; i < ambient.length; i++) {
    let p = ambient[i]
    p.x += p.vx * dt
    p.y += p.vy * dt
    p.rot += p.vr * dt

    // 鼠标靠近时轻微被推开
    if (px > 0) {
      const dx = p.x - px
      const dy = p.y - py
      const d2 = dx * dx + dy * dy
      if (d2 > 0.01 && d2 < 15000) {
        const d = Math.sqrt(d2)
        const force = (1 - d / 122) * 26
        p.x += (dx / d) * force * dt * 10
        p.y += (dy / d) * force * dt * 10
      }
    }

    if (p.x < -30) p.x = fxW + 30
    if (p.x > fxW + 30) p.x = -30
    if (p.y < -30) p.y = fxH + 30
    if (p.y > fxH + 30) p.y = -30

    const twinkle = 0.72 + Math.sin(time * p.sway + p.phase) * 0.28
    const a = p.alpha * twinkle
    if (p.tomato) {
      drawTomato(ctx, p.x, p.y, p.r * 1.25, p.rot, a)
    } else {
      drawMote(ctx, p.x, p.y, p.r * 0.7, a)
    }
  }

  // 鼠标轨迹 / 点击爆发的番茄粒子
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i]
    p.life += dt
    if (p.life >= p.maxLife) {
      particles.splice(i, 1)
      continue
    }
    p.vy += p.gravity * dt
    p.vx *= 1 - 1.1 * dt
    p.x += p.vx * dt
    p.y += p.vy * dt
    p.rot += p.vr * dt
    const k = p.life / p.maxLife
    const fade = k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85
    const alpha = Math.max(0, p.alpha * fade)
    if (p.tomato) {
      drawTomato(ctx, p.x, p.y, p.r, p.rot, alpha)
    } else {
      drawMote(ctx, p.x, p.y, p.r, alpha)
    }
  }
}

function fxLoop(ts) {
  if (!fxEnabled) return
  const time = ts / 1000
  let dt = fxLast ? (ts - fxLast) / 1000 : 0.016
  fxLast = ts
  if (dt > 0.05) dt = 0.05
  if (!fxFilled) resizeFx()
  if (!document.hidden) stepFx(dt, time)
  fxRaf = requestAnimationFrame(fxLoop)
}

let fxPrevX = 0
let fxPrevY = 0
let fxMoveDist = 0

function onFxPointerMove(e) {
  if (!fxEnabled) return
  const now = performance.now()
  fxPrevX = fxPrevX || e.clientX
  fxPrevY = fxPrevY || e.clientY
  fxMoveDist += Math.hypot(e.clientX - fxPrevX, e.clientY - fxPrevY)
  fxPrevX = e.clientX
  fxPrevY = e.clientY
  if (now - lastTrailAt > 44 && fxMoveDist > 8) {
    lastTrailAt = now
    fxMoveDist = 0
    spawnTrail(e.clientX + rand(-6, 6), e.clientY + rand(-6, 6))
  }
}

function onFxPointerDown(e) {
  if (!fxEnabled) return
  spawnBurst(e.clientX, e.clientY)
}

function initFx() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return
  if (prefersReducedMotion() || window.matchMedia('(pointer: coarse)').matches) return
  const canvas = document.createElement('canvas')
  canvas.className = 'fq-particles'
  canvas.setAttribute('aria-hidden', 'true')
  document.body.appendChild(canvas)
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    canvas.remove()
    return
  }
  fxCanvas = canvas
  fxCtx = ctx
  fxEnabled = true
  resizeFx()
  seedAmbient()
  window.addEventListener('resize', resizeFx, { passive: true })
  window.addEventListener('pointermove', onFxPointerMove, { passive: true })
  window.addEventListener('pointerdown', onFxPointerDown, { passive: true })
  fxRaf = requestAnimationFrame(fxLoop)
}

function destroyFx() {
  fxEnabled = false
  window.removeEventListener('resize', resizeFx)
  window.removeEventListener('pointermove', onFxPointerMove)
  window.removeEventListener('pointerdown', onFxPointerDown)
  if (fxRaf) cancelAnimationFrame(fxRaf)
  if (fxCanvas) fxCanvas.remove()
  fxCanvas = null
  fxCtx = null
}

/* ---------------- 滚动进度 / 卡片聚光 / 滚动显现 ---------------- */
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
  const nodes = document.querySelectorAll('.vp-doc h2, .VPFeature, .fq-card, .fq-panel')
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
  window.setTimeout(() => el && el.classList.remove('fq-route-enter'), 440)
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

  initFx()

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
  destroyFx()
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
