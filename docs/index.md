---
layout: home

hero:
  name: FQHouseOH 资源站
  text: 鸿蒙版资源仓库
  tagline: 书源 · 阅读主题 · 字体 · AI 规则 · TTS 引擎 · 分角色朗读方案 · 正文替换规则
  image:
    src: /app-icon.png
    alt: FQHouseOH 鸿蒙版资源仓库
  actions:
    - theme: brand
      text: 浏览资源库
      link: /resources/
    - theme: alt
      text: 资源标准与 AI 生成指南
      link: /standards/
    - theme: alt
      text: DeepSeek 生成资源
      link: /generate
    - theme: alt
      text: 网页投稿
      link: /submit

features:
  - title: 七类资源一站收录
    details: Legado 书源、阅读主题（.fqtheme）、阅读字体、AI 识别/音色分配规则、httpTTS 引擎配置、分角色朗读方案（.fqvoice.json）、正文替换规则。
  - title: AI 生成标准
    details: 每类资源都提供可直接复制给大模型的提示词模板、硬性限制说明、JSON Schema 与自检清单，AI 生成的资源可直接投稿。
  - title: 直接用于 FQHouseOH
    details: 载荷文件保持应用原生导入格式；支持网络导入的入口可一键复制网络导入地址，其余类型下载后在对应页面导入。
  - title: PR / Issue 投稿
    details: 站点为纯静态托管；通过 GitHub PR 或 Issue 表单投稿，GitHub Actions 自动校验格式、长度上限、正则合法性与密钥泄露。
---

## 资源类型速查

| 资源类型 | type 标识 | 载荷文件 | FQHouseOH 导入入口 |
| --- | --- | --- | --- |
| Legado 书源 | `book-source` | `data.json` | 书源页 → `+` → 粘贴 / 导入文件 / 网络导入 |
| 阅读主题 | `theme` | `data.fqtheme` | 阅读主题页 → `+` → 导入主题文件 |
| 阅读字体 | `font` | 字体文件 `.ttf/.otf/.ttc` | 阅读页 → 字体 → 添加字体 |
| AI 规则（识别 / 音色分配） | `ai-rule` | `data.json` | 分角色朗读 → AI 规则仓库 → `+` |
| TTS 引擎配置 | `tts-engine` | `data.json` | 朗读引擎页 → 添加到引擎 / 网络导入 |
| 分角色朗读方案 | `voice-cast` | `data.json` | 分角色朗读方案页 → 导入方案文件 |
| 正文替换规则 | `replace-rule` | `data.json` | 正文规则页 → `+` → 文件 / 网络导入 |

## 三步使用资源

1. 打开[资源库](/resources/)，按类型浏览或搜索资源。
2. 支持网络导入的资源点击「复制网络导入地址」，在 FQHouseOH 对应页面的网络导入中粘贴；
   主题、字体、分角色方案点击「下载资源文件」后按[导入说明](/guide/import-to-app)导入。
3. 想要投稿或自己用 AI 生成资源，先阅读[资源标准](/standards/)中的提示词模板，再按[投稿指南](/guide/submitting)提交 PR 或 Issue。

## 仓库结构

```text
resources/<type>/<id>/
├── meta.json     # 统一元数据（名称、版本、作者、标签、许可…）
└── <载荷文件>     # 应用可直接导入的原生格式
scripts/          # 校验与目录同步脚本
schemas/          # meta 与各类型载荷的 JSON Schema
docs/             # 本文档站（VitePress）
```
