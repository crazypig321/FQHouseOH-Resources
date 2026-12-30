# Legado 书源适配规则（FQHouseOH）

适用对象：导入到本项目的 Legado（开源阅读）书源，重点是**漫画源**与**视频源**。
目的：判断一个源能否在本项目运行；不能时按本文改写规则。

---

## 1. 运行环境与链路概览

- 本项目用 **rquickjs** 执行书源 JS 规则，**不是 Android 运行时**，没有真实 JVM。
  通过 `crates/fq_legado/src/parser/java_compat.js` 提供常用 Java 类的兼容实现。
- 类型映射（`bookSourceType`）：1 小说 / 2 漫画 / 3 听书 / 4 视频。
  漫画 → 漫画阅读页（分页图像）；视频 → 播放页（mpv）；听书 → 听书页（音频直链）。
- 规则位：`ruleBookInfo`（name/coverUrl/intro/kind/tocUrl 必须有值）、
  `ruleToc.chapterList/chapterName/chapterUrl`、`ruleContent`（正文/图片/媒体地址）。
- 支持规则语法：JSONPath / XPath / CSS 选择器 / JS（`@js:`、`<js>`）、
  <span v-pre>`{{...}}`</span> 模板、`@put:{...}` / `@get:{...}`（含跨请求变量，目录阶段也能取到详情阶段
  `@put` 的值）。
- JS 可用全局：`result`、`baseUrl`、`book`、`chapter`、`source`、`java`、`cookie`、`cache`、`key`、`page`。

---

## 2. 硬性不兼容写法（黑名单，遇到必须改写）

| 写法 | 状态 | 说明 / 替代方案 |
| --- | --- | --- |
| `Packages.java.io.File`、`FileInputStream/FileOutputStream`、本地文件读写 | ❌ | 无真实文件系统。改用 `java.ajax` / `java.net.URL` 取数据；需要缓存用 `cache.*` |
| `JavaAdapter(...)`、自定义 `TrustManager`、`setHostnameVerifier` 跳过证书 | ❌ | 兼容层没有 `JavaAdapter`，`looseSSL` 之类写法会静默失效。目标站必须 https 正常证书 |
| `Class.forName`、反射构造未列出的 Java 类、`Packages.xxx` 白名单外的类 | ❌ | 只有第 3 节列出的类可用，其余 `not a function` |
| `android.*`（除 `android.util.Base64` 外）、`System.exit`、`Runtime.exec` | ❌ | 无对应实现 |
| 依赖 **第三方解析播放器**（如 `art.v2player.top` 的 `playData('cipher','iv')` + AES 解密） | ⚠️ 不可靠 | 这类播放器服务经常「高峰期解析失败」且是额外单点。**改为直接从播放页静态数据取地址**（见 4.2 模板） |
| 播放页依赖 `java.webView` 动态渲染 / XHR 后才出现地址 | ⚠️ 不可靠 | 兼容层只支持「静态 HTML 解析 + 简单脚本」，真实浏览器行为（JS 渲染、风控挑战）不可依赖 |
| App 内登录面板（`loginUrl`/`loginUi` 自绘、扫码登录、强依赖账号态） | ⚠️ 弱支持 | 优先选择免登录源；必须登录的源请在真机书源调试里确认 cookie 流程是否可通过规则内 `cookie.put` 完成 |
| CENC / Widevine / 私有 DRM 加密视频、encv 私有封装 | ❌ | mpv 无法解密。仅支持明文 HLS（含标准 AES-128 加密）、mp4/flv/mkv |
| 依赖设备指纹/App 专有签名（x-argus 等）生成的接口 | ❌ | 规则无法复刻平台私有签名 |
| 视频媒体地址必须带 `Referer`/`Cookie` 才能播放 | ❌ | 播放器是 mpv 直连，**不能给媒体请求加请求头**；此类源不可用（图片可以带，视频不行） |

---

## 3. 可放心使用的白名单（兼容层已实现）

