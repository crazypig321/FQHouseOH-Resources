# 分角色朗读方案标准（AI 生成指南）

`voice-cast` 类型收录 FQHouseOH「分角色朗读方案」配置文件（应用内导出后缀为 `.fqvoice.json`），包含旁白引擎、角色音色绑定、未指定角色随机音色池，以及方案引用的 TTS 引擎记录。复制载荷为 `data.json` 即可在方案页导入。

## 1. 载荷格式（`data.json`）

```json
{
  "s": "voiceCast",
  "v": [ { "id": "...", "name": "...", "narratorEngineId": "...", "roles": [], "pool": [] } ],
  "e": [ { "id": "...", "name": "...", "url": "...", "tokenValue": "" } ]
}
```

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `s` | string | 是 | 固定为 `"voiceCast"`，导入时据此识别载荷类型 |
| `v` | array | 是 | 方案列表（1~20 个） |
| `e` | array | 否 | 方案引用的引擎记录（0~50 个）；导入时按 `id` 幂等补齐（已存在跳过） |

### 方案（`v[]`）

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | string | 是 | 方案唯一标识（1~256 字）；同 `id` 重复导入会覆盖更新 |
| `name` | string | 是 | 方案名称（1~32 字） |
| `narratorEngineId` | string | 否 | 旁白引擎 id；空 = 跟随全局朗读引擎 |
| `roles` | array | 否 | 角色绑定列表，最多 12 个 |
| `pool` | array | 否 | 未指定角色随机音色池，最多 16 条；空 = 关闭随机池 |

### 角色（`roles[]`）

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | string | 是 | 角色 id（方案内唯一，1~256 字） |
| `name` | string | 是 | 角色名（方案内唯一，1~32 字；AI 识别与角色匹配用） |
| `engineId` | string | 否 | 绑定的 TTS 引擎 id；空 = 跟随旁白引擎 |
| `gender` | string | 否 | `"male"` / `"female"` / 空串；用于「他/她」代词归属与自动分配 |
| `manual` | boolean | 否 | 是否手工绑定过音色（`true` 时自动分配不会覆盖），一般填 `false` |

### 音色池条目（`pool[]`）

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `engineId` | string | 是 | 引擎 id |
| `gender` | string | 否 | `"male"` / `"female"` / 空串（不限） |
| `reservedBy` | string | 否 | 已被某角色占用时填该角色的 `id`（占用后不参与随机池） |

### 引用引擎（`e[]`）

字段与 [TTS 引擎标准](/standards/tts-engine) 基本一致，但用于方案载荷时：

- 必须带 `id`（1~80 字，见下方「引擎 id」）；
- `tokenValue` 必须为 `""` 或省略（**严禁带出真实密钥**），`url` / `headers` / `body` 同样不得写死 `Bearer`、`sk-`、API Key 等凭证；
- 允许出现 `tokenHeader` / `tokenLabel` 扁平字段（应用导出格式），也可用 `token: {header, label}` 声明；接收方导入后需自行在应用内填写密钥；
- 应用导出时会附带 `contentType`、`body`、`headers`、`format`、`maxChars`、`enabled`、`tokenValue`、`styles`、`styleValue` 等字段，按需填写，未用到的可省略或留空。

### 引擎 id 规则

1. **内置后端 Edge 引擎**（应用内置，无需密钥）固定 id：
   - `builtin-edge-xiaoxiao`（晓晓）、`builtin-edge-xiaoyi`（晓伊）、`builtin-edge-yunjian`（云健）、`builtin-edge-yunxi`（云希）、`builtin-edge-yunxia`（云夏）、`builtin-edge-yunyang`（云扬）；
   - 多语言音色：`builtin-edge-avamultilingual`、`builtin-edge-emmamultilingual`、`builtin-edge-brianmultilingual`、`builtin-edge-andrewmultilingual`。
2. **自定义 httpTTS 引擎** id 由应用按 `method + "\n" + url + "\n" + body` 哈希生成，跨设备同配置 id 一致：

   ```js
   // 与应用 FqHttpTtsEngine.stableId 等价
   function stableId(url, method, body) {
     const source = `${method}\n${url}\n${body}`
     let hash = 5381
     for (let i = 0; i < source.length; i++) {
       hash = ((hash << 5) + hash + source.charCodeAt(i)) | 0
     }
     return `e${(hash >>> 0).toString(36)}`
   }
   ```

   最稳妥的方式是在 FQHouseOH 中从 `e[]` 复制引擎 id，或使用应用导出方案时的真实 id。

