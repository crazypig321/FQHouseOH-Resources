# TTS 引擎配置标准（AI 生成指南）

`tts-engine` 类型收录 FQHouseOH `httpTTS` 在线朗读引擎配置（兼容 Legado httpTTS 子集），可在朗读引擎页粘贴、导入文件或网络导入。

> 重要：本仓库**严禁提交任何密钥、Token、Cookie**。需要密钥的引擎只通过 `token.header` 声明密钥注入的请求头名，由用户在应用内长按引擎「填写密钥」自行填写。

## 1. 载荷格式（`data.json`）

支持单个引擎对象或引擎数组（1~50 个）。

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `name` | string | 推荐 | 引擎名称（≤80 字）；缺省回退为 URL 主机名 |
| `url` | string | 是 | 请求模板，必须以 `http://`、`https://` 或内置 `fqbackend://` 开头（≤2000 字） |
| `method` | string | 否 | 大写 `"GET"` 或 `"POST"`，缺省 `GET` |
| `contentType` | string | 否 | POST 的 Content-Type，如 `application/json`、`application/x-www-form-urlencoded`、`application/ssml+xml` |
| `body` | string | 否 | POST 请求体模板（含占位符） |
| `headers` | object | 否 | 附加请求头键值对（字符串→字符串） |
| `format` | string | 否 | 响应音频格式：`"auto"`（字节嗅探，默认） / `"mp3"` / `"wav"` |
| `maxChars` | number | 否 | 单次合成字符上限（50~1000，默认 280） |
| `enabled` | boolean | 否 | 导入后是否启用，默认 `true` |
| `token` | object | 否 | 密钥声明：`{ "header": "请求头名", "label": "应用内填写密钥时的提示" }`；`header` 必填（≤256），`label` ≤256 |
| `styles` | array | 否 | 语气列表，最多 20 项：`{ "value": "接口取值", "label": "展示名" }`，两者均 ≤64 字 |
| `styleValue` | string | 否 | 当前选中语气，必须在 `styles` 中存在；缺省回退第一个 |
| `_readme` | string | 否 | 使用说明（≤2000 字，应用忽略该字段） |

### 占位符

| 占位符 | 替换内容 |
| --- | --- |
| <span v-pre>`{{speakText}}`</span> | 朗读文本（URL 内自动 percent-encode，body 内原文） |
| <span v-pre>`{{speakTextJson}}`</span> | 朗读文本（JSON 字符串转义，用于 JSON 请求体） |
| <span v-pre>`{{speakTextUriTwice}}`</span> | 朗读文本（双重 URL 编码，百度等表单接口 `tex` 用） |
| <span v-pre>`{{speedRate}}`</span> | 语速倍率浮点（如 `1.25`） |
| <span v-pre>`{{speedPercent}}`</span> | 语速百分比整数（如 `125`） |
| <span v-pre>`{{speedScaled:min:max:base}}`</span> | 语速档位映射：`min(max(round(base×语速), min), max)`，如 <span v-pre>`{{speedScaled:0:15:5}}`</span> |
| <span v-pre>`{{style}}`</span> | 引擎声明的当前语气值（未声明 `styles` 时为空串） |

合成链路：按配置发 HTTP 请求 → 字节嗅探（RIFF→wav / ID3|帧同步→mp3，可用 `format` 显式指定）→ 解析解码为 PCM 播放。瞬态失败自动重试，非瞬态失败立即报错。

### 硬性限制

- 单个资源最多 50 个引擎；`url` 必须 `http(s)://` 或 `fqbackend://`；
- `method` 必须大写 `GET`/`POST`；`format` 只能是 `auto`/`mp3`/`wav`；`maxChars` 50~1000；
- `token.header` / `tokenLabel` ≤256；`styles` ≤20 且 `value` 不能重复；`styleValue` 必须在 `styles` 中；
- **禁止** `tokenValue` 字段；`url` / `headers` / `body` 中不得出现 `Bearer xxx`、`sk-xxx`、`api_key=xxx` 等真实凭证；校验器会拒绝疑似写死密钥的配置；
- 引擎 id 由应用按 `method + url + body` 哈希自动生成，无需也不应手写 `id`。

## 2. 给大模型生成 TTS 引擎的提示词模板

