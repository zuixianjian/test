# 1.6.1 · 缩小导航地图并放到右下角

日期：2026-12-02。规划与项目脑图的原导航区约316px宽，地图与按钮并排，规划页统一抬高128px。本版改为常规180px、手机156px宽的紧凑窗口，右下边距通常14px；只有与底部导航实际重叠时才向上避让。展开时使用窗口标题栏收起，收起后保留44px地图按钮，减少重复占位。

地图沿用原有纸色窗体、描边、阴影和图标，保留系统安全区域。内部220×130坐标系、实际节点投影及屏幕矩阵换算保持，窗口尺寸不随画布缩放变化；标题栏收起按钮保留扩大命中范围，关闭后焦点返回可见按钮。

验证覆盖插件及独立预览的1366/768/390px规划与项目地图、底栏避让、真实鼠标点击/拖动、触控拖动/轻触、键盘移动、手势取消、空项目、项目切换及完整保存恢复。另运行两组画布手势与移动端回归，构建、纯规则和类型检查通过。本次5组定向浏览器回归、225项断言全部通过，未重复全量33组，结果见[回归汇总](audit/1.6.1/regression-results.json)，布局矩形见[插件](audit/1.6.1/plugin-geometry.json)和[独立预览](audit/1.6.1/design-geometry.json)。

实际效果：[桌面规划地图](audit/screenshots/1.6.1/plugin-planning-1366.png)、[手机规划地图](audit/screenshots/1.6.1/plugin-planning-390.png)、[手机脑图地图](audit/screenshots/1.6.1/plugin-project-390.png)。同目录保留平板和独立设计预览截图。规则已同步至[PRD第16章](PRD_Youth_Holistic_Growth_System.md)，旧契约保存在[1.6.0 PRD](docs/history/PRD_Youth_Holistic_Growth_System_1.6.0.md)。

安装包版本、10个实际文件、CRC和工作区字节一致性见[安装包校验](audit/1.6.1/package-validation.json)，远程包见[1.6.1 Release](https://github.com/zuixianjian/test/releases/tag/1.6.1)。实现入口为`src/ui/closedLoop.css`和`src/runtime/canvasNavigation.js`，设计HTML与插件由同一源码生成。没有数据迁移；本轮使用隔离Chrome环境，未在Obsidian/Android真机中手工验收。
