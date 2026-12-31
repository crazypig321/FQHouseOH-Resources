# 阅读主题标准（AI 生成指南）

`theme` 类型收录 FQHouseOH 项目专属的 `.fqtheme` 阅读主题文件（浅色 / 深色双模式、对话高亮、排版参数、可选内嵌背景图），在阅读主题页通过「导入主题文件」导入。

## 1. 载荷格式（`data.fqtheme`）

```json
{
  "magic": "fqhouse-reader-theme",
  "version": 1,
  "exportedAt": 1767052800000,
  "themes": [ { "name": "水墨丹青", "...": "..." } ]
}
```

### 顶层字段

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `magic` | string | 是 | 固定为 `"fqhouse-reader-theme"`，导入口据此识别格式 |
| `version` | number | 是 | 固定为 `1` |
| `exportedAt` | number | 否 | 导出时间戳（毫秒） |
| `themes` | array | 是 | 主题列表，1~20 个 |

### 单个主题字段

浅色模式以 `light` 开头，深色模式以 `dark` 开头，两套字段对称；**至少一种模式提供背景色或背景图**（也可以只配深色或只配浅色）。

| 字段 | 类型 | 取值 / 限制 | 说明 |
| --- | --- | --- | --- |
| `name` | string | 1~24 字 | 主题名称（应用内会截断至 12 字展示） |
| `lightBgColor` / `darkBgColor` | string | `#RRGGBB` 或空串 | 模式背景色；有背景图时图片优先 |
| `lightFontColor` / `darkFontColor` | string | `#RRGGBB` 或空串 | 正文字色；空 = 跟随默认（浅色墨黑 / 深色夜间灰） |
| `lightFontSize` / `darkFontSize` | number | `0` 或 `12~32` 整数 | `0` = 跟随全局字号 |
| `lightFontIndex` / `darkFontIndex` | number | `-1` / `0` / `1` / `2` / `4` | `-1` 跟随全局；`0` 系统、`1` 书宋、`2` 黑体、`4` 系统字体族 |
| `lightSystemFontFamily` / `darkSystemFontFamily` | string | ≤64 字 | 仅字体档 `4` 时生效且必填（系统字体族名） |
| `lightLineHeight` / `darkLineHeight` | number | `0` 或 `1.2~2.6` | `0` = 跟随全局行距 |
| `lightHeaderOffsetOn` / `darkHeaderOffsetOn` | boolean | 默认 `false` | 眉页上下偏移开关：`false` = 跟随全局阅读设置；`true` = 使用本主题的 `*HeaderOffset` |
| `lightHeaderOffset` / `darkHeaderOffset` | number | `-20~20` 整数（vp） | 眉页上下偏移，正值向下；仅对应 `*HeaderOffsetOn=true` 时生效 |
| `lightFooterOffsetOn` / `darkFooterOffsetOn` | boolean | 默认 `false` | 眉脚上下偏移开关：`false` = 跟随全局；`true` = 使用本主题的 `*FooterOffset` |
| `lightFooterOffset` / `darkFooterOffset` | number | `-20~20` 整数（vp） | 眉脚上下偏移，正值向下；仅对应 `*FooterOffsetOn=true` 时生效 |
| `lightSideAvoidOn` / `darkSideAvoidOn` | boolean | 默认 `false` | 正文左右避让开关：`false` = 跟随全局；`true` = 使用本主题的 `*SideAvoid` |
| `lightSideAvoid` / `darkSideAvoid` | number | `0~60` 整数（vp） | 正文左右避让距离，叠加在基础左右边距上，正值让正文左右向内收；仅对应 `*SideAvoidOn=true` 时生效 |
| `lightDialogue` / `darkDialogue` | object | 见下表 | 对话高亮配置 |
| `lightBgData` / `darkBgData` | string | base64，解码后 ≤ 16MB | 内嵌背景图（jpg/png 等）；可选 |

> 主题**不携带自定义字体文件**：`fontIndex` 只允许 `-1/0/1/2/4`，不要使用 `3`（自定义字体），否则导入后会回退跟随全局。`lightCustomFontId` / `darkCustomFontId` 必须留空或省略。

### 对话高亮配置（`lightDialogue` / `darkDialogue`）

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `override` | boolean | `false` = 跟随全局对话高亮设置（此时只需写 `{"override": false}`） |
| `bgOn` | boolean | 底色形式开关（`override=true` 时至少开启底色/下划线/字色之一） |
| `underlineOn` | boolean | 下划线形式开关 |
| `fontColorOn` | boolean | 字色形式开关 |
| `underlineStyle` | number | 下划线线型：`0` 实线 / `1` 双线 / `2` 点线 / `3` 虚线 / `4` 波浪线 |
| `color` | string | `#RRGGBB` 或 `#AARRGGBB`（含透明度），`override=true` 时不能为空 |

硬性限制：`themes` ≤ 20；单主题背景图解码后 ≤ 16MB；颜色必须为合法十六进制；`fontIndex=4` 必须提供对应 `*SystemFontFamily`；眉页/眉脚偏移为 `-20~20` 整数，左右避让为 `0~60` 整数（单位 vp）。

## 2. 给大模型生成主题的提示词模板

