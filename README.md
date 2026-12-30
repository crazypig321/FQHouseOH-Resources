# FQHouseOH-Resources

**FQHouseOH 鸿蒙版资源仓库**，基于 [VitePress](https://vitepress.dev/) 构建并部署到 GitHub Pages。

## 收录资源

| 类型 | type 标识 | 载荷文件 | 对应 FQHouseOH 入口 |
| --- | --- | --- | --- |
| Legado 书源 | `book-source` | `data.json` | 书源页 → 右上角 `+` → 粘贴 / 导入 JSON / 网络导入 |
| 阅读主题 | `theme` | `data.fqtheme` | 阅读主题页 → 右上角 `+` → 导入主题文件 |
| 阅读字体 | `font` | 字体文件 `.ttf/.otf/.ttc` | 阅读页 → 字体 → 添加字体 |
| AI 规则（识别 / 音色分配） | `ai-rule` | `data.json` | 分角色朗读 → AI 规则仓库 → `+` |
| TTS 引擎配置 | `tts-engine` | `data.json` | 朗读引擎页 → 添加/导入引擎 / 网络导入 |
| 分角色朗读方案 | `voice-cast` | `data.json` | 分角色朗读方案页 → 导入方案文件 |
| 正文替换规则 | `replace-rule` | `data.json` | 正文规则页 → `+` → 文件 / 网络导入 |

## 资源包结构

每个资源是 `resources/<type>/<id>/` 下的一个目录：

```text
resources/<type>/<id>/
├── meta.json          # 统一元数据（名称、版本、作者、标签、许可…）
└── <载荷文件>          # 可由 FQHouseOH 直接导入的原生格式（见上表）
```

`font` 类型额外在 `meta.json` 的 `font` 字段声明字体文件名、格式、字体族与预览文案，
载荷即同目录下的字体二进制文件。

## 本地开发

```bash
npm install          # 安装依赖
npm run sync         # 校验全部资源并生成 docs/public/resources 与目录索引
npm run dev          # 启动文档站开发服务器
npm run build        # 校验 + 构建文档站（输出 docs/.vitepress/dist）
npm run validate     # 只做资源校验（CI 与 PR 使用）
npm run new -- --type ai-rule --id my-rule --name "我的规则"   # 新建资源目录脚手架
```

## AI 生成

文档站「DeepSeek 生成」页面提供各类型内置提示词，可一键复制并打开 DeepSeek 网页版（因对方禁止 iframe 嵌入，采用新标签页打开），生成结果可回「网页投稿」页校验并提交 Issue / PR。

## 投稿方式

本站只做静态托管，没有自建后端。投稿走 GitHub：

- **网页投稿（推荐）**：打开站点 `/submit` 页面，填写资源信息与载荷；可选择 **Issue 投稿（无需 Token）** 自动生成 Issue 内容并打开 GitHub 提交，或填写 GitHub Token 自动创建 PR。
- **GitHub CLI 投稿（无需填 Token）**：安装并登录 `gh`（`gh auth login`）后，在本地运行 `npm run submit`（自动收集 `resources/` 下有改动的资源）或 `npm run submit -- <type>/<id>`，复用 CLI 登录态创建 PR，不改动本地分支。
- **PR 投稿**：按规范新增 `resources/<type>/<id>/` 目录并在 PR 中说明，CI 自动校验。
- **Issue 投稿**：通过「资源投稿」Issue 表单或网页投稿的 Issue 模式提交；维护者给 Issue 加 `approved` 标签或评论 `/publish` 后，GitHub Actions 会自动校验并发布到 `resources/`（零服务器、无需 Token）。

详细流程见文档站「投稿指南」，各类资源的格式与 **AI 生成标准**见「资源标准」栏目。

## 部署

- 推送到 `master` / `main` 分支后，`.github/workflows/deploy.yml` 自动构建并部署到 GitHub Pages。
- 仓库设置：**Settings → Pages → Source 选择 GitHub Actions**。
- 站点默认 `base` 为 `/FQHouseOH-Resources/`；若部署到自定义域名或将仓库改名为
  `<user>.github.io`，构建时设置环境变量 `BASE_PATH=/` 即可。

## 许可

站点代码采用 MIT License；各资源遵循其 `meta.json` 中声明的许可。
