# TTS 引擎配置

FQHouseOH `httpTTS` 在线朗读引擎配置（兼容 Legado httpTTS 子集），支持 GET/POST、占位符、语气列表与密钥声明。**仓库内所有配置均不含密钥**。

- 载荷：`data.json`（单个引擎对象或数组）；支持粘贴、导入文件、网络导入。
- 导入位置：FQHouseOH → 朗读引擎页 → 添加/导入引擎；声明了 `token` 的引擎导入后需长按「填写密钥」填入自己的密钥。
- 字段与占位符说明见[TTS 引擎标准](/standards/tts-engine)。

<ResourceCatalog type="tts-engine" />
