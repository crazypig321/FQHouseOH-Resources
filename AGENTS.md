# AGENTS.md — FQHouseOH 资源站维护规则

本仓库是 **FQHouseOH（鸿蒙版）** 的资源站与文档站。**FQHouseOH 应用项目是资源格式与参数的唯一事实来源（Source of Truth）**；应用侧模型、字段、限制、导入行为、深链协议更新后，本仓库对应内容必须同步更新，不能只改一处。

## 参数/规则同步触发条件

当以下任一情况发生时，必须执行「同步检查与更新」：

1. FQHouseOH（`F:\HarmonyOS\Projects\crazypig\Gitea\FQHouseOH`）中资源相关模型/字段/校验/导入逻辑发生变化，例如：
   - 阅读主题：`entry/src/main/ets/core/FqReaderStore.ets`（`FqCustomReaderTheme` / `FqThemeDialogueConfig` / 限额常量）、`core/FqReaderThemeFile.ets`（`.fqtheme` 导入导出字段、clamp 范围）、主题编辑/预览相关 UI；
   - AI 规则：`core/FqVoiceAiRules.ets`（字段、长度/数量上限、kind、导入解析）；
   - TTS 引擎：`core/FqHttpTts.ets`、`core/FqTtsEngineStore.ets`（字段、占位符、上限、安全规则）；
   - 分角色朗读方案：`core/FqVoiceCast.ets`、`utils/FqVoiceCastConfig.ets`（字段、上限、分享载荷格式）；
   - 正文替换规则：`core/FqReplaceRules.ets`（字段、上限、合并/导入语义）；
   - Legado 书源：`core/FqLegadoSources.ets`、`docs/legado-适配规则.md`（字段、导入行为）；
   - 阅读字体：`FqReaderStore` / 字体导入 UI（上限、扩展名、存储方式）；
   - 深链/分享协议：`utils/share/FqShareKit.ets`、`entry/src/main/ets/module.json5`（`fqhouse://open` 载荷场景，含 `import` 一键导入协议）。
2. `F:\HarmonyOS\Projects\crazypig\Gitea\FQHouseOH_TTS` 中的指南/示例/资源更新（`ai_rule/`、`legado/`、`replace/`、`tts/`）。

## 必须同步更新的网站位置

按变更的资源类型，逐一检查并更新以下对应文件（全部适用项都要改，避免网页校验与 App 不一致）：

| 网站文件 | 用途 |
| --- | --- |
| `schemas/<type>.data.schema.json` | JSON Schema：字段、类型、枚举、范围、数量/长度上限 |
| `scripts/lib/resources.mjs` | 服务端/CI 资源校验（`validate*Payload`、硬性限制、安全检测） |
| `docs/.vitepress/theme/submitCore.js` | 网页投稿客户端校验（与 App、Schema 规则保持一致） |
| `docs/standards/<type>.md` | 字段说明表、限制、AI 生成提示词模板、示例、自检清单、导入说明 |
| `docs/.vitepress/theme/deepseekPrompts.js` | DeepSeek 生成页各类型提示词模板（字段/取值/示例须与标准一致） |
| `docs/.vitepress/theme/ResourceCatalog.vue` | 资源卡片预览/摘要渲染（如主题预览需要反映新参数、新摘要行） |
| `docs/.vitepress/theme/ResourceSubmit.vue` / `DeepSeekGenerator.vue` | 投稿/生成表单的字段、图片转换、提示与提交载荷变化 |
| `docs/guide/import-to-app.md`、`docs/guide/package-format.md` | 导入方式、一键导入深链协议、资源包规范变化 |
| `docs/standards/legado-adaptation.md`、`docs/standards/ai-recognize-guide.md`、`docs/standards/ai-assign-guide.md` | 参考文档原文，从 `FQHouseOH_TTS` 对应 md 同步（注意 VitePress 行内 `{{...}}` 需用 `<span v-pre>` 包裹） |
| `resources/<type>/<id>/` | 示例/导入资源（如 `FQHouseOH_TTS` 更新示例 JSON，或需用新字段更新示例） |
| `CONTRIBUTING.md` / `README.md` | 如投稿/导入方式或规则发生用户可感知变化时同步 |

## 同步执行流程（每次必做）

1. 对比 FQHouseOH 项目相关文件（`git log` / `git diff` / 读取最新源码），列出新增/修改/删除的字段、范围、默认值、语义与限制；
2. 按上表逐项更新网站文件，保持 **App 行为 = Schema = CLI 校验 = 网页校验 = 文档 = AI 提示词** 六处一致；
3. 如字段属于可选扩展：Schema 中设为可选，旧资源仍应通过校验；文档中写明默认值与「跟随全局/关闭」语义；
4. 同步检查主题预览（`ResourceCatalog.vue`）是否需要展示新参数效果/摘要；检查 DeepSeek 提示词是否加入新字段与取值范围；
5. 运行并确保通过：
   ```bash
   npm run validate
   npm run build
   ```
6. 提交并推送（若 github.com 不可达，使用 GitHub API 基于远端 main 提交），等待 Actions「Validate resources」与「Deploy VitePress site to Pages」成功，并抽查线上对应页面/资源文件已更新。

## 其他约定

- 网站中文品牌不写「番茄之家」，使用「鸿蒙版 / FQHouseOH 鸿蒙版资源仓库」。
- 资源 `id` 为唯一标识：不同资源用不同 id；覆盖更新用相同 id 并递增 `meta.version`。
- 严禁在资源或文档中写入任何 API Key / Token / Cookie / 账号密码；TTS/方案只声明 `token.header`，`tokenValue` 留空或省略。
- 社区使用 GitHub Discussions + giscus（站内评论在 `/community` 页底部）。
- 主题 AI 生成：提示词允许可选背景图 base64（`lightBgData`/`darkBgData`），同时保持投稿页图片转 base64 自动合并到第 1 个主题的兜底流程。
