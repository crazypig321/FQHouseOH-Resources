# 投稿流程（PR / Issue）

本站为 GitHub Pages 静态站点，没有自建后端，但有内置的网页投稿工具：在浏览器内用你的 GitHub Token 直接调用 GitHub API 创建分支并提交 PR。

## 方式零：网页投稿

打开[网页投稿](/submit)，填写资源类型、`meta.json` 字段与载荷 JSON（可点「填入示例模板」，也可选本地载荷文件或字体文件），表单支持两种提交方式：

### A. Issue 投稿（无需 Token，最省事）

1. 在页面顶部选择「方式二：Issue 投稿（无需 Token）」；
2. 填写表单后点击「打开 GitHub Issue（自动填好）」，浏览器会打开已预填标题与正文的新建 Issue 页面；
3. 在已登录 GitHub 的页面中检查内容并点击 **Submit new issue**；字体文件可直接拖拽到 Issue 编辑框上传，或粘贴下载链接；
4. 内容过长无法全部预填时，点击「复制 Issue 内容」粘贴到 Issue 正文即可；
5. 维护者审核后会代为添加 `resources/<type>/<id>/` 目录并合并。

### B. 自动创建 PR（需 GitHub Token）

1. 选择「方式一：自动创建 PR（需 GitHub Token）」，填写 GitHub Token 并点击「验证 Token」；
   - 推荐 **Fine-grained personal access token**：仅授权 `crazypig321/FQHouseOH-Resources` 仓库，权限开启 `Contents: Read and write` 与 `Pull requests: Read and write`；
   - 或 classic token，勾选 `public_repo` 即可。
2. 点击「仅本地校验」确认格式无误，再点击「创建 Pull Request」；
3. 成功后页面会给出 PR 链接；GitHub Actions 会自动校验，审核合并后资源上线。

> Token 只保存在当前浏览器会话（sessionStorage），仅用于直接请求 `api.github.com`，不会写到任何其他服务器，也不会进入仓库；不用时可在 GitHub 撤销。

## 方式零·命令行：GitHub CLI 投稿（不想在网页填 Token 时）