- `Packages.java.lang`：`String`（含 `getBytes(charset)`）、`StringBuilder`、`System.currentTimeMillis/arraycopy`、`reflect.Array`
- `Packages.java.util`：`HashMap/LinkedHashMap/ArrayList`、`Base64`、`UUID`、`Date`、`Collections`、`zip.GZIPInputStream`
- `Packages.java.io`：`ByteArrayInputStream/ByteArrayOutputStream`、`BufferedReader`、`InputStreamReader`
- `Packages.java.net`：`URL(...).openConnection()`（`setRequestMethod`、`setRequestProperty`（可设 Cookie/UA）、`setConnectTimeout/setReadTimeout`、`setInstanceFollowRedirects`、`getResponseCode`、`getInputStream`、`getHeaderField`、`getHeaderFields`）
- `Packages.javax.crypto`：`Cipher`（AES: CBC/ECB/GCM，DES/3DES；`PKCS5Padding` 按 PKCS7 处理）、`SecretKeySpec`、`IvParameterSpec`、`GCMParameterSpec`、`MessageDigest`（MD5/SHA-1/SHA-256）、`Mac`（HmacSHA*）、`SecureRandom`
- `Packages.android.util.Base64`（含 URL_SAFE/NO_PADDING/NO_WRAP 标志）
- `Packages.okhttp3`：`OkHttpClient`（同步 `newCall(...).execute()`，走书源 header/cookie/代理）
- `Packages.org.jsoup`：`Jsoup.parse/connect`、`Document/Element/Elements`、
  `select/attr/text/html/outerHtml/parent/clone/appendChild/children/size/get/first/last`、
  `org.jsoup.select.Elements`、`org.jsoup.nodes.Element/TextNode`
- Rhino 常用扩展：`java.ajax/ajaxAll/get/post`、`java.base64*`、`java.md5Encode`、
  `java.aesBase64Decode/Encode*ToString`、`java.randomUUID`、`java.timeFormat/strToTime`、
  `java.put/get`、`java.log`、`java.getStrResponse`、
  `source/book/chapter.getVariable/putVariable`、`cookie.*`、`cache.*`、
  `JavaImporter` / `importClass` / `importPackage`、`Thread.sleep`、全局 `Jsoup`

> 经验：报 `not a function` / `undefined` 基本就是用了白名单外的类或方法。

---

## 4. 各类型的输出契约

### 4.1 漫画源（bookSourceType = 2）

`ruleContent` 最终必须产出**图片地址清单**，支持三种形态：

1. JSON 数组/对象：`["https://…jpg", …]`，或对象内 `src/url/image/img/content/data/list/images` 等字段
2. HTML：含 `<img src="…">`（`data-src/data-original` 也识别）
3. 纯文本：每行/逗号分隔的 URL

附加规则：

- **单图请求头**：`<img src="url,{"headers":{"Referer":"…","User-Agent":"…"}}">`
  兼容层会拆出 URL 并在取图时带上这些头。**防盗链站点必须这样写**，否则 403/黑图。
- 相对地址按章节页（`chapter.itemId`）解析，支持 `//`、`/path`、`relative`。
- **章节地址必须稳定**：不要把时间戳、一次性 `sign`/`auth_key` 拼进 `chapterUrl`。
  本项目以章节 URL 作为缓存/进度的 key，URL 每次都变会导致「看过仍要重新下载」。
- 单图不要塞 base64 大图、不要把整话打包 zip。
- 章节页必须免登录可直接 200；需要 cookie 的源请 `enabledCookieJar: true` 并在规则里
  `cookie.put` 维护。
- 章节页被盾拦截时，规则内可参照「换线 + 过盾」写法；但注意**总请求数 ≤3 次、总耗时 <15s**。

漫画正文模板（带防盗链头）：

```js
@js:(function(){
  var list = String(result||'').split(/\s+/);
  var ref = JSON.stringify({headers:{Referer: baseUrl}});
  var out = '';
  for (var i=0;i<list.length;i++){
    var u = list[i].trim();
    if (u) out += '<img src="' + u + ',' + ref + '">\n';
  }
  return out;
})()
```

### 4.2 视频源（bookSourceType = 4）

`ruleContent` 必须返回**可直接播放的媒体 URL**（`m3u8 / mp4 / flv / mkv / mov`），
或返回 JSON 中第一个此类地址。要点：

- 播放器 = mpv：支持 HLS（含标准 AES-128 加密，`#EXT-X-KEY` 拉 key）、mp4/flv/mkv/mov；
  **不支持 CENC/DRM**。
