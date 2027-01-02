export const DEEPSEEK_PROMPTS = [
  {
    key: 'ai-rule-recognize',
    type: 'ai-rule',
    label: 'AI 识别规则（ai-rule · recognize）',
    prompt: `你是一名 HarmonyOS 小说朗读应用的规则工程师。请为我生成一条 FQHouseOH「AI 识别规则」，只输出 JSON，不要输出解释或 Markdown 代码块。

输出格式要求（严格遵守）：
{
  "kind": "recognize",
  "name": "不超过 20 字的规则名",
  "description": "不超过 60 字的说明",
  "prompt": "自然语言识别规则正文，不超过 1200 字",
  "roles": [
    { "name": "角色主名", "aliases": ["别名1", "别名2"], "gender": "male 或 female 或空串", "age": "child 或 young 或 middle 或 elder 或空串", "tags": ["特点词1", "特点词2"], "voice": "" }
  ],
  "exclude": ["需要排除为旁白的词1", "词2"],
  "genderVoices": []
}

规则内容必须覆盖：
1. 旁白判定：叙述、心理、动作、环境、引号外文字均为旁白；
2. 对白判定：引号内文字按说话动词的主语、动作描写、称呼、对话轮替判断说话人（不是离引号最近的名字）；
3. 干扰项：拟声词、短信/屏幕/牌子/日期文字、系统播报等归为旁白；
4. 固定角色：列出已知角色的主名、常见别名、性别、年龄段（child/young/middle/elder）与 1~3 个特点词（如 沉稳/甜美/威严/活泼/磁性/播音腔）；
5. prompt 中明确要求识别说话人时输出角色特点标签并映射年龄段（老者/老人→elder、中年/大叔/大婶→middle、少女/青年/少年→young、孩童/小孩/儿童→child）；
6. 输出中不要出现除 JSON 以外的任何字符；name/prompt/description 使用中文；roles 不超过 20 个，aliases 每个角色不超过 8 个，tags 每个角色不超过 3 个，exclude 不超过 20 个，genderVoices 必须为空数组。
7. 如需通用规则：roles 留空数组，prompt 不出现具体书名、角色名、别名或剧情，只描述通用判定原则。

我的书/场景信息如下（生成通用规则时可留空）：
- 书名或题材：<填写，例如：古代言情，王府宅斗>
- 已知角色（名字 / 别名 / 性别 / 年龄段 / 特点）：<填写，例如：萧景珩（王爷/珩王，男，young，沉稳）、沈知意（王妃，女，young，温柔）、福伯（管家，男，elder，威严）>
- 特殊称呼/容易误判的对白：<填写，例如：下人称呼“王妃”指沈知意；“王爷”指萧景珩；圣旨内容为旁白>`
  },
  {
    key: 'ai-rule-assign',
    type: 'ai-rule',
    label: 'AI 音色分配规则（ai-rule · assign）',
    prompt: `你是一名 HarmonyOS 小说朗读应用的规则工程师。请为我生成一条 FQHouseOH「AI 音色分配规则」，只输出 JSON，不要输出解释或 Markdown 代码块。

输出格式要求（严格遵守）：
{
  "kind": "assign",
  "name": "不超过 20 字的规则名",
  "description": "不超过 60 字的说明",
  "prompt": "自然语言分配规则正文，不超过 800 字",
  "roles": [
    { "name": "角色主名", "aliases": ["别名1", "别名2"], "gender": "male 或 female 或空串", "age": "child 或 young 或 middle 或 elder 或空串", "tags": ["特点词1", "特点词2"], "voice": "引擎名或引擎名称关键词" }
  ],
  "genderVoices": [
    { "gender": "male", "voices": ["男声关键词1", "男声关键词2"] },
    { "gender": "female", "voices": ["女声关键词1", "女声关键词2"] }
  ],
  "exclude": []
}

规则内容必须满足：
1. roles 只写我要指定的角色，voice 必须来自我提供的可用引擎名称/关键词，不要编造不存在的音色；
2. 每个角色写清年龄段（child/young/middle/elder）与 1~3 个特点词；应用按「性别 → 年龄段 → 标签」匹配音色；
3. genderVoices 分别给出男/女备选音色关键词，按优先级排序；
4. prompt 说明分配偏好与冲突处理（例如旁白固定旁白音色、同一音色不重复分配）；
5. roles 不超过 20 个，aliases 每个角色不超过 6 个，tags 每个角色不超过 3 个，genderVoices.voices 每组不超过 10 个；
6. 只输出合法 JSON，exclude 必须为空数组；
7. 如需通用规则：roles 留空数组，prompt 不出现具体角色名或书名，只描述通用分配原则。

我的信息如下（生成通用规则时可留空）：
- 可用音色引擎（名称 / id / 性别 / 年龄段 / 标签）：<填写，例如：旁白-narrator（不限）、晓晓-晓晓（女/年轻/甜美）、云扬-云扬（男/中年/播音腔）、云夏-云夏（女/小孩）>
- 已识别角色（名字 / 别名 / 性别 / 年龄段 / 特点）：<填写，例如：萧景珩（王爷，男，young，沉稳）、沈知意（王妃，女，young，温柔）、福伯（管家，男，elder，威严）>
- 分配偏好：<填写，例如：旁白固定旁白，福伯用老年男声，其余男性用青年男声，女性用温柔女声>`
  },
  {
    key: 'book-source',
    type: 'book-source',
    label: 'Legado 书源（book-source）',
    prompt: `你是一名 FQHouseOH / Legado 书源规则工程师。请为我生成一条 FQHouseOH 可导入的 Legado 书源 JSON（只输出载荷 JSON，不要 meta 外壳，不要解释，不要 Markdown 代码块）。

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
1. 只使用我提供的真实站点地址与页面结构，不要编造不存在的接口；
2. 优先使用 JSONPath 或 CSS 选择器与内置模板，避免编写依赖 java.* 的复杂脚本；
3. 搜索、详情、目录、正文四条链路字段尽量写全，无法确定留空字符串，不要猜测；
4. 不要在 JSON 中写入任何 Cookie、密码、API Key 等敏感信息；
5. 只输出合法 JSON。

我的站点信息如下：
- 站点名称与地址：<填写，例如：XX小说网 https://www.example.com>
- 是否提供搜索/发现页：<填写>
- 接口或页面结构（可粘贴 HTML 片段、接口返回 JSON 示例、请求方式与请求头）：
<填写>
- 已知限制/反爬/加密说明：<填写>`
  },
  {
    key: 'tts-engine',
    type: 'tts-engine',
    label: 'TTS 引擎配置（tts-engine）',
    prompt: `你是一名 HarmonyOS 小说朗读应用 FQHouseOH 的 TTS 引擎配置工程师。请根据我提供的语音合成接口资料，生成 FQHouseOH httpTTS 引擎配置 JSON（只输出载荷 JSON，单对象或数组，不要 meta 外壳，不要解释，不要 Markdown 代码块）。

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
- 语速参数规则与可选语气：<填写>`
  },
  {
    key: 'replace-rule',
    type: 'replace-rule',
    label: '正文替换规则（replace-rule）',
    prompt: `你是一名 HarmonyOS 阅读应用 FQHouseOH 的正文清洗规则工程师。请为我生成一组 FQHouseOH「正文替换规则」，只输出 JSON 数组，不要解释，不要 Markdown 代码块。

每个规则对象格式（严格遵守）：
{
  "id": "<唯一 id，小写字母数字连字符，建议 rr-开头，≤80字>",
  "pattern": "<匹配内容，普通文本或正则，≤500字>",
  "replacement": "<替换为，空串表示删除，≤500字>",
  "isRegex": true 或 false,
  "enabled": true,
  "bookId": "",
  "createdAt": <毫秒时间戳>
}

规则内容必须满足：
1. pattern 必须是合法 JavaScript 正则（isRegex=true 时），避免嵌套量词等易回溯写法；JSON 中反斜杠需正确转义；
2. 优先全局规则（bookId 为空串），规则数量控制在 30 条以内，不超过 200 条；
3. 不要写会误删正文叙述、对话引号或合并段落的激进规则；
4. 不要编造不存在的站点名称；每条对应一类具体清洗，并给出清晰 id；
5. 只输出合法 JSON 数组（不要用 {rules:[...]} 包装）。

我要清洗的正文问题如下：
- 常见广告/水印文本样式（可粘贴 3~5 条实际例子）：<填写>
- 需要规整或替换的排版问题：<填写，例如：多余空格、全角空格、重复空行>
- 需要保留的内容：<填写，例如：对话引号、段落换行、章节标题>`
  },
  {
    key: 'theme',
    type: 'theme',
    label: '阅读主题（theme · .fqtheme）',
    prompt: `你是一名 HarmonyOS 阅读应用 FQHouseOH 的主题设计师。请为我生成一个 FQHouseOH 阅读主题文件（.fqtheme 内容），只输出 JSON，不要解释，不要 Markdown 代码块。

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

可选背景图字段（仅在我提供了图片 base64 时才加入对应主题对象；未提供则完全不要写这两个字段，也不要写占位文字）：
  "lightBgData": "<我提供的浅色背景图 base64 字符串：原样复制、不含 data: 前缀、不要换行或截断>"
  "darkBgData": "<我提供的深色背景图 base64 字符串：同上>"

设计要求：
1. 同时给出浅色与深色两套配色，正文对比度充足（至少 7:1，深色模式避免纯黑纯白刺眼）；
2. 颜色只能是 #RRGGBB 或 #AARRGGBB，不要用颜色名、rgb()、渐变或 CSS；
3. 字号 / 行距保持 0（跟随全局），除非我特别指定 12~32 整数与 1.2~2.6；
4. 字体档 fontIndex 只用 -1/0/1/2/4（4 需提供 *SystemFontFamily），不要使用 3，不要写 lightCustomFontId/darkCustomFontId；
5. 对话高亮 override=true 时，bgOn/underlineOn/fontColorOn 至少开启一项，color 不能为空；否则只写 {"override": false}；
6. 版面参数（眉页/眉脚/左右避让）：HeaderOffsetOn / FooterOffsetOn 为布尔值，false 表示跟随全局阅读设置；为 true 时对应 HeaderOffset / FooterOffset 取 -20~20 的整数（单位 vp，正值向下）；SideAvoidOn 为布尔值，false 表示跟随全局；为 true 时 SideAvoid 取 0~60 的整数（单位 vp，叠加在正文基础左右边距上，正值让正文左右向内收）。未指定时全部使用 false / 0，浅色与深色各自独立设置；
7. 背景图：若我在下方提供了浅色/深色背景图 base64，请把 base64 原样写入 lightBgData / darkBgData（不要改写、截断或加 data: 前缀），并保留对应的 lightBgColor / darkBgColor 作为兜底色；没有提供则不要输出这两个字段；单张图解码后不得超过 16MB；
8. 若我未提供 base64，请只生成配色与结构，不要自行编造图片或 base64（背景图可稍后在投稿页上传图片自动合并）；
9. themes 数量按我的要求，默认 1 个；只输出合法 JSON。

我的主题想法如下：
- 主题名称：<填写，例如：水墨丹青>
- 风格与氛围：<填写，例如：浅色宣纸底配墨色文字，深色墨夜配灰白文字>
- 偏好配色（可选）：<填写，例如：浅色背景 #F6F1E7，强调色暖黄>
- 字号/行距/字体偏好（可选）：<填写，留空则跟随全局>
- 眉页/眉脚偏移与左右避让偏好（可选）：<填写，例如：浅色眉页 +4vp、深色跟随全局；或全部跟随全局>
- 浅色背景图 base64（可选，不含 data: 前缀，没有就留空）：<填写或留空>
- 深色背景图 base64（可选，不含 data: 前缀，没有就留空）：<填写或留空>`
  },
  {
    key: 'voice-cast',
    type: 'voice-cast',
    label: '分角色朗读方案（voice-cast）',
    prompt: `你是一名 HarmonyOS 小说朗读应用 FQHouseOH 的分角色朗读方案配置工程师。请为我生成一份可直接导入的方案载荷，只输出 JSON，不要解释，不要 Markdown 代码块。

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
- 随机音色池偏好：<填写，可选>`
  },
  {
    key: 'font',
    type: 'font',
    label: '阅读字体元数据（font）',
    prompt: `你是一名 HarmonyOS 阅读应用 FQHouseOH 的资源审核与元数据工程师。请根据我提供的字体信息，生成字体资源的 meta.json，只输出 JSON，不要解释，不要 Markdown 代码块。

输出结构（严格遵守）：
{
  "schema": "fqhouse-resource@1",
  "type": "font",
  "id": "<小写字母数字连字符，2~48位，与字体英文名对应>",
  "name": "<字体中文展示名，≤40字>",
  "version": "1.0.0",
  "description": "<≤200字说明：字形风格、适用阅读场景、字数覆盖情况>",
  "author": "<字体原作者/维护者>",
  "tags": ["字体", "<风格标签>", "<用途标签>"],
  "license": "<真实许可标识，如 OFL-1.1 / Apache-2.0 / MIT>",
  "updatedAt": "<YYYY-MM-DD>",
  "font": {
    "file": "<字母数字._-组成的文件名，扩展名 ttf/otf/ttc>",
    "format": "<ttf|otf|ttc，与扩展名一致>",
    "family": "<字体族名，≤64字>",
    "language": "zh-CN",
    "previewText": "<≤64字的预览短句>"
  }
}

生成要求：
1. file 只能包含字母、数字、点、下划线、连字符，且扩展名必须是 ttf/otf/ttc；
2. family 必须使用字体的真实族名；description 不得夸大；
3. 若我提供的许可不允许再分发，请直接回复“不可投稿”，不要生成 JSON；
4. 不要编造字体文件；只输出合法 JSON。

我的字体信息如下：
- 字体名称 / 族名：<填写>
- 字体文件扩展名与大小：<填写，例如：ttf，8.4MB>
- 字形风格与特点：<填写，例如：宋体、笔画细腻、适合长文阅读>
- 许可与来源：<填写，例如：SIL OFL 1.1，来源 GitHub 仓库 xxx>
- 作者：<填写>`
  }
]

export function getDeepSeekPrompt(key) {
  return DEEPSEEK_PROMPTS.find((p) => p.key === key) || DEEPSEEK_PROMPTS[0]
}

export function getDeepSeekType(key) {
  return getDeepSeekPrompt(key).type
}
