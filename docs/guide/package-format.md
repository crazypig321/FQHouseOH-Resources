# 资源包规范

每个资源是 `resources/<type>/<id>/` 下的一个目录，包含一份统一的 `meta.json` 和一份可直接导入 FQHouseOH 的载荷文件。

```text
resources/<type>/<id>/
├── meta.json      # 必填：统一元数据
├── data.json      # 载荷（book-source / ai-rule / tts-engine / voice-cast / replace-rule）
├── data.fqtheme   # 载荷（theme）
├── <字体文件>      # 载荷（font，如 SourceHanSans-Regular.ttf）
└── README.md      # 可选：补充说明
```

## meta.json 字段

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `schema` | string | 是 | 固定为 `"fqhouse-resource@1"` |
| `type` | string | 是 | 资源类型，见下表，必须与所在目录类型一致 |
| `id` | string | 是 | 资源唯一标识，小写字母/数字/连字符，2~48 位，必须与目录名一致 |
| `name` | string | 是 | 资源展示名称，1~40 字 |
| `version` | string | 是 | 语义化版本，如 `1.0.0` |
| `description` | string | 是 | 资源说明，1~200 字 |
| `author` | string | 是 | 作者/维护者，1~40 字 |
| `tags` | string[] | 是 | 标签，最多 8 个，每个最多 16 字，不可重复 |
| `license` | string | 是 | 许可标识，如 `MIT`、`Apache-2.0`、`OFL-1.1`、`CC0-1.0` 等 |
| `updatedAt` | string | 是 | 更新日期 `YYYY-MM-DD` |
| `aiGenerated` | boolean | 否 | 是否由 AI 生成（建议 AI 生成时填 `true`） |
| `minAppVersion` | string | 否 | 最低应用版本要求 |
| `homepage` | string | 否 | 资源主页 URL |
| `notes` | string | 否 | 补充说明（最多 1000 字），展示在资源卡片中 |
| `font` | object | 仅 font | 字体元信息，见[字体标准](/standards/font) |

## 七类资源与载荷文件

| type | 载荷文件 | 载荷格式 | 详细标准 |
| --- | --- | --- | --- |
| `book-source` | `data.json` | Legado 书源对象或数组 | [书源标准](/standards/book-source) |
| `theme` | `data.fqtheme` | `.fqtheme` 主题文件 | [主题标准](/standards/theme) |
| `font` | `meta.font.file` | ttf / otf / ttc 字体文件 | [字体标准](/standards/font) |
| `ai-rule` | `data.json` | 单条规则 / 规则数组 / `{rules:[]}` | [AI 规则标准](/standards/ai-rule) |
| `tts-engine` | `data.json` | 引擎对象或数组 | [TTS 引擎标准](/standards/tts-engine) |
| `voice-cast` | `data.json` | `{s:'voiceCast', v:[...], e:[...]}` | [分角色方案标准](/standards/voice-cast) |
| `replace-rule` | `data.json` | 规则对象数组 | [正文替换标准](/standards/replace-rule) |

## 命名与目录规则

- 资源目录只能出现 `meta.json`、载荷文件、可选的 `README.md`，**不允许夹带其他文件**。
- `id` 全局唯一（按 `type + id` 去重），同一资源更新时保持 `id` 不变并递增 `version`。
- 载荷文件必须是 UTF-8 编码的合法 JSON（字体除外）。
- 载荷采用 **FQHouseOH 原生导入格式**，不额外包裹外层对象，确保「下载即导入」与「网络导入」都可用。

## 校验规则

运行 `npm run validate` 或提交 PR 时，CI 会检查：

1. `meta.json` 与载荷文件符合 `schemas/` 下的 JSON Schema；
2. 各类型在 FQHouseOH 中的硬性限制（字段长度、条目数量、颜色格式、正则合法性等）；
3. 密钥泄露：TTS 引擎与分角色方案中禁止出现 `tokenValue` 实值或疑似写死的 Bearer / `sk-` / API Key；
4. 字体文件存在、扩展名与格式一致、文件头有效、体积不超过 30MB；
5. 主题背景图 base64 可解码且不超过 16MB；
6. 目录内无多余文件。

## AI 生成资源的建议流程

1. 打开对应类型的[资源标准](/standards/)，复制其中的提示词模板交给大模型。
2. 把大模型输出的载荷保存为对应载荷文件（`data.json` / `data.fqtheme` / 字体文件）。
3. 复制该标准中的 `meta.json` 模板并填写元数据（建议保留 `"aiGenerated": true`）。
4. 本地运行 `npm run validate` 自检，通过后提交 PR 或 Issue。
