<script setup>
import { computed, ref, watch } from 'vue'
import { withBase } from 'vitepress'
import { DEEPSEEK_PROMPTS, getDeepSeekPrompt } from './deepseekPrompts.js'

const key = ref(DEEPSEEK_PROMPTS[0].key)
const promptText = ref(getDeepSeekPrompt(key.value).prompt)
const status = ref('')

const current = computed(() => getDeepSeekPrompt(key.value))
const submitHref = computed(() => withBase('/submit'))

watch(key, () => {
  promptText.value = getDeepSeekPrompt(key.value).prompt
  status.value = ''
})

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
        主题支持背景图：可在提示词末尾填入浅色/深色背景图 base64（对应 lightBgData / darkBgData）；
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
