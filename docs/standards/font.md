# 阅读字体标准（AI 生成指南）

`font` 类型收录可在 FQHouseOH 阅读页「字体 → 添加字体」中使用的 ttf / otf / ttc 字体文件。字体二进制文件由投稿者提供，AI 用于生成合规的 `meta.json`、命名、预览文案与自检建议，**不能凭空生成字体文件**。

## 1. 资源目录结构

```text
resources/font/<id>/
├── meta.json          # 元数据（含 font 字段）
└── <字体文件名>.ttf    # 载荷：字体二进制文件
```

### meta.json 的 `font` 字段

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `file` | string | 是 | 字体文件名，仅允许字母/数字/`.`/`_`/`-`，扩展名为 `.ttf` / `.otf` / `.ttc`，需与目录中真实文件名一致 |
| `format` | string | 是 | `"ttf"` / `"otf"` / `"ttc"`，必须与文件扩展名一致 |
| `family` | string | 是 | 字体族名称，1~64 字（如 `Source Han Serif SC`） |
| `language` | string | 否 | 适用语言，如 `zh-CN` |
| `previewText` | string | 是 | 预览展示文案，1~64 字（建议使用能体现字形特点的短句） |

其余通用字段（`name`、`version`、`description`、`author`、`tags`、`license`、`updatedAt`）见[资源包规范](/guide/package-format)。`id` 建议使用字体英文名的小写连字符形式，如 `source-han-serif`。

### 硬性限制

- 字体文件必须真实存在、非空、**不超过 30MB**；
- 文件头必须为有效字体格式（`ttf`: `00010000` 或 `true`；`otf`: `OTTO`；`ttc`: `ttcf`）；
- 目录内只能有 `meta.json`、该字体文件与可选 `README.md`；
- **字体许可必须允许再分发**（如 SIL OFL 1.1、Apache-2.0、MIT、CC0 等），并在 `meta.license` 如实填写；商业字体、系统自带字体（HarmonyOS Sans 等）不得直接转载，除非其许可明确允许；
- 仅支持 ttf / otf / ttc；woff/woff2、可变字体未验证，不建议投稿；
- 建议优先选择覆盖常用汉字（GB2312/常用 3500 字）的字体，文件体积控制在 10MB 以内体验更好。

## 2. 给大模型生成字体元数据的提示词模板

```text
你是一名 HarmonyOS 阅读应用 FQHouseOH 的资源审核与元数据工程师。请根据我提供的字体信息，生成字体资源的 meta.json，只输出 JSON，不要解释，不要 Markdown 代码块。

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
3. 若我提供的许可不允许再分发，请直接指出“不可投稿”，不要生成 meta.json；
4. 不要编造字体文件；只输出合法 JSON。

我的字体信息如下：
- 字体名称 / 族名：<填写>
- 字体文件扩展名与大小：<填写，例如：ttf，8.4MB>
- 字形风格与特点：<填写，例如：宋体、笔画细腻、适合长文阅读>
- 许可与来源：<填写，例如：SIL OFL 1.1，来源 GitHub 仓库 xxx>
- 作者：<填写>
```

## 3. meta.json 示例

```json
{
  "schema": "fqhouse-resource@1",
  "type": "font",
  "id": "source-han-serif",
  "name": "思源宋体",
  "version": "1.0.0",
  "description": "开源中文宋体字体，笔画清晰、显示锐利，适合长时间阅读正文。",
  "author": "Adobe / Google",
  "tags": ["字体", "宋体", "开源", "长文阅读"],
  "license": "OFL-1.1",
  "updatedAt": "2026-12-30",
  "font": {
    "file": "SourceHanSerif-Regular.ttf",
    "format": "ttf",
    "family": "Source Han Serif SC",
    "language": "zh-CN",
    "previewText": "春风又绿江南岸，明月何时照我还。"
  }
}
```

## 4. 自检清单

- [ ] `meta.json` 的 `type` 为 `font`，`id` 与目录名一致，`font` 字段齐全；
- [ ] 字体文件与 `meta.font.file` 同名同扩展名，≤ 30MB，文件头有效；
- [ ] 字体覆盖常用汉字，在 FQHouseOH 阅读页添加后能正常显示、翻页不卡顿；
- [ ] 许可允许再分发，`meta.license` 如实标注，必要时在 `README.md` 附上许可原文或来源链接；
- [ ] 目录内无多余文件；`npm run validate` 通过。

## 5. 导入到 FQHouseOH

1. 在资源卡片点击「下载字体文件」保存字体；
2. 阅读页 → 字体 → 「添加」→ 系统选择器选择该 ttf/otf/ttc 文件；
3. 字体档切换为「自定义」并选中刚导入的字体即可。字体文件仅支持本地导入，不支持网络导入。
