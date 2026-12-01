# 1.5.0 · 成就馆重构为我的成长收藏

日期：2026-12-01。产品契约见[PRD第11章](PRD_Youth_Holistic_Growth_System.md)，旧契约归档到[1.4.0 PRD](docs/history/PRD_Youth_Holistic_Growth_System_1.4.0.md)。发布标签为`1.5.0`，远程结果以[Release页面](https://github.com/zuixianjian/test/releases/tag/1.5.0)为准。

## 改了什么，为什么

旧界面按“项目养成/偶然成就”组织，主要操作围绕通关、荣誉和证明材料。新版让孩子主动挑选想留下的经历，并为这些经历写下自己的理解；学习方法、生活本领、兴趣练习和真实尝试都可以形成收藏。

| 变化 | 实际行为 |
| --- | --- |
| 六个生活主题 | 学习与方法、生活与自立、兴趣与创造、运动与健康、相处与责任、探索与发现；旧未知类别可暂未分类 |
| 本人选择收藏理由 | 我做到了、我有进步、我愿意尝试、我有新发现、值得记住；与验收状态独立 |
| 轻量录入 | 名称加一句话或一份照片/视频/录音即可；直接录音支持音乐、朗读、口述等经历；意义、兴趣和见证信息选填 |
| 从已有记录收藏 | 先预览已有观察、执行/尝试或随记，保留源ID和当时完整快照；同来源重复选择不生成重复收藏 |
| 自己的理解 | 可写意义和兴趣名字，修改保留旧理解；自己录入的小事可更正文字/日期并保留完整旧版本 |
| 兴趣足迹 | 只按本人填写的兴趣名称归集实际经历；不推断天赋、不制造兴趣等级，也不要求每日坚持 |
| 后来的发现 | 追加本人回看和下一步，保留当时的话；无真实回看时保持空态 |
| 查找与整理 | 搜索正文/意义/兴趣/后来发现，组合主题/理由/常看/日期；12项一页，主动选择后可批量整理、撤销和导出 |
| 原有事实保留 | 旧成果/生活记录原ID和原件不变；收藏尝试不能把它变成达标，整理不能改写执行结果 |

小学低年级可以主要用影像/录音；中高年级可自己补写意义和下一步；初中孩子可结合已有观察中的依据、多角度和想法变化回看。这是可自选的使用深度，没有采集生日或自动判断能力。

设计方向参考[EEF对学习计划、监控和评价的建议](https://educationendowmentfoundation.org.uk/education-evidence/teaching-learning-toolkit/Metacognition-and-self-regulation)，以及[UNICEF RITEC关于自主、能力感和身份表达的设计工具](https://www.unicef.org/childrightsandbusiness/workstreams/responsible-technology/online-gaming/ritec-design-toolbox)。将这些原则用于收藏馆属于产品设计推论，实际教育效果需要儿童真实试用验证。

## 闭环与兼容

`ACHIEVEMENT_STATE.portfolio`为schemaVersion=1的增量结构，外层完整档案仍为schemaVersion=3；旧`cultivationItems`/`accidentalItems`保持原结构。来源收藏独立于验收成果，个人注记按稳定命名空间键保存。

来源后来改变或缺失时保留收藏时快照、原件引用和本人理解，并明确来源暂不存在。随记回源会关闭收藏详情后真正打开对应日期，避免弹窗遮挡。更正自录内容与理解先完整校验，失败不会只改一半。批量整理需预览，内容变化后旧预览/撤销不能覆盖后续修改；移出来源收藏只移出收藏引用，可撤销，不删除原记录或文件。

临时操作提示归属当前工作台视图，关闭/重启时一并清理，修复旧提示因计时器先结束而残留在新页面上的问题。

完整提交、achievements.json和独立HTML IndexedDB均保存新增字段；开启Markdown导出时生成`06_Achievements_成就馆/my_growth_collection.md`。历史索引及ZIP导出增加从记录收藏，携带本人注记、原始快照、真实验收状态和可选原件，保持500项/100MB边界与选择隔离。

## 验证与交付

- 构建、类型检查及完整性/业务/领域/画布/存储/成长/批量/收藏纯规则测试通过。
- 最终完整浏览器回归：**27组套件、993项断言全部通过**。新增成就馆插件和独立预览各48项，涵盖原生点击、Tab/Esc、实际WAV原件、多附件、更正版本、来源变化/删除、回源、批量撤销、完整重启与IndexedDB刷新。
- 1366px、768px和390px验证卡片可读、无页面横向溢出、首屏可见收藏及录入保存按钮可达；独立HTML的390px使用其已有的无模拟平板框模式。
- 独立Python zipfile校验两份实际收藏ZIP：CRC正常，尝试仍未验收，来源ID/回看内容准确，原件相对链接可达，未选随记未混入。
- 安装包`release/youth-holistic-growth-island-1.5.0.zip`约13.22MB，10个文件与工作区逐字节一致，CRC通过。

证据：[回归汇总](audit/1.5.0/regression-results.json)、[收藏导出校验](audit/1.5.0/collection-export-validation.json)、[安装包校验](audit/1.5.0/package-validation.json)、[插件专项](audit/portfolio-validation-1.5.0.json)、[独立预览专项](audit/portfolio-design-validation-1.5.0.json)。

页面截图使用生成的测试经历：[横屏](audit/screenshots/1.5.0/plugin-1366.png)、[平板](audit/screenshots/1.5.0/plugin-768.png)、[手机](audit/screenshots/1.5.0/plugin-390.png)，不代表用户真实资料。

## 实际边界与后续

测试使用隔离内存Vault、独立IndexedDB和生成的测试媒体，没有读取用户真实知识库。真实Obsidian/Android设备、相册/相机/录音选择器及儿童可用性仍需人工验收；真实WAV验证的是字节和保存链路，不代表已测试物理录音。当前本地共同使用没有独立账号/私密内容隔离。

下一步宜请不同学段孩子完成“留一页、找一页、说说有什么变化”三个任务，观察独立完成率、输入负担、表达尝试是否自在和主动回看意愿。家长见证、作品前后对照、自选展示册可作为后续方向；本版没有自动成长评价、AI总结、语音转写或长期教育效果承诺。
