# 投稿与贡献指南

感谢为 **FQHouseOH** 资源仓库投稿！完整说明见文档站「投稿指南」：

- 资源包规范（`meta.json` 与载荷文件）：`docs/guide/package-format.md`
- 投稿流程（PR / Issue）：`docs/guide/submitting.md`
- 七类资源标准与 AI 生成提示词：`docs/standards/`

## 快速步骤（PR 投稿）

```bash
npm install
npm run new -- --type <资源类型> --id <资源id> --name "资源名称" --author "你的名字"
# 按 docs/standards/<类型>.md 填写 meta.json 与载荷文件
npm run validate
git add resources/<type>/<id>
git commit -m "feat(<type>): add <id>"
```

提交 Pull Request 后，GitHub Actions 会自动校验资源格式与文档站构建。

## 要求摘要

1. 载荷必须是 FQHouseOH 原生导入格式（`data.json` / `data.fqtheme` / 字体文件），不要外层包装；
2. **严禁**提交任何 API Key、Token、Cookie、账号密码；
3. 字体、背景图、书源等素材须有权发布，许可在 `meta.json` 如实填写；
4. 一个资源目录聚焦一个主题，更新时保持 `id` 不变并递增 `version`；
5. 不支持站点内直接上传，投稿仅通过 GitHub PR 或 Issue 完成。
