---
aside: false
---

# 网页投稿（自动创建 PR）

无需安装 Git 或命令行：在下方表单填写资源信息与载荷，授权 GitHub Token 后，页面会直接调用 GitHub API 在仓库创建分支并提交 **Pull Request**。CI 自动校验通过、维护者审核合并后，资源会出现在[资源库](/resources/)。

> 不想在网页填写 Token？可改用本地 **GitHub CLI 投稿**：安装并 `gh auth login` 后运行 `npm run submit`（见[投稿流程](/guide/submitting)）；也可继续使用 [PR / Issue 投稿](/guide/submitting)。
>
> 投稿规则与格式要求见[资源包规范](/guide/package-format)与各类型[资源标准](/standards/)。

<ResourceSubmit />