如果你已安装 [GitHub CLI](https://cli.github.com/)（`gh`）并用 `gh auth login` 登录，可以不填任何 Token，直接在本地终端提交：

```bash
# 首次准备（只需一次）
winget install --id GitHub.cli -e
gh auth login

# 新建/修改资源后（例如 resources/ai-rule/my-rule）
npm install
npm run new -- --type ai-rule --id my-rule --name "我的规则" --author "crazypig321"
npm run validate
npm run submit                    # 自动收集 resources/ 下有改动的资源并创建 PR
# 或显式指定：
npm run submit -- ai-rule/my-rule
# 或：npm run submit -- --type ai-rule --id my-rule
```

脚本会复用 `gh` 的登录态直接调用 GitHub API（与网页投稿相同的流程：校验 → 建分支 → 提交文件 → 创建 PR），
**无需在网页或命令行里再粘贴 Token**，也不会改动你本地的 Git 分支/提交历史。
提交成功后会输出 PR 链接，GitHub Actions 自动校验，审核合并后资源上线。

> 可选参数：`--repo owner/repo` 指定上游或 Fork 仓库；目标仓库默认取 `git remote origin` 对应的 GitHub 仓库。

## 方式一：Pull Request 投稿（推荐）

1. Fork 本仓库并克隆到本地（或在 GitHub 网页端操作）。
2. 新建资源目录，推荐用脚手架命令：

   ```bash
   npm install
   npm run new -- --type ai-rule --id my-rule --name "我的规则" --author "你的名字"
   ```

   等价于手动创建：

   ```text
   resources/<type>/<id>/
   ├── meta.json
   └── data.json（或 data.fqtheme / 字体文件）
   ```

3. 按对应的[资源标准](/standards/)填写 `meta.json` 与载荷文件。
4. 本地校验：

   ```bash
   npm run validate     # 只校验资源
   npm run build        # 校验 + 构建文档站（可选，确认站点可构建）
   ```

5. 提交 PR，填写 PR 模板中的资源说明。GitHub Actions 会自动执行校验：
   - 校验通过 → 维护者审核后合并 → 自动部署到 GitHub Pages；
   - 校验失败 → 按 CI 日志修改后再次推送即可。

## 方式二：Issue 投稿

不想提 PR 时，可在仓库的 **Issues → New issue → 资源投稿** 中按表单填写：

- 资源类型、名称、作者、许可；
- `meta.json` 内容；
- 载荷 JSON（或字体文件下载链接/网盘链接）；
- 使用说明与自检项。

维护者审核后会代为添加目录并合并（Issue 表单提交同样需满足校验规则）。

## 方式二·自动发布：Issue + 维护者标签（推荐，零服务器）

用户仍通过[网页投稿](/submit)的「方式二：Issue 投稿（无需 Token）」提交；如果 Issue 正文包含完整的 `### meta.json` 与 `### 载荷内容` 两段 JSON（网页投稿生成的正文即符合此格式），维护者可让 GitHub Actions 自动完成发布：

- 给 Issue 加上 `approved`（或 `resource-approved`）标签；或
- 在 Issue 评论中回复 `/publish`（仅仓库 Owner / Member / Collaborator 生效）。

`.github/workflows/issue-publish.yml` 会自动：

1. 解析 Issue 正文中的 `meta.json` 与载荷 JSON；
2. 按资源规范严格校验（`scripts/publish-issue.mjs`，与本地 `npm run validate` 同一套规则）；
3. 校验通过后写入 `resources/<type>/<id>/`、提交到 `main`、派发 Pages 部署，随后评论结果、打 `resource-published` 标签并关闭 Issue；
4. 失败则评论具体错误并打 `needs-fix` 标签，不产生任何提交。

限制：
- **字体资源**：GitHub Issue 附件不支持 `.ttf/.otf/.ttc`，需在 Issue 的「### 字体文件」段落提供字体文件的**可直接下载直链**（如 GitHub/Gitee 公开仓库 Raw、jsDelivr 等；网盘页面链接不支持），Actions 会自动下载、校验并发布；更推荐字体直接用 PR（GitHub 网页上传文件 / Fork+PR）或本地 `npm run submit` 提交二进制文件；
- **因超过 65536 字符被精简正文的大载荷**无法自动发布，仍需 PR / `npm run submit`（GitHub CLI）或维护者手动合并；
- 只有维护者打标签 / 评论 `/publish` 才会触发，外部用户不能直接触发发布；
- 自动发布直接提交 `main`（不经 PR），所以仅对已审核通过且校验通过的 Issue 使用；如需更稳妥可改为 PR 模式。

## 投稿要求

| 项目 | 要求 |
| --- | --- |
| 载荷格式 | 必须是 FQHouseOH 原生导入格式（见[资源包规范](/guide/package-format)），不得多包一层外壳 |
| 元数据 | `meta.json` 必填字段完整，`id` 与目录名一致，`updatedAt` 为提交日期 |
| 密钥安全 | 严禁提交任何 API Key、Token、Cookie、账号密码；TTS 引擎只声明 `token.header`，密钥由用户在应用内填写 |
| 版权与许可 | 字体必须可再分发并填写真实许可；资源不得包含盗版正文、侵权素材；书源仅收录可公开访问的站点 |
| 质量 | 一个资源目录聚焦一个主题；说明写清用途与限制；同名资源先搜索避免重复；更新时递增 `version` |
| 体积 | 字体文件 ≤ 30MB；主题单张背景图 ≤ 16MB；书源/规则等超大数据请拆分或精简 |

## 更新与下架

- **更新资源**：保持 `type`/`id` 不变，修改载荷并递增 `meta.version`、更新 `meta.updatedAt`。
- **删除资源**：提交 PR 删除整个资源目录并说明原因。
- **纠错**：发现格式错误、失效书源或安全隐患，欢迎提 PR 修复或在 Issue 中反馈。

## 维护者：首次发布清单

1. 在 GitHub 新建仓库（建议名 `FQHouseOH-Resources`）并推送本仓库代码。
2. 仓库 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**。
3. 推送到 `main`（或 `master`）分支后，`.github/workflows/deploy.yml` 会自动构建并部署。
4. 默认站点地址为 `https://<用户名>.github.io/FQHouseOH-Resources/`；若使用自定义域名或仓库名为 `<用户名>.github.io`，在仓库 **Settings → Variables** 添加 `BASE_PATH=/`（或修改工作流中的 `BASE_PATH`）。
5. 仓库变量 `GITHUB_REPOSITORY` 由 Actions 自动提供，用于生成文档站的「在 GitHub 上编辑此页」链接。
