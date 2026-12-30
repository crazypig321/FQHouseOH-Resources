# 分角色朗读方案

`.fqvoice.json` 格式的分角色朗读方案：旁白引擎、角色音色绑定、未指定角色随机音色池及引用引擎记录。随方案携带的引擎密钥为空，导入后需自行填写。

- 载荷：`data.json`（`{s:'voiceCast', v:[...], e:[...]}`）；下载后在分角色朗读方案页导入方案文件。
- 导入时引擎按 id 幂等补齐、方案按 id 覆盖更新；引用的引擎若已存在则跳过。
- 方案字段与引擎 id 规则见[分角色方案标准](/standards/voice-cast)。

<ResourceCatalog type="voice-cast" />
