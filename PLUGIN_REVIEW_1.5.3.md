# 1.5.3 · 模块联动与数据闭环修复

日期：2026-12-02。基于1.5.2执行跨模块检查，发现并修复7处实际断点：跨日活动归错随记、已核准悬赏在原到期日重复显示、执行页换证据未使旧家长确认失效、成果归档使用改名后的规划名称、历史摘要使用当前标准、打开中的历史列表搜不到新发现，以及感受随记遗漏周回看。

完整复现、严重级别、源码位置和14条联动检查矩阵见[检查报告](audit/1.5.3/REVIEW.md)。新契约见[PRD第13章](PRD_Youth_Holistic_Growth_System.md)，上一版见[1.5.2 PRD](docs/history/PRD_Youth_Holistic_Growth_System_1.5.2.md)。

新增插件和独立预览联动专项各23项，贯穿验收 → 日历/随记 → 成果/收藏 → 暂停恢复 → 删除源节点 → 原件合集 → 完整Vault重启/IndexedDB刷新。原有专项覆盖问道本人反馈、家庭约定及双方修复确认、模板复用、批量排期、独立账本、模块删除恢复和媒体写入。完整31组、1101项浏览器断言通过，构建、纯规则和类型检查通过，见[最终汇总](audit/1.5.3/regression-results.json)。

两个环境实际生成的合集均由独立Python ZIP读取器检查CRC、3项准确选择范围、来源ID、原始标题、后续发现快照、原件字节、Markdown媒体链接及未选随记排除，见[导出校验](audit/1.5.3/export-validation.json)。本地安装包含10个实际文件，CRC、版本及全部文件与工作区字节一致性通过，见[安装包校验](audit/1.5.3/package-validation.json)。

本版保持schemaVersion 3，不重写已有历史，不推测缺失快照或原件。源码调整在`src/core/domain.mjs`、`src/core/growth.mjs`、`src/runtime/closedLoopRuntime.js`、`src/runtime/closedLoopWorkflows.js`和`src/runtime/historyManagement.js`，共享生成至插件与设计HTML。未在Obsidian/Android真机中手工验收。

安装包见[1.5.3 Release](https://github.com/zuixianjian/test/releases/tag/1.5.3)，版本与产物以实际发布为准。
