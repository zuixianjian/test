# 终身岛民 · Obsidian 成长工作台

当前版本 **2.4.27**。成就馆以时间线展示带照片的小卡片，标题区使用纯色纸面。亲子信箱修复回信归档、旧悬赏核验和中断发信恢复。邮件中继 1.2.0 在服务器上保存发信回执，同一封邮件重试可复用回执。自建服务的更新方式见 [邮件中继说明](deploy/mail-relay/README.md)。

在「更多 → 背景设置」，或 Obsidian 的终身岛民插件设置中打开「页面背景」。可为全屏首页、沙盘、脑图、场馆和全屏画图设置背景，也可一键应用整套插画。退出全屏时显示原有纸色，重新全屏时恢复选好的背景。窗口式执行工位、亲子信箱、指标工具和其他弹窗采用各自的阅读底色。标题、提示、日期和卡片使用深色文字与局部浅色底。[插画总览与页面对应表](assets/wallpapers/README.md)

随记、观察、周回看、成就等记录入口支持添加画板。打卡节点可在规划里选择文字、照片、视频、音频、画图或无需附件。选择画图时，保存一份原生画板才能通过该项验收。

Android 上选中画笔后可单指书写，双指缩放或移动画布，也可以切换到手形工具单指平移。在只读画布上轻点笔记卡片可查看正文，点「返回画板」回到原来的缩放和位置。

画图时切换到「选择」，点中图片、文字、便签、笔记卡片或图形，可拖动蓝框上的控制点，也可点选中工具栏的「大小」输入宽高。拖动直线或箭头的端点可调整长度和方向，独立线条也可直接输入长度。连接线的长度随所连图形的位置变化。

画板右上角的「全屏」可铺满 Obsidian 窗口。「退出全屏」回到原画板大小，继续编辑同一张画。全屏时可直接保存或返回记录。

