<script setup>
import { computed, onUnmounted, ref, watch } from 'vue'
import { withBase } from 'vitepress'
import { DEEPSEEK_PROMPTS, getDeepSeekPrompt } from './deepseekPrompts.js'
import { bytesToBase64 } from './submitCore.js'

const key = ref(DEEPSEEK_PROMPTS[0].key)
const promptText = ref(getDeepSeekPrompt(key.value).prompt)
const status = ref('')

const current = computed(() => getDeepSeekPrompt(key.value))
const submitHref = computed(() => withBase('/submit'))

/* 主题背景图 → base64 转换 */
const lightBg = ref(null)
const darkBg = ref(null)
const bgError = ref('')
const bgStatus = ref('')

function revokeBg(rec) {
  if (rec && rec.url) {
    try { URL.revokeObjectURL(rec.url) } catch (e) { /* ignore */ }
  }
}

function clearBgSelection() {
  revokeBg(lightBg.value)
  revokeBg(darkBg.value)
  lightBg.value = null
  darkBg.value = null
  bgError.value = ''
  bgStatus.value = ''
}

watch(key, () => {
  promptText.value = getDeepSeekPrompt(key.value).prompt
  status.value = ''
  clearBgSelection()
})

function setPromptBgLine(kind, value) {
  const label = kind === 'light' ? '浅色' : '深色'
  const re = new RegExp(`^- ${label}背景图 base64.*$`, 'm')
  const line = `- ${label}背景图 base64（可选，不含 data: 前缀，没有就留空）：${value}`
  if (re.test(promptText.value)) {
    promptText.value = promptText.value.replace(re, line)
  } else {
    promptText.value = `${promptText.value.trimEnd()}\n${line}`
  }
}

async function handleBg(kind, e) {
  bgError.value = ''
  bgStatus.value = ''
  const f = e.target.files && e.target.files[0] ? e.target.files[0] : null
  if (!f) return
  if (!/^image\//.test(f.type)) {
    bgError.value = `「${f.name}」不是图片文件，请选择 jpg / png / webp 等图片`
    e.target.value = ''
    return
  }
  if (f.size > 16 * 1024 * 1024) {
    bgError.value = `「${f.name}」超过 16MB 上限`
    e.target.value = ''
    return
  }
  const bytes = new Uint8Array(await f.arrayBuffer())
  const b64 = bytesToBase64(bytes)
  const rec = { name: f.name, size: f.size, b64, url: URL.createObjectURL(f) }
  const old = kind === 'light' ? lightBg.value : darkBg.value
  revokeBg(old)
  if (kind === 'light') lightBg.value = rec
  else darkBg.value = rec
  setPromptBgLine(kind, b64)
  bgStatus.value = `已转换「${f.name}」：${(f.size / 1024).toFixed(1)} KB 图片 → ${(b64.length / 1024).toFixed(0)} KB base64，并写入上方提示词对应行。`
}

async function copyBgBase64(kind) {
  const rec = kind === 'light' ? lightBg.value : darkBg.value
  if (!rec) return
  const ok = await copyText(rec.b64)
  bgStatus.value = ok ? `已复制${kind === 'light' ? '浅色' : '深色'}背景图 base64（${rec.b64.length} 字符）。` : '复制失败，请手动复制。'
}

function clearBg(kind) {
  const rec = kind === 'light' ? lightBg.value : darkBg.value
  revokeBg(rec)
  if (kind === 'light') lightBg.value = null
  else darkBg.value = null
  setPromptBgLine(kind, '<填写或留空>')
  bgStatus.value = `已清除${kind === 'light' ? '浅色' : '深色'}背景图。`
}

onUnmounted(() => clearBgSelection())

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch (e) {
    const ta = document.createElement('textarea')
    ta.value = text
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(ta)
    return ok
  }
}

async function copyPrompt() {
  const ok = await copyText(promptText.value)
  status.value = ok
    ? `已复制「${current.value.label}」提示词，请粘贴到 DeepSeek 网页版对话框发送。`
    : '复制失败，请手动全选提示词并复制。'
}

async function copyAndOpen() {
  await copyText(promptText.value)
  window.open('https://chat.deepseek.com/', '_blank', 'noopener')
  status.value = `已复制提示词并打开 DeepSeek 网页版（新标签页）：在对话框中粘贴（Ctrl+V）并发送，等待模型输出完整 JSON。`
}

function resetPrompt() {
  promptText.value = getDeepSeekPrompt(key.value).prompt
  status.value = '已恢复默认提示词模板。'
}
</script>

