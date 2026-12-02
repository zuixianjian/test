# 1.6.0 · 个人原则、三纲八目与真实经历联动

日期：2026-12-02。个人行为规范原来重复展示家庭共同条款，本版将其改为孩子自主维护的“我的原则”，保留原入口与旧手写笔记。家庭共同约定仍在独立界面确认，不把个人想法当作双方已经同意的条款。

## 实际交付

- 三纲领与八目采用明确标注的现代生活解释，原典资料可查阅；八目为可选择的思考角度，不是八级打卡或道德评分。
- 原则保存本人理解、原因、疑问和来源。修改保留之前版本；关闭保留草稿，过期编辑拒绝覆盖，提供显式重载；可以收起和同ID恢复。
- 观察、随记、执行历史及成长收藏可直接提炼原则；来源可搜索、分页选择及解除，最多20条。原来源不可用时保留当时名称与ID并明确说明。
- 孩子自愿安排的小行动使用原有Project、custom节点、调度器及CheckinRecord；重复请求幂等，行动绑定当时原则版本。项目暂停恢复、节点删除后，原记录和双向回源保持。
- 周回看、历史搜索、成长收藏、精确选择导出及Markdown索引共用来源ID；完整Vault重启和独立HTML刷新保存原则版本、行动、事实与收藏。
- 页面、弹窗和按钮复用现有纸色工作台、金色标题栏与浮雕样式。1366/768/390px布局、390px导航和真实点击通过；选填字段收起，保存入口可见。

规则及文化解释见[PRD第14章](PRD_Youth_Holistic_Growth_System.md)，前版契约见[1.5.3 PRD](docs/history/PRD_Youth_Holistic_Growth_System_1.5.3.md)。文化引用来自[教育局《大学》节录与讨论资料](https://www.edb.gov.hk/attachment/tc/curriculum-development/kla/chi-edu/resources/secondary-edu/lang/culture/B001.pdf)；儿童化解释属于产品设计，不声称是唯一释义或已经验证教育效果。

## 联动验收

新增插件38项、独立预览37项。完整33组浏览器套件、1176项断言全部通过；最终字段校验和收起提示调整另经双环境原则专项复查，构建、纯规则和类型检查通过。结果见[回归汇总](audit/1.6.0/regression-results.json)、[插件专项](audit/principles-validation-1.6.0.json)和[独立预览专项](audit/principles-design-validation-1.6.0.json)。纯规则额外检查原子校验、指纹冲突、不可用来源、历史理解版本、旧版本行动拦截、重复请求及共享历史/周来源。

独立ZIP读取器检查只选一条原则时的CRC、当前理解、版本、来源/行动ID和未选原始记录排除，见[导出验证](audit/1.6.0/export-validation.json)。安装包含10个实际文件，版本、CRC及全部文件与工作区字节一致性见[安装包验证](audit/1.6.0/package-validation.json)。

截图：[手机页面](audit/screenshots/1.6.0/plugin-390.png)、[手机编辑器](audit/screenshots/1.6.0/plugin-editor.png)、[平板页面](audit/screenshots/1.6.0/plugin-768.png)、[桌面页面](audit/screenshots/1.6.0/plugin-1366.png)。同目录保留独立预览对应截图。

## 交付边界

邮件作为亲子协作主通道的方向已写入PRD第15章；插件内书信还是实际邮箱、具体邮箱服务尚待明确，**当前没有实现邮件收发**。现有家庭约定继续是本机共同确认，不冒充远程家长核验。成长故事编辑器、作品前后对照与真正的私密访问控制也不计为本次交付。

外层schemaVersion继续为3，growth增补principles与principleDraft，不自动把旧家庭条款或手写笔记迁移为孩子观点。收起原则只整理原则本身，相关行动的暂停/结束仍在原规划中管理。

本轮使用Chrome、隔离内存Vault、独立IndexedDB和合成数据，未操作用户真实知识库；Obsidian/Android真机尚未手工验收。安装包见[1.6.0 Release](https://github.com/zuixianjian/test/releases/tag/1.6.0)。
