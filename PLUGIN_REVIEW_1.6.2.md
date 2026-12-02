# 1.6.2 规划节点删除与按钮一致性修复

规划卡片中的输入控件以前不会选中所属节点；先点另一张卡片再编辑时，工具栏可能删除旧选中项。派生子节点又被“只能操作主节点整组”的旧规则拦住。实际指针复现证据见[插件](audit/1.6.2/plugin-before.json)与[独立预览](audit/1.6.2/design-before.json)。

现在点击或键盘进入卡片会唯一选中当前节点，重绘保留同项目选中项，历史回源和新增也清除旧选中。卡片内“删除”和顶部“删除节点”统一打开范围确认，默认仅删除此节点，同组需明确改选“整组N个”。子节点、父节点和最后节点均可单独删除；删除父节点时解除残留分组，删除事务清理相关路线、前置与规划中的派生引用。未来派发同步更新，执行记录、照片、日志和成果保持，原项目撤销/重做及保存重启后撤销可恢复原ID和图关系。取消、陈旧预览、切换项目与执行中确认均被保护。

普通按钮再次校准到原有纸色parchment、朱红vermilion与暖金选中态，统一12px圆角、细描边、浮雕阴影和交互反馈，适用于成长记录、成就馆、批量管理、历史整理、新增节点、悬赏、媒体来源、列表编辑及路线普通操作。保留类型页签、线路色块、收藏图标和原工具栏各自的识别样式。修复旧工作台ID规则强制抹平阴影的覆盖冲突，并修复共享CSS隔离器错误拆分函数选择器内逗号的问题。悬赏发布表单从拥挤横排恢复为纵向整行输入及正常尺寸发布按钮。

双宿主各采集14种按钮计算样式，纸色/主要按钮的背景、描边、圆角、阴影和文字颜色与原组件一致；选中态有清晰的暖金材质。对照见[插件](audit/1.6.2/plugin-styles.json)与[独立预览](audit/1.6.2/design-styles.json)。截图：[删除范围](audit/screenshots/1.6.2/plugin-delete.png)、[手机删除](audit/screenshots/1.6.2/plugin-delete-mobile.png)、[成就馆](audit/screenshots/1.6.2/plugin-portfolio.png)、[悬赏表单](audit/screenshots/1.6.2/plugin-bounty.png)、[成长记录](audit/screenshots/1.6.2/plugin-growth.png)、[路线设置](audit/screenshots/1.6.2/plugin-route.png)。

全量35组浏览器回归通过；最终阴影和悬赏布局补修后，重新运行相关10组（插件/独立预览的controls、执行、媒体、成就馆和交互样式），累计覆盖当前35组的1254项断言，其中controls双宿主各27项。构建、规则、类型检查和差异空白检查通过。数量及范围见[回归汇总](audit/1.6.2/regression-results.json)，安装包10个文件、CRC和工作区字节一致性见[包校验](audit/1.6.2/package-validation.json)。测试采用隔离的内存Vault与IndexedDB，未访问孩子的真实记录；Obsidian与Android真机未手工验收。

[PRD第17章](PRD_Youth_Holistic_Growth_System.md)同步删除、数据事务及按钮契约，保留[1.6.1历史PRD](docs/history/PRD_Youth_Holistic_Growth_System_1.6.1.md)。源码入口为`src/runtime/planningControls.js`、共享画布选择/回源/新增逻辑、`src/ui/workbenchControls.css`及`scripts/scope_css.mjs`。设计预览、插件运行时与安装包均由共享源码构建；远程安装包见[1.6.2 Release](https://github.com/zuixianjian/test/releases/tag/1.6.2)。
