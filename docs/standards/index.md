# 资源标准总则与 AI 生成规范

本栏目规定七类资源的数据格式、硬性限制，以及**直接交给大模型生成可用资源**的提示词模板。所有标准与 FQHouseOH 当前导入逻辑对齐，校验脚本 `scripts/lib/resources.mjs` 按同样规则执行。

> 想直接用大模型生成？打开 [DeepSeek 生成资源](/generate)，选择类型后复制内置提示词到 DeepSeek 网页版即可生成，再回站校验并投稿。
>
> 注：DeepSeek 网页版禁止被 iframe 嵌套（`frame-ancestors 'none'`），所以采用复制提示词 + 新标签页打开的方式。

## 各类型标准

| 资源类型 | 标准文档 | 载荷文件 | 关键限制 |
| --- | --- | --- | --- |
| Legado 书源 | [书源标准](/standards/book-source) | `data.json` | 单个或数组，`bookSourceUrl` 必须 `http(s)`，单资源最多 200 条 |
| 阅读主题 | [主题标准](/standards/theme) | `data.fqtheme` | `magic` 固定、最多 20 个主题、背景图 ≤ 16MB |
| 阅读字体 | [字体标准](/standards/font) | 字体文件 | ttf/otf/ttc、≤ 30MB、必须有可再分发许可 |
| AI 规则 | [AI 规则标准](/standards/ai-rule) | `data.json` | 识别/分配两类，`prompt` ≤ 4000 字，角色 ≤ 40，别名 ≤ 12 |
| TTS 引擎配置 | [TTS 引擎标准](/standards/tts-engine) | `data.json` | 单个或数组，严禁写密钥，`maxChars` 50~1000 |
| 分角色朗读方案 | [分角色方案标准](/standards/voice-cast) | `data.json` | `s:"voiceCast"`，方案 ≤ 20，角色 ≤ 12，音色池 ≤ 16 |
| 正文替换规则 | [正文替换标准](/standards/replace-rule) | `data.json` | 必须为数组，最多 200 条，正则必须可编译 |

## AI 生成通用流程

1. **复制该类型的提示词模板**（各标准文档内），替换末尾的「我的信息如下」部分后发给大模型。
2. **向大模型索要载荷文件**：只输出载荷 JSON 本身（`data.json` / `data.fqtheme` 内容），不要外层包装、不要解释、不要 Markdown 代码块。
3. **保存载荷**到 `resources/<type>/<id>/` 对应文件名。
4. **编写 `meta.json`**（可用下方模板）。
5. **本地校验**：`npm run validate`，修复报错后再按[投稿指南](/guide/submitting)提交 PR / Issue。

## 通用元数据模板（meta.json）

```json
{
  "schema": "fqhouse-resource@1",
  "type": "ai-rule",
  "id": "your-resource-id",
  "name": "资源名称（≤40字）",
  "version": "1.0.0",
  "description": "资源用途与特点（≤200字）",
  "author": "你的名字",
  "tags": ["标签1", "标签2"],
  "license": "MIT",
  "updatedAt": "2026-12-30",
  "aiGenerated": true
}
```

字段说明见[资源包规范](/guide/package-format)。

## 让大模型一次性生成「meta + 载荷」的通用提示词

如果希望 AI 连 `meta.json` 一起生成，可把下面对应类型的提示词模板替换为「资源包版」：

```text
你是一名 HarmonyOS 小说朗读应用 FQHouseOH 的资源工程师。请根据我提供的信息生成一个可直接投稿的资源包。
只输出两个代码块，第一段以 "meta.json" 开头，第二段以载荷文件名开头，不要输出其他解释。

meta.json 格式（严格遵守）：
{
  "schema": "fqhouse-resource@1",
  "type": "<资源类型，见下方类型标准>",
  "id": "<小写字母数字连字符，2~48位>",
  "name": "<资源名称，≤40字>",
  "version": "1.0.0",
  "description": "<≤200字说明>",
  "author": "<作者名>",
  "tags": ["<最多8个，每个≤16字>"],
  "license": "MIT",
  "updatedAt": "<YYYY-MM-DD>",
  "aiGenerated": true
}

载荷格式必须严格遵守该类型的 FQHouseOH 原生导入格式与硬性限制；
不要编造不存在的站点头像/接口/音色引擎/id；不要包含任何密钥、Token、Cookie；
无法确定的信息留空或省略，并在 meta.notes 中说明假设。
```

随后把对应类型标准中的「规则内容必须覆盖 / 输出要求」段落追加到这段提示词后面。

## 通用自检清单

- [ ] 载荷是合法 JSON（UTF-8，无注释、无尾逗号），`theme` 除外均为可直接网络导入/文件导入的原生格式；
- [ ] 没有外层包装对象（不要把载荷塞进 `data` 字段）；
- [ ] `meta.json` 的 `type`、`id` 与目录一致，`version` 为 `x.y.z`，`updatedAt` 为 `YYYY-MM-DD`；
- [ ] 所有字符串长度、数组条数未超过对应类型上限；
- [ ] **不含任何密钥、Token、Cookie、密码**；
- [ ] 不编造资源：书源站点真实可访问，TTS 音色/引擎 id 来自用户提供的列表，字体具备可再分发许可；
- [ ] `npm run validate` 通过；
- [ ] 按[导入说明](/guide/import-to-app)在 FQHouseOH 中实测可用。

## 合规与安全

- 严禁提交 API Key、Token、Cookie、账号密码或任何可逆向的私有凭证；TTS 引擎通过 `token.header` 声明密钥头，由用户在应用内填写。
- 书源仅收录可公开访问的站点规则，不得包含盗版正文或绕过付费限制的说明。
- 字体必须是有明确再分发许可的字体（如 OFL / Apache / MIT），并在 `meta.license` 写明。
- 主题背景图必须是自有或可再分发素材；建议使用纯色/渐变等程序可复现的配置，减小仓库体积。
- 单个资源应聚焦一个主题，命名清晰、描述如实、避免重复投稿。
