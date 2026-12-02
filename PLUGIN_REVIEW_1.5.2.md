# 1.5.2 · 模块管理按钮与原有设计对齐

日期：2026-12-02。修复新增删除按钮和管理弹窗与原有工作台风格不协调的问题。规则见[PRD第12.6节](PRD_Youth_Holistic_Growth_System.md)，上一版契约见[1.5.1 PRD](docs/history/PRD_Youth_Holistic_Growth_System_1.5.1.md)。安装包见[1.5.2 Release](https://github.com/zuixianjian/test/releases/tag/1.5.2)。

| 位置 | 调整结果 |
| --- | --- |
| 自定义模块卡片 | 大圆形垃圾桶改为右上角内嵌的纸色“删除”小矩形，采用原卡片的细描边、棕色文字和浮雕反馈；28×22视觉尺寸保留44×44画布单位的有效点击范围 |
| 工具栏管理入口 | 继续使用“新增模块”同款工具栏按钮，缩小地图时可通过正常尺寸列表管理 |
| 管理及删除确认 | 复用原有纸色工作台窗体、金色标题栏、图标和关闭按钮结构 |
| 搜索、页签与操作 | 使用已有搜索输入框及parchment/vermilion浮雕按钮，窄屏操作按钮和页签至少44px高 |

删除、恢复、搜索和历史保留继续使用1.5.1的数据事务：取消后旧确认失效，预览过期拒绝提交；删除停止派发并保留原始资料，恢复复用同一ID并保持原暂停/结束/归档状态。本版无需迁移数据。

构建、纯规则测试和类型检查通过。完整29组浏览器套件、1055项断言全部通过，插件与独立预览模块专项各31项。除原有删除/恢复/持久化校验外，新增真实指针在小按钮可见边缘之外点击的验证；768/390px管理弹窗通过布局检查。结果见[回归汇总](audit/1.5.2/regression-results.json)、[插件专项](audit/modules-validation-1.5.2.json)和[独立预览专项](audit/modules-design-validation-1.5.2.json)。

分别记录原组件与新控件的计算样式：工具栏渐变、描边、圆角、阴影和尺寸，窗体纸色、描边、圆角和阴影，标题栏渐变，以及恢复按钮的渐变、描边、字体、阴影和高度，插件与独立预览的所列属性均一致；这些测量不计入浏览器断言数量。见[对照汇总](audit/1.5.2/style-comparison.json)、[插件原始测量](audit/1.5.2/plugin-style-reference.json)和[独立预览原始测量](audit/1.5.2/design-style-reference.json)。

视觉证据：[规划地图](audit/screenshots/1.5.2/plugin-planning.png)、[删除确认](audit/screenshots/1.5.2/plugin-delete.png)、[768px管理列表](audit/screenshots/1.5.2/plugin-768.png)、[390px管理列表](audit/screenshots/1.5.2/plugin-390.png)；同目录保留独立预览对应四张截图，已检查实际渲染效果。

安装包为`release/youth-holistic-growth-island-1.5.2.zip`，包含10个实际文件。独立ZIP读取器完成CRC、版本、六个资源及四个核心文件与工作区字节一致性校验，见[安装包校验](audit/1.5.2/package-validation.json)。

实现入口：`src/runtime/moduleManagement.js`、`src/ui/moduleManagement.css`。设计HTML和插件均从共享源码生成。本轮使用Chrome、隔离内存Vault和独立IndexedDB；未在Obsidian或Android真机中手工验收，浏览器结果不能替代真机验证。
