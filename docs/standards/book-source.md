# Legado 书源标准（AI 生成指南）

`book-source` 类型收录兼容 Legado（开源阅读）格式的书源 JSON，可直接粘贴、导入本地文件或在 FQHouseOH 书源页网络导入。

## 1. 载荷格式（`data.json`）

支持单条书源对象或书源数组（1~200 条）：

- 单条规则对象：`{ ... }`
- 规则数组：`[ { ... }, { ... } ]`

### 常用字段

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `bookSourceName` | string | 是 | 书源名称，1~100 字 |
| `bookSourceUrl` | string | 是 | 唯一标识，必须以 `http://` 或 `https://` 开头（常见写法为站点域名加 `#`） |
| `bookSourceGroup` | string | 否 | 分组，如「小说 / 轻小说」 |
| `bookSourceType` | number | 否 | 书源类型，文本小说为 `0` |
| `bookSourceComment` | string | 否 | 书源说明（≤ 2000 字） |
| `enabled` / `enabledExplore` | boolean | 否 | 默认启用 / 启用发现页 |
| `header` | string | 否 | 公共请求头（JSON 字符串） |
| `loginUrl` | string | 否 | 登录页地址 |
| `searchUrl` | string | 否 | 搜索地址模板，支持 <span v-pre>`{{key}}`</span>、<span v-pre>`{{page}}`</span> 占位符 |
| `exploreUrl` | string | 否 | 发现页分类 JSON 字符串（`[{title,url}]`） |
| `ruleSearch` | object | 推荐 | 搜索规则：`bookList`、`name`、`author`、`intro`、`kind`、`lastChapter`、`bookUrl`、`coverUrl`、`wordCount` |
| `ruleExplore` | object | 可选 | 发现页规则（字段同搜索） |
| `ruleBookInfo` | object | 推荐 | 详情规则：`init`、`name`、`author`、`intro`、`kind`、`coverUrl`、`tocUrl`、`lastChapter`、`wordCount` |
| `ruleToc` | object | 推荐 | 目录规则：`chapterList`、`chapterName`、`chapterUrl`、`updateTime` |
| `ruleContent` | object | 推荐 | 正文规则：`content` |
| `customOrder` / `weight` / `lastUpdateTime` / `respondTime` | number | 否 | 排序与元信息 |

### 规则语法要点

- 定位语法支持 JSONPath（`$.data.books`、`data.books`）、CSS 选择器（`class.name@tag.a@text`）及 `@js:` 脚本；
- 模板支持 <span v-pre>`{{$.id}}`</span> 引用 JSON 字段，`@put:{bid:id}` 可暂存变量供后续规则使用；
- FQHouseOH 引擎移植自 Legado 子集，**优先使用 JSONPath/CSS 与内置模板**，少用依赖 `java.*` 的脚本，复杂加密/签名逻辑需在应用内实测；
- 同一 `bookSourceUrl` 重复导入会覆盖更新（保留启停状态），因此不要在一个资源包里放两个 `bookSourceUrl` 相同的书源。

硬性限制：单资源最多 200 条书源；`bookSourceUrl` 必须 `http(s)://`；`bookSourceName` ≤ 100 字。

## 2. 给大模型生成书源的提示词模板

```text
你是一名 FQHouseOH / Legado 书源规则工程师。请为我生成一条 FQHouseOH 可导入的 Legado 书源 JSON（只输出载荷 JSON，不要 meta 外壳，不要解释，不要 Markdown 代码块）。

输出要求（严格遵守以下结构）：
{
  "bookSourceName": "不超过 20 字的书源名",
  "bookSourceGroup": "分组",
  "bookSourceUrl": "站点主域名或主域名#",
  "bookSourceType": 0,
  "bookSourceComment": "说明站点与规则限制",
  "enabled": true,
  "enabledExplore": true,
  "header": "",
  "loginUrl": "",
  "searchUrl": "搜索 URL 模板，含 {{key}} 与 {{page}}",
  "exploreUrl": "",
  "ruleSearch": { "bookList": "...", "name": "...", "author": "...", "intro": "...", "kind": "...", "lastChapter": "...", "bookUrl": "...", "coverUrl": "..." },
  "ruleExplore": {},
  "ruleBookInfo": { "init": "...", "name": "...", "author": "...", "intro": "...", "kind": "...", "coverUrl": "...", "tocUrl": "...", "lastChapter": "...", "wordCount": "..." },
  "ruleToc": { "chapterList": "...", "chapterName": "...", "chapterUrl": "...", "updateTime": "..." },
  "ruleContent": { "content": "..." }
}

规则内容必须满足：
1. 字段使用中文（姓名、简介等规则说明可中文），只使用真实提供的站点地址与页面结构，不要编造不存在的接口；
2. 优先使用 JSONPath 或 CSS 选择器与内置模板，避免编写依赖 java.* 的复杂脚本；
3. 搜索、详情、目录、正文四条链路字段尽量写全，能确定就写，无法确定留空字符串并不要猜测；
4. 不要在 JSON 中写入任何 Cookie、密码、API Key 等敏感信息；
5. 只输出合法 JSON。

我的站点信息如下：
- 站点名称与地址：<填写，例如：XX小说网 https://www.example.com>
- 是否提供搜索/发现页：<填写>
- 接口或页面结构（可粘贴 HTML 片段、接口返回 JSON 示例、请求方式与请求头）：
<填写>
- 已知限制/反爬/加密说明：<填写>
```

若想一次生成多条书源，把输出结构改为数组 `[ { ... }, { ... } ]`，在提示词中注明「最多 20 条，每个 bookSourceUrl 不同」。

## 3. 示例

仓库内置示例：`resources/book-source/demo-template/`（模板，字段已填全，替换站点地址与规则即可）。

最小可用形态：

```json
{
  "bookSourceName": "示例书源",
  "bookSourceUrl": "https://example.com",
  "bookSourceType": 0,
  "enabled": true,
  "searchUrl": "https://example.com/search?q={{key}}&page={{page}}",
  "ruleSearch": { "bookList": ".result-item", "name": ".title@text", "author": ".author@text", "bookUrl": ".title@href" },
  "ruleToc": { "chapterList": "#toc a", "chapterName": "text", "chapterUrl": "href" },
  "ruleContent": { "content": "#content@html" }
}
```

## 4. 自检清单

- [ ] `data.json` 为合法 JSON，单个对象或数组；
- [ ] 每条都有 `bookSourceName`（≤100）与 `bookSourceUrl`（`http(s)://`），且 `bookSourceUrl` 不重复；
- [ ] 搜索 / 详情 / 目录 / 正文规则至少覆盖可用的链路；
- [ ] 未写死 Cookie / 密码 / API Key；
- [ ] 未编造页面结构，已在 FQHouseOH 书源页调试通过；
- [ ] `meta.json` 的 `license` 与说明如实填写，书源仅收录可公开访问的站点。

## 5. 导入到 FQHouseOH

1. 下载 `data.json`，或复制资源卡片上的网络导入地址；
2. 书源页 → 右上角 `+`：
   - 「粘贴」：粘贴 JSON 文本；
   - 「导入 JSON 文件」：选择 `data.json`；
   - 「网络导入」：粘贴网络导入地址。
3. 导入后在书源列表长按可调试、查看 JSON、启停或导出。
