# 1.6.14 安装文件完整性与发布检查

安卓BRAT反馈main.js缺失。1.6.12独立main.js重新下载为HTTP200，两个远程ZIP均包含main.js；未取得完整设备日志，不能确定本次设备下载失败原因。

1.6.13新增完整性检查通过tag读取草稿时返回404，因此保持草稿未公开。1.6.14改用上传步骤输出的Release ID读取草稿，然后核对7个资产的文件名、上传状态、字节数和本次manifest，成功后才公开。修复本地平铺与安卓别名ZIP未随版本更新的问题，三个包都与本次构建逐文件一致。

更正先前发布时序判断：softprops/action-gh-release当前版本已内置普通Release上传后发布机制，不能将原配置draft:false认定为先公开再上传。本版补加独立完整性检查，未宣称已在安卓设备定位或解决全部下载故障。

只构建、打包及核对发布完整性，未运行本地业务回归。完整包覆盖程序文件即可，保留data.json和成长数据。

依据：[发布Action草稿行为及输出ID](https://github.com/softprops/action-gh-release#outputs)、[BRAT下载实现](https://github.com/TfTHacker/obsidian42-brat/blob/main/src/features/githubUtils.ts)。

[1.6.14安装包](https://github.com/zuixianjian/test/releases/tag/1.6.14)。
