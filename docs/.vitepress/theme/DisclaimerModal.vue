<script setup>
import { onMounted, ref } from 'vue'
import { withBase } from 'vitepress'

const STORAGE_KEY = 'fq_disclaimer_agreed_v1'
const show = ref(false)
const aboutHref = withBase('/about')
const disclaimerHref = withBase('/about#disclaimer')

function agree() {
  try {
    localStorage.setItem(STORAGE_KEY, '1')
  } catch (e) {
    // 隐私模式等无法写入时仅本次关闭
  }
  show.value = false
  document.documentElement.classList.remove('fq-modal-open')
}

onMounted(() => {
  let agreed = ''
  try {
    agreed = localStorage.getItem(STORAGE_KEY) || ''
  } catch (e) {
    agreed = ''
  }
  if (agreed !== '1') {
    show.value = true
    document.documentElement.classList.add('fq-modal-open')
  }
})
</script>

<template>
  <Teleport to="body">
    <div v-if="show" class="fq-disc-modal" role="dialog" aria-modal="true" aria-label="使用须知与免责声明">
      <div class="fq-disc-dialog">
        <div class="fq-disc-head">
          <h2>使用须知与免责声明</h2>
          <span class="fq-disc-badge">首次访问请阅读</span>
        </div>
        <p class="fq-disc-lead">
          欢迎使用 <strong>FQHouseOH 鸿蒙版资源仓库</strong>。本站是面向学习与技术交流的非商业开源资源站，请在继续使用前仔细阅读以下内容：
        </p>
        <ul class="fq-disc-list">
          <li><strong>仅限学习交流：</strong>本站提供的资源规范、AI 提示词、书源、主题、字体、AI 规则、TTS 引擎配置、分角色朗读方案、正文替换规则等，仅用于学习研究、技术交流与个人非商业使用。</li>
          <li><strong>严禁滥用：</strong>禁止将本站资源、接口或生成能力用于任何商业售卖、付费分发、付费代下、批量抓取、恶意攻击、传播违法信息，或绕过第三方站点付费/版权保护等用途。</li>
          <li><strong>完全免费：</strong>本站不提供任何付费内容、会员或付费服务；任何以本站名义收费、售卖资源的行为均与本站无关，请勿上当。</li>
          <li><strong>资源来源与版权：</strong>资源由社区投稿或整理自公开网络，版权归原作者/原站点所有；本站不托管盗版正文，书源仅指向第三方公开站点。如有侵权，请通过仓库 Issue 联系删除。</li>
          <li><strong>投稿者责任：</strong>投稿者须保证内容合法、有权发布、不含任何密钥/账号凭据；AI 生成内容须自行核实后使用。</li>
          <li><strong>免责声明：</strong>本站对资源的准确性、完整性、可用性与合法性不作任何明示或暗示保证；因使用或无法使用本站资源产生的任何直接或间接损失，由使用者自行承担。第三方站点、DeepSeek 等服务的行为与本站无关。</li>
        </ul>
        <p class="fq-disc-note">
          继续使用本站即表示你已理解并同意上述条款。完整内容可在
          <a :href="aboutHref">「关于」</a> 页面查看。
        </p>
        <div class="fq-disc-actions">
          <a class="fq-btn" :href="disclaimerHref" target="_blank" rel="noreferrer">查看完整免责声明</a>
          <button class="fq-btn is-primary" type="button" @click="agree">我已阅读并同意，继续使用</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>
