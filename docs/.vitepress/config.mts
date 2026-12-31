import { defineConfig } from 'vitepress'

const base = process.env.BASE_PATH || '/FQHouseOH-Resources/'
const repo = process.env.GITHUB_REPOSITORY || 'crazypig321/FQHouseOH-Resources'

function tokenize(text: string): string[] {
  const tokens: string[] = []
  const re = /[\u3400-\u4dbf\u4e00-\u9fff]|[A-Za-z0-9_]+/g
  let m: RegExpExecArray | null
  while ((m = re.exec(text)) !== null) {
    tokens.push(m[0].toLowerCase())
  }
  return tokens
}

const resourceTypes = [
  { key: 'book-source', label: 'Legado 书源' },
  { key: 'theme', label: '阅读主题' },
  { key: 'font', label: '阅读字体' },
  { key: 'ai-rule', label: 'AI 规则' },
  { key: 'tts-engine', label: 'TTS 引擎配置' },
  { key: 'voice-cast', label: '分角色朗读方案' },
  { key: 'replace-rule', label: '正文替换规则' }
]

const standardTypes = [
  { key: 'book-source', label: '书源标准' },
  { key: 'theme', label: '主题标准' },
  { key: 'font', label: '字体标准' },
  { key: 'ai-rule', label: 'AI 规则标准' },
  { key: 'tts-engine', label: 'TTS 引擎标准' },
  { key: 'voice-cast', label: '分角色方案标准' },
  { key: 'replace-rule', label: '正文替换标准' }
]

export default defineConfig({
  lang: 'zh-CN',
  title: 'FQHouseOH 资源站',
  description:
    'FQHouseOH 鸿蒙版资源仓库：Legado 书源、阅读主题、字体、AI 规则、TTS 引擎、分角色朗读方案、正文替换规则，附带 AI 生成标准。',
  base,
  lastUpdated: false,
  head: [
    ['meta', { name: 'theme-color', content: '#e0652b' }],
    ['link', { rel: 'icon', type: 'image/png', href: `${base}app-icon.png` }],
    ['link', { rel: 'apple-touch-icon', href: `${base}app-icon.png` }]
  ],
  themeConfig: {
    logo: '/app-icon.png',
    nav: [
      { text: '首页', link: '/' },
      {
        text: '资源库',
        items: [
          { text: '全部资源', link: '/resources/' },
          { text: '———', link: '/resources/' },
          ...resourceTypes.map((t) => ({ text: t.label, link: `/resources/${t.key}` }))
        ]
      },
      {
        text: '资源标准',
        items: [
          { text: '总则与 AI 提示词', link: '/standards/' },
          { text: '———', link: '/standards/' },
          ...standardTypes.map((t) => ({ text: t.label, link: `/standards/${t.key}` }))
        ]
      },
      { text: 'DeepSeek 生成', link: '/generate' },
      { text: '网页投稿', link: '/submit' },
      { text: '社区', link: '/community' },
      { text: '投稿指南', link: '/guide/submitting' },
      {
        text: '导入到应用',
        link: '/guide/import-to-app'
      },
      {
        text: '关于',
        items: [
          { text: '关于本站', link: '/about' },
          { text: '使用须知与免责声明', link: '/about#disclaimer' }
        ]
      }
    ],
    sidebar: {
      '/guide/': [
        {
          text: '使用与投稿',
          items: [
            { text: '快速开始', link: '/guide/' },
            { text: 'DeepSeek 生成资源', link: '/generate' },
            { text: '资源包规范', link: '/guide/package-format' },
            { text: '投稿流程（PR / Issue）', link: '/guide/submitting' },
            { text: '导入到 FQHouseOH', link: '/guide/import-to-app' }
          ]
        }
      ],
      '/standards/': [
        {
          text: '资源标准（AI 生成规范）',
          items: [
            { text: '总则与通用提示词', link: '/standards/' },
            ...standardTypes.map((t) => ({ text: t.label, link: `/standards/${t.key}` }))
          ]
        },
        {
          text: '参考文档（来自 FQHouseOH_TTS）',
          items: [
            { text: 'Legado 书源适配规则', link: '/standards/legado-adaptation' },
            { text: 'AI 识别规则生成指南（原文）', link: '/standards/ai-recognize-guide' },
            { text: 'AI 音色分配规则生成指南（原文）', link: '/standards/ai-assign-guide' }
          ]
        }
      ],
      '/resources/': [
        {
          text: '资源库',
          items: [
            { text: '全部资源', link: '/resources/' },
            ...resourceTypes.map((t) => ({ text: t.label, link: `/resources/${t.key}` }))
          ]
        }
      ]
    },
    search: {
      provider: 'local',
      options: {
        miniSearch: {
          options: {
            tokenize
          }
        },
        translations: {
          button: { buttonText: '搜索文档', buttonAriaLabel: '搜索文档' },
          modal: {
            noResultsText: '未找到相关结果',
            resetButtonTitle: '清除查询条件',
            footer: { selectText: '选择', navigateText: '切换', closeText: '关闭' }
          }
        }
      }
    },
    outline: { level: [2, 3], label: '本页目录' },
    docFooter: { prev: '上一页', next: '下一页' },
    returnToTopLabel: '回到顶部',
    sidebarMenuLabel: '菜单',
    darkModeSwitchLabel: '外观',
    lightModeSwitchTitle: '切换到浅色模式',
    darkModeSwitchTitle: '切换到深色模式',
    editLink: {
      pattern: `https://github.com/${repo}/edit/main/docs/:path`,
      text: '在 GitHub 上编辑此页'
    },
    footer: {
      message: 'FQHouseOH 资源仓库 · 各资源遵循其 meta.json 声明的许可',
      copyright: 'MIT Licensed'
    }
  }
})