<template>
  <div class="fq-deepseek">
    <div class="fq-notice">
      DeepSeek 网页版（chat.deepseek.com）设置了 <code>frame-ancestors 'none'</code>，浏览器禁止第三方站点用 iframe 嵌套其页面，
      因此这里采用「<strong>生成提示词 → 在新标签页打开 DeepSeek 网页版 → 粘贴结果回站校验并投稿</strong>」的流程，无需 API Key。
    </div>

    <section class="fq-panel">
      <h3>1. 选择要生成的资源，准备提示词</h3>
      <div class="fq-row">
        <div class="fq-field fq-grow">
          <label class="fq-label" for="fq-ds-type">资源类型 *</label>
          <select id="fq-ds-type" v-model="key" class="fq-select">
            <option v-for="p in DEEPSEEK_PROMPTS" :key="p.key" :value="p.key">{{ p.label }}</option>
          </select>
        </div>
      </div>
      <p class="fq-help">
        提示词末尾的「我的信息如下 / 我的书/场景信息」请替换成真实信息（站点、角色、引擎列表等），也可以按需修改规则要求。
        生成标准与字段限制见对应类型的「资源标准」。
      </p>
      <p v-if="current.type === 'theme'" class="fq-ok">
        主题支持背景图（lightBgData / darkBgData）与版面参数（眉页/眉脚偏移 -20~20vp、正文左右避让 0~60vp，开关为 false 时跟随全局）；
        更推荐让 DeepSeek 只生成配色与结构，然后到「网页投稿」选择 theme 后直接上传背景图片，页面会自动转 base64 合并进主题文件。
      </p>
      <div class="fq-field">
        <label class="fq-label" for="fq-ds-prompt">提示词（可编辑）</label>
        <textarea
          id="fq-ds-prompt"
          v-model="promptText"
          class="fq-textarea fq-code"
          rows="16"
          spellcheck="false"
        ></textarea>
      </div>
      <div class="fq-actions">
        <button class="fq-btn" type="button" @click="copyPrompt">复制提示词</button>
        <button class="fq-btn is-primary" type="button" @click="copyAndOpen">复制并打开 DeepSeek 网页版</button>
        <button class="fq-btn" type="button" @click="resetPrompt">恢复默认模板</button>
      </div>
      <div v-if="status" class="fq-ok">{{ status }}</div>
    </section>

    <section v-if="current.type === 'theme'" class="fq-panel">
      <h3>主题背景图转换（图片 → base64）</h3>
      <p class="fq-help">
        选择浅色 / 深色背景图片后，自动转为 base64（不含 <code>data:</code> 前缀）并写入上方提示词的对应行，
        最终由 DeepSeek 写入主题文件的 <code>lightBgData</code> / <code>darkBgData</code>。
        单张图片不超过 16MB；提示词里 base64 很长时模型可能复述不完整，建议用 200KB 以内的小图，或改用「网页投稿」页直接上传图片自动合并。
      </p>
      <div class="fq-row">
        <div class="fq-field fq-grow">
          <label class="fq-label" for="fq-ds-light-bg">浅色背景图（lightBgData）</label>
          <input id="fq-ds-light-bg" class="fq-input" type="file" accept="image/*" @change="handleBg('light', $event)" />
          <template v-if="lightBg">
            <img class="fq-bg-preview" :src="lightBg.url" :alt="lightBg.name" />
            <div class="fq-help">{{ lightBg.name }} · {{ (lightBg.size / 1024).toFixed(1) }} KB · base64 {{ lightBg.b64.length }} 字符</div>
            <div class="fq-actions">
              <button class="fq-btn" type="button" @click="copyBgBase64('light')">复制 base64</button>
              <button class="fq-btn" type="button" @click="clearBg('light')">清除</button>
            </div>
          </template>
        </div>
        <div class="fq-field fq-grow">
          <label class="fq-label" for="fq-ds-dark-bg">深色背景图（darkBgData）</label>
          <input id="fq-ds-dark-bg" class="fq-input" type="file" accept="image/*" @change="handleBg('dark', $event)" />
          <template v-if="darkBg">
            <img class="fq-bg-preview" :src="darkBg.url" :alt="darkBg.name" />
            <div class="fq-help">{{ darkBg.name }} · {{ (darkBg.size / 1024).toFixed(1) }} KB · base64 {{ darkBg.b64.length }} 字符</div>
            <div class="fq-actions">
              <button class="fq-btn" type="button" @click="copyBgBase64('dark')">复制 base64</button>
              <button class="fq-btn" type="button" @click="clearBg('dark')">清除</button>
            </div>
          </template>
        </div>
      </div>
      <div v-if="bgError" class="fq-errors"><ul><li>{{ bgError }}</li></ul></div>
      <div v-if="bgStatus" class="fq-ok">{{ bgStatus }}</div>
    </section>

    <section class="fq-panel">
      <h3>2. 在 DeepSeek 网页版中生成</h3>
      <ol class="fq-help">
        <li>在打开的 <code>chat.deepseek.com</code> 标签页中登录（如未登录），把提示词粘贴到对话框发送；</li>
        <li>要求模型<strong>只输出 JSON</strong>，不要解释、不要 Markdown 代码块（可在对话中回复「只输出纯 JSON」纠正）；</li>
        <li>若还有缺失信息，直接在 DeepSeek 对话里补充后让它重新输出，直到 JSON 完整；</li>
        <li>复制生成的 JSON（书源 / AI 规则 / TTS 引擎 / 正文替换规则 / 主题文件内容 / 分角色方案；字体类型为 meta.json）。</li>
      </ol>
    </section>

    <section class="fq-panel">
      <h3>3. 回到网站校验并投稿</h3>
      <p class="fq-help">
        生成完成后打开「网页投稿」：选择相同类型的资源，把 JSON 粘贴到载荷输入框（或保存为文件选择上传），
        页面会先做本地格式与密钥校验，通过后可直接 <strong>Issue 投稿（无需 Token）</strong> 或自动创建 Pull Request。
        字体类型的 meta.json 也可直接在投稿页填写字段后上传字体文件。
      </p>
      <div class="fq-actions">
        <a class="fq-btn is-primary" :href="submitHref" target="_blank" rel="noreferrer">前往网页投稿粘贴生成结果 →</a>
        <a class="fq-btn" :href="withBase('/standards/')" target="_blank" rel="noreferrer">查看资源标准</a>
      </div>
    </section>
  </div>
</template>
