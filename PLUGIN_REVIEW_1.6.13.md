# 1.6.13 BRAT安装与发布完整性

用户反馈安卓设备通过BRAT安装zuixianjian/test时提示main.js缺失。重新获取1.6.12独立main.js返回HTTP200，长度1,865,843字节；先前下载的两个远程ZIP均含该文件。BRAT官方源码对资产不存在和下载失败都会返回null并提示main.js缺失，未取得完整设备日志，不能认定具体网络原因。

发现并修复两项交付风险：原Release先公开再上传文件，存在安装碰到半成品的窗口；本地package-android仅生成带版本号ZIP，平铺包和android别名仍停留1.0.14。本版改为草稿上传，全部7个资产名称、状态、字节数及manifest匹配后再公开；本地同时刷新三个ZIP及哈希。README中的旧1.6.1安装提示改为最新Release和清晰目录结构。

业务功能不变，PRD第27章同步记录发布门槛和数据保留边界。只构建、打包并核对发布文件，未运行本地回归，未在用户安卓设备确认安装结果。

BRAT行为依据：[安装说明](https://github.com/TfTHacker/obsidian42-brat/blob/main/BRAT-DEVELOPER-GUIDE.md)、[资产下载源码](https://github.com/TfTHacker/obsidian42-brat/blob/main/src/features/githubUtils.ts)、[缺失提示源码](https://github.com/TfTHacker/obsidian42-brat/blob/main/src/features/BetaPlugins.ts)。

[1.6.13安装包](https://github.com/zuixianjian/test/releases/tag/1.6.13)。

更正（1.6.14）：进一步查阅发布Action官方实现，普通Release已内置上传后发布，本文“先公开再上传”的判断不准确。1.6.13新增检查器通过tag查询草稿返回404，实际未公开，后续使用上传步骤返回的ID定位草稿。安卓端原始报错原因仍待设备日志确认。