```text
你是一名 HarmonyOS 小说朗读应用 FQHouseOH 的 TTS 引擎配置工程师。请根据我提供的语音合成接口资料，生成 FQHouseOH httpTTS 引擎配置 JSON（只输出载荷 JSON，单对象或数组，不要 meta 外壳，不要解释，不要 Markdown 代码块）。

输出格式（严格遵守）：
{
  "name": "引擎展示名（含音色/语气，≤80字）",
  "url": "http(s) 请求地址模板，含占位符",
  "method": "GET 或 POST",
  "contentType": "POST 时填写，否则省略",
  "body": "POST 请求体模板，GET 时省略",
  "headers": { "可选请求头": "值" },
  "format": "auto | mp3 | wav",
  "maxChars": 280,
  "enabled": true,
  "token": { "header": "密钥注入的请求头名", "label": "在应用内填写密钥时的提示" },
  "styles": [ { "value": "接口取值", "label": "展示名" } ],
  "styleValue": "列表中的第一个 value（可省略）",
  "_readme": "使用说明（≤2000字，可省略）"
}

生成要求：
1. 只能使用以下占位符：{{speakText}}、{{speakTextJson}}、{{speakTextUriTwice}}、{{speedRate}}、{{speedPercent}}、{{speedScaled:min:max:base}}、{{style}}；必须确保朗读文本被正确传递且按需编码；
2. 需要密钥的引擎只写 token.header 与 token.label，绝对不要输出 tokenValue、任何 api key、Bearer 字符串或示例密钥；
3. method 必须大写 GET 或 POST；format 只能是 auto / mp3 / wav；maxChars 必须是 50~1000 的整数；
4. styles 的 value 必须来自接口真实支持的语气取值，不要编造；没有语气能力则省略 styles 与 styleValue；
5. 不确定字段直接省略，不要编造接口地址、请求头或音色；不要输出注释；
6. 只输出合法 JSON。

我的接口资料如下：
- 服务商与音色名称：<填写>
- 接口文档/请求示例（URL、方法、Content-Type、请求头、请求体/查询参数、返回音频格式）：<填写>
- 是否需要密钥、密钥放哪个请求头、填写提示：<填写>
- 语速参数规则与可选语气：<填写>
```

一次生成多个音色时，把 `name` 改为数组，在提示词中注明「每个音色一个对象，共享 `url`/`token`/`headers` 结构，数组不超过 20 项」。

## 3. 示例

内置后端 Edge 引擎（无需密钥，`fqbackend://` 走应用内置 Rust 核心）：

```json
{
  "_readme": "内置后端 Edge 引擎配置模板：fqbackend:// 地址经应用内置 Rust 核心请求 /api/v1/tts/edge，无需密钥。占位符 {{speakText}} 为朗读文本，{{speedRate}} 为语速倍率。",
  "name": "Edge 晓晓",
  "url": "fqbackend:///api/v1/tts/edge?voice=zh-CN-XiaoxiaoNeural&rate={{speedRate}}&text={{speakText}}",
  "method": "GET",
  "format": "mp3",
  "maxChars": 500,
  "enabled": true
}
```

需要密钥的接口形态（示例，仅示意结构，不含真实地址与密钥）：

```json
{
  "name": "示例语音合成",
  "url": "https://api.example.com/v1/tts",
  "method": "POST",
  "contentType": "application/json",
  "headers": { "Content-Type": "application/json" },
  "body": "{\"text\":\"{{speakTextJson}}\",\"voice\":\"demo-voice\",\"speed\":{{speedRate}}}",
  "token": { "header": "Authorization", "label": "粘贴服务商控制台的 API Key" },
  "format": "mp3",
  "maxChars": 300
}
```

> 上例 `token.header` 为 `Authorization` 时，应用注入的是密钥原值，若接口需要 `Bearer <key>` 形式，请在填写密钥时带上 `Bearer ` 前缀或按服务商说明填写；不要把带真实密钥的示例写进仓库。

仓库内置示例：`resources/tts-engine/builtin-edge-xiaoxiao/`。

## 4. 自检清单

- [ ] `data.json` 合法 JSON，单个对象或数组（≤50 个引擎）；
- [ ] `url` 为 `http(s)://` 或 `fqbackend://`，占位符写法正确，朗读文本使用了正确编码（URL 用 <span v-pre>`{{speakText}}`</span>，JSON 用 <span v-pre>`{{speakTextJson}}`</span>，百度表单用 <span v-pre>`{{speakTextUriTwice}}`</span>）；
- [ ] `method` 大写 `GET`/`POST`；`format` 为 `auto`/`mp3`/`wav`；`maxChars` 50~1000；
- [ ] `styles` 取值来自接口真实支持的语气，`value` 不重复；`styleValue` 在列表中；
- [ ] **没有** `tokenValue`、API Key、Bearer、`sk-` 等任何凭证；
- [ ] 已在实际接口上测试返回 mp3/wav 可播放；
- [ ] 导入 FQHouseOH 后在朗读引擎页试听成功，需要密钥的引擎已手动填写密钥。

## 5. 导入到 FQHouseOH

1. 复制资源卡片的网络导入地址，或下载 `data.json`；
2. 朗读引擎页 → 添加/导入引擎：
   - 粘贴 JSON；导入本地文件；网络导入；
   - 内置示例也可用「恢复内置 Edge 引擎」；
3. 若引擎声明了 `token`，导入后长按引擎 →「填写密钥」，粘贴自己的密钥；长按「语气」可切换 `styles` 中声明的语气。