- **媒体请求无法携带 Referer/Cookie/UA**：媒体 CDN 必须免鉴权。需要 Referer 才能播的源
  在本项目不可用（图片可以带，视频不行）。
- 每集独立地址；合集页请拆成逐集；`chapterUrl` 稳定（同上，缓存/进度 key）。
- **不要依赖第三方解析播放器**（`playData` 那类）。播放页静态数据里通常已有地址，
  直接取即可。macCMS 系（`var player_aaaa={...}`）推荐：

```js
@js:(function(){
  var h = String(result||'');
  if (h.indexOf('player_aaaa') < 0) return '⚠ 未找到播放数据（可能被安全验证拦截）';
  var i = h.indexOf('var player_aaaa=');
  var st = h.indexOf('{', i), dep = 0, end = -1, inStr = false, q = '';
  for (var k = st; k < h.length; k++) {
    var c = h.charAt(k);
    if (inStr) { if (c === '\\') { k++; continue; } if (c === q) inStr = false; continue; }
    if (c === '"' || c === "'") { inStr = true; q = c; continue; }
    if (c === '{') dep++; else if (c === '}') { dep--; if (dep === 0) { end = k + 1; break; } }
  }
  if (end < 0) return '⚠ 播放数据括号不配平';
  var pd;
  try { pd = JSON.parse(h.slice(st, end)); } catch (e) { return '⚠ 播放数据解析失败'; }
  var u = String(pd.url || '');
  if (String(pd.encrypt) === '1') { try { u = decodeURIComponent(u); } catch (e2) { } }
  u = String(u || '').trim();
  if (u.indexOf('http') !== 0) return '⚠ 该集暂无播放地址';
  return u;
})()
```

> 真实案例：「OF动漫（快）」原版依赖 `art.v2player.top:8989` + AES 解 `playData`，
> 该播放器现已返回「高峰期解析失败」，且播放页 `player_aaaa.url` 本身只是 URL 编码
> （`encrypt:1` → `decodeURIComponent` 即可）。按上面模板改直链后可直接播放。

### 4.3 听书源（bookSourceType = 3，补充）

`ruleContent` 返回 `mp3/m4a/aac/ogg/wav/flac` 直链；同样**不能带请求头**，CDN 需免鉴权。

---

## 5. 性能与稳定性红线

- 单次规则内 HTTP 请求 ≤3 次、总耗时 <15s（客户端侧有超时；超时表现为一直转圈/失败）。
- 不要在 `ruleContent` 里遍历整本目录或逐章预取。
- 不要返回几十万字符的原始 HTML；先在 JS 里抽取出目标字段。
- 目录分页用 `nextTocUrl`（引擎支持跟随）；不要一次性抓完全部页码。
- 规则内不要 `Thread.sleep` 长阻塞（偶发 300–500ms 重试可接受）。

---

## 6. 调试与报错约定

- 规则里主动 `return '⚠ 具体原因'`：视频页会把该原因直接显示出来，并写入
  后端日志 `legado content warning item=… body=…`。
- App 内：设置 → 日志（`legado` / `comic` 标签）。
- 后端日志文件：`/data/app/el2/100/base/<bundle>/haps/entry/files/backend/rust.log`
  （`hdc file recv` 可拉取）。
- 书源调试页可逐规则看 JS 报错；`not a function` = 用了白名单外类；
  `⚠` 文本 = 规则自身判定失败（站点拦截/播放器不可用等），按原因改。

---

## 7. 改源自检清单

- [ ] 没有 `java.io.File`、`JavaAdapter`、自定义 SSL、白名单外 `Packages.*`
- [ ] 漫画：图片带必要 headers；URL 不含一次性签名；无 base64 大图
- [ ] 视频：媒体直链公网可达（浏览器/curl 200，HLS 返回 m3u8）；不依赖 Referer/Cookie
- [ ] 视频：不依赖第三方解析播放器（或已按 4.2 改为直取静态数据）
- [ ] 单规则请求 ≤3 次、耗时 <15s
- [ ] 失败路径返回 `⚠ 原因`，便于用户与日志定位
- [ ] 详情 / 目录 / 章节在书源调试页全部跑通，再导入正式使用
