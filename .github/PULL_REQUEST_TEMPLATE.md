## 本次变更

<!-- 简述新增 / 更新 / 删除的资源 -->

- 资源类型（type）：
- 资源 id：
- 变更类型：新增 / 更新 / 删除 / 文档

## 自检清单

- [ ] `resources/<type>/<id>/` 结构正确：`meta.json` + 载荷文件（+ 可选 `README.md`），无多余文件
- [ ] `meta.json` 的 `type`、`id` 与目录一致；`version`、`updatedAt`、`tags`、`license` 已填写
- [ ] 载荷为 FQHouseOH 原生导入格式，符合对应资源标准与硬性限制
- [ ] 不含任何密钥、Token、Cookie、账号密码（TTS / 分角色方案仅声明 `token.header`，`tokenValue` 为空或省略）
- [ ] 字体/主题背景图等素材有权再分发，`license` 如实填写
- [ ] 本地已运行 `npm run validate` 且全部通过（PR 也会由 GitHub Actions 自动校验）
- [ ] 已在 FQHouseOH 中按导入说明实测可用（或已在下方注明未测试项）

## 备注 / 测试情况

<!-- 适用场景、已测试版本、已知限制等 -->