硬性限制：方案 ≤ 20；单方案角色 ≤ 12；音色池 ≤ 16；方案/角色名称 ≤ 32 字；`id` ≤ 256 字；引擎 `id` ≤ 80 字；引用引擎 ≤ 50 个。引用的引擎 id 不在 `e` 列表中时校验器会给出警告（仅当接收方本机已有该引擎时可用），建议将所需引擎全部放进 `e`。

## 2. 给大模型生成分角色方案的提示词模板

```text
你是一名 HarmonyOS 小说朗读应用 FQHouseOH 的分角色朗读方案配置工程师。请为我生成一份可直接导入的方案载荷，只输出 JSON，不要解释，不要 Markdown 代码块。

输出结构（严格遵守）：
{
  "s": "voiceCast",
  "v": [
    {
      "id": "<方案唯一 id，≤256字>",
      "name": "<方案名，≤32字>",
      "narratorEngineId": "<旁白引擎 id，来自我提供的引擎列表>",
      "roles": [
        { "id": "<角色 id>", "name": "<角色名，≤32字>", "engineId": "<引擎 id>", "gender": "male 或 female 或空串", "manual": false }
      ],
      "pool": [
        { "engineId": "<引擎 id>", "gender": "male 或 female 或空串", "reservedBy": "<被角色占用的角色 id 或空串>" }
      ]
    }
  ],
  "e": [
    { "id": "<引擎 id>", "name": "<引擎名>", "url": "<引擎 url 模板>", "method": "GET 或 POST", "format": "auto|mp3|wav", "maxChars": 280, "enabled": true, "tokenValue": "" }
  ]
}

生成要求：
1. 只能使用我提供的引擎名称/id/url，绝对不要编造不存在的引擎 id 或音色；
2. e 必须包含 v 中引用的全部引擎（旁白、角色、音色池），每个引擎必须有正确的 id；
3. tokenValue 必须为空字符串，不得包含任何密钥、Bearer、sk- 或 API Key；需要密钥的引擎保留 token 声明即可；
4. 角色 ≤ 12 个（名字与 id 均唯一），音色池 ≤ 16 条；同一角色只绑定一个引擎；
5. 已绑定给角色的音色在 pool 中标记 reservedBy 为对应角色 id；音色池用于未指定角色随机分配，性别标签尽量与音色匹配；
6. 方案 ≤ 20 个，默认只生成 1 个；只输出合法 JSON。

我的信息如下：
- 可用引擎（id / 名称 / 性别标签 / url 模板）：<填写，例如：builtin-edge-xiaoxiao / Edge 晓晓 / 不限 / fqbackend:///api/v1/tts/edge?voice=zh-CN-XiaoxiaoNeural&rate={{speedRate}}&text={{speakText}}>
- 角色列表（角色名 / 性别 / 期望音色）：<填写，例如：男主（男，云希）、女主（女，晓伊）、旁白（不限，晓晓）>
- 随机音色池偏好：<填写，可选>
```

## 3. 示例

仓库内置示例：`resources/voice-cast/classic-duo/`（通用男女双人方案，旁白晓晓 + 男主云希 + 女主晓伊 + 音色池，引用 4 个内置 Edge 引擎）。

## 4. 自检清单

- [ ] 载荷文件名 `data.json`，合法 JSON，`s` 为 `"voiceCast"`；
- [ ] `v` 非空且 ≤ 20；每个方案 `id`、`name` 非空且唯一；角色 ≤ 12（`id`、`name` 不重复）；池 ≤ 16；
- [ ] 所有 `engineId`（旁白/角色/池）都能在 `e` 中找到，或确实为 `builtin-edge-*` 内置引擎；
- [ ] `e` 中每个引擎 `id` 正确（内置 id 或按 stableId 算法生成），`url` 合法，`tokenValue` 为 `""`/省略，未写死密钥；
- [ ] 独占音色已在 pool 中设置 `reservedBy`；`gender` 仅 `male`/`female`/空串；
- [ ] `npm run validate` 通过；在 FQHouseOH 分角色朗读方案页导入后，角色与旁白试听正常。

## 5. 导入到 FQHouseOH

1. 下载资源卡片的 `data.json`（内容即 `.fqvoice.json` 格式）；
2. 分角色朗读方案页 → 导入方案文件 → 选择该文件；
3. 导入时：引擎按 `id` 幂等补齐（已存在跳过），方案按 `id` 覆盖/追加；声明了 `token` 的引擎请在朗读引擎页长按「填写密钥」填入自己的密钥；
4. 回到分角色朗读页选择方案并开启分角色朗读。
