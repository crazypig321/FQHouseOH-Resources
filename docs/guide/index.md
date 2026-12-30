# 快速开始

FQHouseOH 资源站是 **FQHouseOH 鸿蒙版资源仓库**。所有资源都保存在仓库的 `resources/` 目录下，经过自动校验后随文档站一起发布到 GitHub Pages。

## 我想找资源

1. 进入[资源库](/resources/)，可按类型筛选、按名称/标签/作者搜索。
2. 点击「预览 JSON」可查看载荷内容；点击「下载资源文件」保存到本地。
3. 支持网络导入的类型（书源、AI 规则、TTS 引擎、正文替换规则）可点击「复制网络导入地址」，直接粘贴到 FQHouseOH 的网络导入框。
4. 各类型在应用中的导入位置见[导入到 FQHouseOH](/guide/import-to-app)。

## 我想投稿资源

本站只做静态托管，没有自建后端。投稿通过 GitHub 完成：

- **网页投稿（最方便，推荐）**：打开[网页投稿](/submit)填表，可选择 **Issue 投稿（无需 Token）** 自动生成 Issue 内容并打开 GitHub 提交，或选择自动创建 PR。
- **GitHub CLI 投稿（无需填 Token）**：本地已安装并登录 `gh`（`gh auth login`）时，运行 `npm run submit` 即可复用 CLI 登录态创建 PR，详见[投稿流程](/guide/submitting)。
- **PR 投稿**：在仓库 `resources/<type>/<id>/` 下新增资源目录，提交 Pull Request，CI 会自动校验。
- **Issue 投稿**：通过仓库的「资源投稿」Issue 表单提交，由维护者审核后合并。

详见[投稿流程（PR / Issue）](/guide/submitting)。

## 我想用 AI 生成资源

- 直接打开 [DeepSeek 生成资源](/generate)：选择资源类型，一键复制提示词并打开 DeepSeek 网页版生成，再回[网页投稿](/submit)校验提交。
- 每类资源都有一份 **AI 生成标准**，包含资源数据结构与硬性限制、可直接复制给大模型的提示词模板、生成示例、自检清单与导入步骤；从[资源标准总则](/standards/)开始即可。

## 本地预览文档站

```bash
npm install
npm run sync      # 校验资源并生成目录索引
npm run dev       # 启动开发服务器
npm run build     # 构建静态站点
```

更多见[资源包规范](/guide/package-format)。