```text
你是一名 HarmonyOS 阅读应用 FQHouseOH 的主题设计师。请为我生成一个 FQHouseOH 阅读主题文件（.fqtheme 内容），只输出 JSON，不要解释，不要 Markdown 代码块。

输出结构（严格遵守）：
{
  "magic": "fqhouse-reader-theme",
  "version": 1,
  "exportedAt": <当前毫秒时间戳>,
  "themes": [
    {
      "name": "不超过 12 字的主题名",
      "lightBgColor": "#RRGGBB",
      "lightFontColor": "#RRGGBB",
      "lightFontSize": 0,
      "lightFontIndex": -1,
      "lightLineHeight": 0,
      "lightHeaderOffsetOn": false,
      "lightHeaderOffset": 0,
      "lightFooterOffsetOn": false,
      "lightFooterOffset": 0,
      "lightSideAvoidOn": false,
      "lightSideAvoid": 0,
      "lightDialogue": { "override": true, "bgOn": true, "underlineOn": false, "fontColorOn": false, "underlineStyle": 0, "color": "#RRGGBB" },
      "darkBgColor": "#RRGGBB",
      "darkFontColor": "#RRGGBB",
      "darkFontSize": 0,
      "darkFontIndex": -1,
      "darkLineHeight": 0,
      "darkHeaderOffsetOn": false,
      "darkHeaderOffset": 0,
      "darkFooterOffsetOn": false,
      "darkFooterOffset": 0,
      "darkSideAvoidOn": false,
      "darkSideAvoid": 0,
      "darkDialogue": { "override": true, "bgOn": true, "underlineOn": false, "fontColorOn": false, "underlineStyle": 0, "color": "#RRGGBB" }
    }
  ]
}

设计要求：
1. 同时给出浅色与深色两套配色，背景色与文字色对比度充足（正文至少 7:1，深色模式避免纯黑纯白刺眼）；
2. 颜色只能是 #RRGGBB 或 #AARRGGBB，不要用颜色名、rgb()、渐变或 CSS；
3. 字号 / 行距保持 0（跟随全局），除非我特别指定 12~32 整数与 1.2~2.6；
4. 字体档 fontIndex 只用 -1/0/1/2/4（4 需提供 *SystemFontFamily），不要使用 3，不要写 lightCustomFontId/darkCustomFontId；
5. 对话高亮 override=true 时，bgOn/underlineOn/fontColorOn 至少开启一项，color 不能为空；否则只写 {"override": false}；
6. 版面参数：HeaderOffsetOn / FooterOffsetOn 为布尔开关，false 跟随全局，true 时对应 HeaderOffset / FooterOffset 取 -20~20 整数（vp，正值向下）；SideAvoidOn 为布尔开关，false 跟随全局，true 时 SideAvoid 取 0~60 整数（vp，叠加正文基础左右边距，正值让正文左右向内收）；浅色与深色各自独立，未指定时全部为 false / 0；
7. 不要生成内嵌 base64 背景图（除非我提供图片 base64）；themes 数量按我的要求，默认 1 个；
8. 只输出合法 JSON。

我的主题想法如下：
- 主题名称：<填写，例如：水墨丹青>
- 风格与氛围：<填写，例如：浅色宣纸底配墨色文字，深色墨夜配灰白文字>
- 偏好配色（可选）：<填写，例如：浅色背景 #F6F1E7，强调色暖黄>
- 字号/行距/字体偏好（可选）：<填写，留空则跟随全局>
- 眉页/眉脚偏移与左右避让偏好（可选）：<填写，例如：浅色眉页 +4vp、深色跟随全局；或全部跟随全局>
```

## 3. 示例

仓库内置示例：`resources/theme/ink-wash/`（水墨丹青，浅色宣纸 + 深色墨夜，对话高亮为暖黄/蓝色底色）。

```json
{
  "magic": "fqhouse-reader-theme",
  "version": 1,
  "themes": [
    {
      "name": "水墨丹青",
      "lightBgColor": "#F6F1E7",
      "lightFontColor": "#1F2329",
      "lightFontSize": 0,
      "lightFontIndex": -1,
      "lightLineHeight": 0,
      "lightDialogue": { "override": true, "bgOn": true, "underlineOn": false, "fontColorOn": false, "underlineStyle": 0, "color": "#FFD54F" },
      "darkBgColor": "#111315",
      "darkFontColor": "#9AA0A6",
      "darkFontSize": 0,
      "darkFontIndex": -1,
      "darkLineHeight": 0,
      "darkDialogue": { "override": true, "bgOn": true, "underlineOn": false, "fontColorOn": false, "underlineStyle": 0, "color": "#64B5F6" }
    }
  ]
}
```

## 4. 自检清单

- [ ] 载荷文件名为 `data.fqtheme`，内容为合法 JSON；
- [ ] `magic` 为 `fqhouse-reader-theme`，`version` 为 `1`，`themes` 非空且 ≤ 20；
- [ ] 每个主题至少浅色或深色之一设置了背景色/背景图；
- [ ] 所有颜色均为 `#RRGGBB`（对话 `color` 可 `#AARRGGBB`），背景色与文字色对比度足够；
- [ ] `fontIndex` 未使用 `3`；`fontIndex=4` 时提供了对应 `*SystemFontFamily`；
- [ ] 未使用自定义字体 id；背景图 base64 解码 ≤ 16MB（如包含）；
- [ ] 眉页/眉脚偏移为 `-20~20` 整数、左右避让为 `0~60` 整数；`*On=false` 时对应数值仍为 `0`（不生效但保持整洁）；
- [ ] `npm run validate` 通过，并在 FQHouseOH 阅读主题页导入实测。

## 5. 导入到 FQHouseOH

1. 在资源卡片下载 `data.fqtheme`（若浏览器保存后扩展名变成 `.json`，请重命名为 `.fqtheme`）；
2. 阅读主题页 → 右上角 `+` → 「导入主题文件」→ 选择该文件；
3. 导入后在阅读设置的主题列表中选择使用。主题文件仅支持文件导入，不支持网络导入。
