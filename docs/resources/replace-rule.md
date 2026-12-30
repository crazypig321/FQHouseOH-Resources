# 正文替换规则

阅读正文替换规则数组（普通文本 / 正则，可全局或按书生效），在阅读页排版前依次应用。

- 载荷：`data.json`（**规则对象数组**）；支持正文规则页粘贴、文件导入、网络导入。
- 导入按 `id` 合并，规则最多 200 条；正则需能被 `new RegExp()` 编译。
- 规则字段与执行语义见[正文替换标准](/standards/replace-rule)。

<ResourceCatalog type="replace-rule" />
