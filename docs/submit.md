---
aside: false
---

# 网页投稿

无需安装 Git 或命令行：在下方表单填写资源信息与载荷，提交前会自动做格式校验。可选择两种投稿方式：

- **方式二：Issue 投稿（无需 Token）**：页面生成完整的 Issue 内容并打开 GitHub 新建 Issue 页面（已登录 GitHub 即可提交），由维护者审核后代为添加目录并合并。字体文件可在 Issue 编辑框中直接拖拽上传，或粘贴下载链接。
- **方式一：自动创建 PR（需 GitHub Token）**：填写 GitHub Token 并授权后，页面直接调用 GitHub API 在仓库创建分支并提交 Pull Request，CI 自动校验通过、审核合并后上线。

> 也可以在本地使用 **GitHub CLI 投稿**：安装并 `gh auth login` 后运行 `npm run submit`，不需要在网页填写 Token（见[投稿流程](/guide/submitting)）；或手动通过 [PR / Issue 投稿](/guide/submitting)。
>
> 投稿规则与格式要求见[资源包规范](/guide/package-format)与各类型[资源标准](/standards/)。

<ResourceSubmit />