在打卡或其他记录中点「画图」，当前表单内打开 Infinite Whiteboard 的工具栏和画布。点「保存到打卡」或「保存到记录」关联知识库 `成长档案/attachments/日期/` 内的原生 `.board` 文件，随后回到原表单。「返回」也保留原表单的填写内容，已画的内容可在源文件中找回。打卡附件、历史详情和成长档案笔记提供只读画布。要再编辑，请在 Obsidian 文件列表中打开同一个源文件。2.4.10 生成的 PNG 仍可按图片查看。编辑器、文档格式和渲染来自 [Infinite Whiteboard 0.5.0](https://github.com/wuenhao/obsidian-infinite-whiteboard/tree/9a8682f3f1c31093f659c5e56a313c664356f567)（贤思齐，MIT）。

2.3.3统一脑图规划打卡的本地计划日限制。计划日过后不可补卡或新增尝试。说明与验证范围见[过期打卡交付记录](PLUGIN_REVIEW_2.3.3.md)。

2.3.2将项目列表右侧操作改为小图标按钮，桌面/平板两列紧凑排列，窄屏自动换行，解决按钮过大和超出项目行的问题。图标保留名称提示、无障碍名称及原有操作，简单页面的“更多操作”弹窗保留文字。说明与验证见[项目图标按钮交付记录](PLUGIN_REVIEW_2.3.2.md)。

2.3.1将脑图折叠卡片改为20px加粗标题并自动换行，移除卡片右侧的折叠/展开按钮，改为双击标题操作，支持平板连续轻触两次。拖动标题仍移动卡片，双指手势不触发折叠。说明与验证见[折叠标题交付记录](PLUGIN_REVIEW_2.3.1.md)。

1.6.15补齐周回看、日期记录、独立专注笔记和根笔记索引，记录变化后刷新成就馆；对照原版小岛皮肤统一新增页面基础样式。该次完整检查和未闭合边界见 [跨模块与UI检查](audit/1.6.15/REVIEW.md)。

产品契约见 [PRD](PRD_Youth_Holistic_Growth_System.md)第28章，此前交付见 [1.6.15 交付记录](PLUGIN_REVIEW_1.6.15.md)，成就馆简化见 [1.6.9 交付记录](PLUGIN_REVIEW_1.6.9.md)，打卡入口见 [1.6.8 交付记录](PLUGIN_REVIEW_1.6.8.md)，紧凑任务布局见 [1.6.7 交付记录](PLUGIN_REVIEW_1.6.7.md)，沉浸模式移除见 [1.6.6 交付记录](PLUGIN_REVIEW_1.6.6.md)，关闭按钮见 [1.6.5 交付记录](PLUGIN_REVIEW_1.6.5.md)，悬赏弹窗见 [1.6.4 交付记录](PLUGIN_REVIEW_1.6.4.md)，项目模块见 [1.6.3 交付记录](PLUGIN_REVIEW_1.6.3.md)，节点删除与按钮材质见 [1.6.2 交付记录](PLUGIN_REVIEW_1.6.2.md)，紧凑导航见 [1.6.1 交付记录](PLUGIN_REVIEW_1.6.1.md)，个人原则见 [1.6.0 交付记录](PLUGIN_REVIEW_1.6.0.md)。此前检查结论见[模块联动检查](audit/1.5.3/REVIEW.md)，交付见 [1.5.3 交付记录](PLUGIN_REVIEW_1.5.3.md)。交互设计见 [高保真设计预览](high_fidelity_ui_preview.html)，按钮风格见 [1.5.2 交付记录](PLUGIN_REVIEW_1.5.2.md)，删除恢复规则见 [1.5.1 交付记录](PLUGIN_REVIEW_1.5.1.md)，成就馆重构见 [1.5.0 交付记录](PLUGIN_REVIEW_1.5.0.md)。此前改进见 [1.4.0 批量管理](PLUGIN_REVIEW_1.4.0.md)和[1.3.0 成长回看](PLUGIN_REVIEW_1.3.0.md)。原始问题证据保留在 [审查报告](audit/PRD_DESIGN_PLUGIN_CLOSED_LOOP_AUDIT.md)。

1.1.1补丁统一规划/脑图缩放与手势，修复线路不可点击、缺失默认样式、设置面板缩放裁切及反转依赖不同步。路线按节点边界绕行，样式和方向可以保存、撤销和恢复；说明见[画布修复记录](PLUGIN_REVIEW_1.1.1.md)。新增`npm.cmd run test:canvas`和`npm.cmd run test:canvas:design`，通过原生鼠标/滚轮/触控事件验证。

1.1.2将缩放范围统一为12%～300%，按帧合并归一化滚轮事件；规划及每个项目分别保存位置与比例。线路标签在低缩放时保持可读；从🔗手柄拖向目标节点会显示虚线和目标描边，松手创建关联，Esc或拖到空白取消。两次点击手柄仍可使用。参考实现对照、数据落点和验证范围见[1.1.2交付记录](PLUGIN_REVIEW_1.1.2.md)。

1.1.3移除脑图工具栏“原生Canvas”、甘特项目行的Canvas打开/导入按钮及对应插件命令与接口。后台同步只导出节点JSON和项目Markdown，已有`.canvas`文件保留。说明见[1.1.3交付记录](PLUGIN_REVIEW_1.1.3.md)。

1.1.4将导航地图调整为220×130的真实节点缩略图，与地图按钮并排显示。点击或轻触定位，拖动红色视口框漫游；拖动期间投影固定，松手不重复居中。支持外层缩放、触屏和SVG留白换算，展开状态按规划页和项目独立保存。说明见[导航实现对照](PLUGIN_REVIEW_1.1.4.md)。

1.1.5按Obsidian实际宿主约束修复：写入使用校验后的待提交档案、有效备份和覆盖写，不再依赖覆盖重命名；可恢复旧版失败保存留下的较新pending。根节点使用宿主的`data-ignore-swipe`边界，保留内部滚动与显式侧栏按钮。线路扩展真实SVG命中范围，选择可通行的卡片边界端口；完全重叠时提示受阻，方向选择保持幂等，包含层级与任务前置分开。说明见[Android问题复查](PLUGIN_REVIEW_1.1.5.md)。

1.1.6将通用长表单改为六类规划卡：目标指标、实训时长、习惯清单、复盘行动、自定义字段和文本便签各自突出重点；计划和交付设置默认收起。规划编辑、成果验收、复盘派生、阅读留痕仍使用原有领域事务，未引入虚构执行数据。说明与截图见[节点卡片修复记录](PLUGIN_REVIEW_1.1.6.md)。

1.1.7将新增节点的默认计划日限制在项目周期内，首页执行队列包括未完成的过去实例；待前置卡片可回到原节点查看规划。恢复前台、跨日和返回日视图会刷新队列，真实空态显示下一项未来计划或加入执行任务的说明。记录按计划实例匹配，补做不误完成同节点的今日实例。说明与可见性验证见[首页执行卡片修复记录](PLUGIN_REVIEW_1.1.7.md)。

1.1.8按用户要求将今日队列收敛为严格的今日计划实例，数量统计使用同一日期规则。五类首页卡片从简化通用布局恢复为设计图中的专属分区、徽标和操作栏；逾期任务仍可通过周/月详情进入实际执行。说明与截图见[今日待办设计对齐记录](PLUGIN_REVIEW_1.1.8.md)。

1.1.9新增节点弹窗一次只展示当前类型的录入卡片。各类型可维护真实规划字段；顶部类型栏和底部添加按钮固定，长表单独立滚动。录入草稿、校验、键盘操作、真实新增及任务投影见[新增节点交互记录](PLUGIN_REVIEW_1.1.9.md)。

1.2.0移除规划节点的执行/验收/阅读打卡控件；执行展示打开时的只读规划标准，实际复盘独立保存，回到规划才能派生后续计划。悬赏按发布、揭榜、核准分区；媒体统一支持选择照片/视频、拍照和拍视频，并等待原件写完再保存关闭。验证与Android宿主限制见[规划与执行及媒体入口交付记录](PLUGIN_REVIEW_1.2.0.md)。

1.2.1为音频任务补充系统录制请求，执行页只显示录音选择与录制，不混入拍照/视频按钮。补全Android常见录音文件的空MIME类型，实际音频完成校验与回放继续使用原有记录和附件事务。验证范围及宿主限制见[音频打卡交付记录](PLUGIN_REVIEW_1.2.1.md)。

1.2.2复查与修复见[逐项审查报告](audit/1.2.2/REVIEW.md)，[按钮清单](audit/1.2.2/CONTROLS.md)、[字段清单](audit/1.2.2/FIELDS.md)与[文件矩阵](audit/1.2.2/FILES.md)。完整规划和原始执行标准导出到笔记；同名场馆使用独立分类，折叠/跟随/布局偏好可恢复。数据目录需关闭工作台后显式应用，不把当前数据自动写入其他目录。

1.2.3统一默认网格线，覆盖原有自动场景图、脑图点阵和执行白底。共享背景规则同时应用于设计图和插件，并在实际档案恢复后重新应用。验证及截图见[默认背景交付记录](PLUGIN_REVIEW_1.2.3.md)。

1.2.4将“设置上下级”明确转换为包含关系，子级跟随只沿包含/派生逐级移动，前置和普通关联不联动；“仅反转线路方向”保留原关系类别。路线弹窗及工作台统一列表同时更新设计图和插件，选择继续使用原有数据与事务。问题原因、截图及验证见[脑图交互修复记录](PLUGIN_REVIEW_1.2.4.md)。

执行中心的日/周/月从同一调度结果读取任务。规划场馆使用项目甘特与结构化脑图；实训、习惯、复盘、目标及自定义表单按各自标准校验。验收记录连接源节点、真实附件、项目进度、随记和成果。悬赏需要家长寄语及核验，生活高光保存照片或视频原件，亲子公约保存真实姓名、条款与签署版本。

藏金屋只记录独立收支。经典指引来自本地参考语料。组件画板是设计样例；没有采集的能力评分、运动热量和智能识别结果不作为用户事实展示。

## 开发与验证

```powershell
npm.cmd install
npm.cmd run build
npm.cmd run typecheck
npm.cmd test
npm.cmd run test:browser
npm.cmd run test:design
npm.cmd run test:canvas
npm.cmd run test:canvas:design
npm.cmd run test:navigation
npm.cmd run test:navigation:design
npm.cmd run test:mobile
npm.cmd run test:cards
npm.cmd run test:cards:design
npm.cmd run test:execution
npm.cmd run test:execution:design
npm.cmd run test:creator
npm.cmd run test:creator:design
npm.cmd run test:phase-media
npm.cmd run test:phase-media:design
npm.cmd run test:background
npm.cmd run test:background:design
npm.cmd run test:polish
npm.cmd run test:polish:design
npm.cmd run test:growth
npm.cmd run test:growth:design
npm.cmd run test:batch
npm.cmd run test:batch:design
npm.cmd run test:portfolio
npm.cmd run test:portfolio:design
npm.cmd run test:modules
npm.cmd run test:modules:design
npm.cmd run test:linkage
npm.cmd run test:linkage:design
npm.cmd run test:principles
npm.cmd run test:principles:design
npm.cmd run test:closure
npm.cmd run test:closure:design
npm.cmd run audit:closure
# 一次运行全部浏览器场景，可替代上方各项浏览器命令
npm.cmd run test:projects
npm.cmd run test:projects:design
npm.cmd run test:controls
npm.cmd run test:controls:design
npm.cmd run test:browser:all
npm.cmd run package-android
```

浏览器测试默认使用 Windows Chrome，可通过 `CHROME_PATH` 指定浏览器可执行文件。它运行实际提取后的插件代码和内存 Vault 适配器；独立设计测试打开实际HTML并使用独立IndexedDB。浏览器验证不能替代 Obsidian 与 Android 真机验收。

新增成长契约及已实现/后续范围见PRD第7～9章；批量和历史管理见第10章。每页20条，单次导出最多500条/100MB。绘画、语音转写、独立亲子账号和私密内容权限尚未实现，不提供教育效果或品德评分承诺。

## 维护入口

| 文件 | 用途 |
| --- | --- |
| `src/core/principles.mjs` / `src/runtime/personalPrinciples.js` / `src/ui/personalPrinciples.css` | 三纲八目生活引导、孩子自己的原则与版本、经历来源、显式行动、回源和旧笔记保留 |
| `src/core/modules.mjs` / `src/runtime/moduleManagement.js` / `src/ui/moduleManagement.css` | 自定义模块删除、恢复、原始资料保留及与原有工作台一致的管理控件 |
| `src/core/portfolio.mjs` / `src/runtime/achievementPortfolio.js` | 成长收藏、真实来源快照、个人理解、兴趣足迹、后来的发现及整理撤销 |
| `src/ui/achievementPortfolio.css` / `portfolioHighlight.html` / `portfolioDetail.html` | 收藏馆、轻量录入、原始详情和手机/平板布局 |
| `src/core/batch.mjs` / `src/core/exportZip.mjs` | 模板字段边界、未来分段排期、历史索引筛选和标准ZIP格式 |
| `src/runtime/batchPlanning.js` / `src/runtime/historyManagement.js` | 模板库、批量预览/提交/撤销、历史跨页选择与原件合集 |
| `src/ui/batchManagement.css` | 选择工具、附件列表、高级筛选和窄屏管理布局 |
| `src/core/growth.mjs` / `src/runtime/childGrowth.js` | 儿童轻量记录、真实尝试、成长观察、想法变化与周回看 |
| `src/runtime/childJournal.js` / `src/runtime/childFamily.js` | 选日随记、完整版本、本人困惑反馈、双向约定与修复 |
| `src/ui/childGrowth.css` | 新成长界面的响应式布局、焦点与触控尺寸 |
| `src/core/domain.mjs` | 无DOM依赖的节点、实例、依赖、进度与验收规则 |
| `src/core/canvas.mjs` / `src/runtime/canvasInteractions.js` | 共用缩放/手势、避障线路、线路设置事务及节点排布 |
| `src/runtime/canvasNavigation.js` | 缓存地图投影、视口导航、按帧更新、折叠状态及触控 |
| `src/runtime/nodeCards.js` / `src/ui/nodeCards.css` | 六类规划节点的共享渲染、卡片分区、类型色和编辑摘要同步 |
| `src/runtime/homeExecutionQueue.js` | 首页执行队列、空态、轮播恢复、跨日刷新与前置导航 |
| `src/runtime/nodeCreator.js` / `src/ui/nodeCreator.html` / `src/ui/nodeCreator.css` | 单卡片新增弹窗、类型草稿、校验和真实新增事务 |
| `src/runtime/planningBoundary.js` | 执行标准快照、规划编辑边界、实际复盘后续规划 |
| `src/runtime/closedLoopIntegrity.js` | 跨模块边界、项目周期、统一新增入口、场馆与呈现偏好、完整成果导出 |
| `src/runtime/pageBackground.js` / `src/ui/pageBackground.css` | 页面背景统一回退、配置继承、实际项目/任务场馆及重载恢复 |
| `src/ui/routeSettings.html` / `src/ui/routeSettings.css` | 路线弹窗分区、长名称换行、固定头尾与可滚动内容 |
| `src/runtime/selectControls.js` / `src/ui/selectControls.css` | 工作台统一列表、上下展开、多选草稿与原生数据事件接口 |
| `src/runtime/mediaPicker.js` | 系统选择/拍摄入口、原件写入、来源绑定与关闭等待 |
| `src/runtime/bountyDialog.js` / `src/ui/bountyDialog.html` / `src/ui/phaseMedia.css` | 悬赏分阶段弹窗、状态与响应式媒体入口 |
| `src/runtime/closedLoopRuntime.js` | 领域状态、规划编辑、同源任务与统计投影 |
| `src/runtime/closedLoopWorkflows.js` | 执行草稿、原件、成果与复盘派生 |
| `src/runtime/closedLoopModules.js` | 悬赏、公约、随记、真实导出、Canvas边界与设计适配器 |
| `src/types/domain.ts` | schemaVersion 3数据契约；旧models接口仅用于兼容 |
| `src/storage/VaultStorageAdapter.ts` | 串行完整提交、备份、领域投影、附件与Markdown |
| `src/storage/MarkdownExport.ts` | 六类规划字段、实际结果/标准快照及当前公约的笔记格式 |
| `src/ui/closedLoop.css` | 共享表单、规划和弹窗样式 |
| `high_fidelity_ui_preview.html` | 原始视觉与共享规则生成块，浏览器可直接打开 |
| `scripts/sync_product_design.mjs` | 将共享规则与样式写入设计HTML |
| `scripts/extract_from_prototype.mjs` | 提取模板、隔离CSS并封装运行时 |

修改共享规则后运行build。`prototypeScript.ts`、`template.ts`、`styles.css`和`main.js`是生成文件，不应单独修改它们来实现业务规则。

## 安装

从[最新Release](https://github.com/zuixianjian/test/releases/latest)下载附件。BRAT仓库填写`zuixianjian/test`，由BRAT下载Release中的`manifest.json`、`main.js`和`styles.css`；如自动更新失败，可在BRAT指定完整发布的版本重新安装。

手动安装选择带版本号的`youth-holistic-growth-island-版本号.zip`，把其中整个`youth-holistic-growth-island`文件夹复制到知识库的`.obsidian/plugins/`。不带版本号的`youth-holistic-growth-island.zip`是平铺包，其内容直接放到`.obsidian/plugins/youth-holistic-growth-island/`。不要重复嵌套同名文件夹。最终应为：

```text
.obsidian/plugins/youth-holistic-growth-island/
  manifest.json
  main.js
  styles.css
  versions.json
  assets/
```

安卓端BRAT提示main.js缺失时，也可能是独立资产未下载成功。可重试指定版本安装，或用上述完整包覆盖程序文件；保留原有`data.json`、成长档案及其他用户数据。然后完全关闭并重新打开Obsidian，到插件设置核对版本。每次本地打包还会同步生成`release/youth-holistic-growth-island-android.zip`文件夹包，与带版本号的包内容一致。

发布需推送与manifest一致的数字标签，单独推送master不会产生BRAT更新。工作流在草稿中上传并核对全部资产，完成后才公开。发布状态以Release页面的实际附件为准。

通过侧栏指南针或命令打开。设置中可指定数据子目录、默认执行/规划视图以及是否随Obsidian启动。

## 数据与互操作

`00_Island_Core/domain_state.json`是schemaVersion 3完整提交，包含节点、记录、边及其他模块状态；`.previous.json`保留上一版。项目与节点JSON按storageRevision导出，同版本外部修改可导入；过期导出不会覆盖较新的完整提交。损坏的主档案会暂停自动写入。会话快照与页面HTML不作为事实来源。

脑图节点、线路和视口保存在插件的领域JSON中，项目Markdown直接由结构化节点及执行记录生成。独立HTML预览使用自己的浏览器数据，和Obsidian仓库互不混用。

启用笔记导出后，`00_Island_Core/notes_index.md`列出实际项目、日记及公约文件，JSON索引同时记录节点与记录ID。`family_pact.md`跟随当前签署版本；`personal_code.md`手写内容保留。项目改名保留已知旧文件并链接当前笔记。Markdown与其他模块JSON均为投影；受支持的项目/节点JSON编辑需保持稳定ID、依赖及边一致，不提供自动语义冲突合并。

1.0.15的PRD与测试留在`docs/history/`供追溯，不能当作当前验收契约。当前没有自动语义冲突合并、传感器采集或AI识别能力。
