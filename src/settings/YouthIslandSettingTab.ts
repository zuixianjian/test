import { App, Notice, PluginSettingTab, Setting } from "obsidian";
import type YouthGrowthIslandPlugin from "../main";
import { validateVaultRoot } from "../core/GrowthMetrics";
import { buildParentMailFormatGuide } from "../core/mail.mjs";

export class YouthIslandSettingTab extends PluginSettingTab {
  private plugin: YouthGrowthIslandPlugin;

  constructor(app: App, plugin: YouthGrowthIslandPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  public display(): void {
    const { containerEl } = this;
    containerEl.empty();

    containerEl.createEl("h2", {
      text: "🏝️ 终身岛民 · 青少儿全人成长与自主进化系统",
    });
    containerEl.createEl("p", {
      text: `当前版本 v${this.plugin.manifest.version}。配置本地仓库存储路径、双链笔记生成与启动行为。`,
    });
    new Setting(containerEl)
      .setName("页面背景")
      .setDesc("为页面或场馆选择内置插画、上传图片、恢复默认，或设置全局背景。")
      .addButton(button => button.setButtonText("打开背景设置").onClick(async () => {
        try {
          await this.plugin.activateIslandView();
          const runtime = window as Window & {
            openOriginalSettingsPanel?: (section: string) => void;
            syncBgEditor?: () => void;
          };
          const panel = document.getElementById("modal-bg-settings");
          if (!runtime.openOriginalSettingsPanel || !panel) {
            new Notice("请先打开成长工作台并读取成长档案。");
            return;
          }
          const settings = (this.app as App & { setting?: { close(): void } }).setting;
          settings?.close();
          if (!panel.getClientRects().length) runtime.openOriginalSettingsPanel("bg");
          else runtime.syncBgEditor?.();
        } catch (error) {
          new Notice("无法打开背景设置：" + String(error instanceof Error ? error.message : error));
        }
      }));
    const status = this.plugin.vaultStorage.getSaveStatus();
    let pendingRoot = this.plugin.settings.vaultRootFolder;
    new Setting(containerEl)
      .setName("成长数据保存状态")
      .setDesc(status.error ? `保存未完成：${status.error}` : status.exportError ? `成长档案已保存，导出待重试：${status.exportError}` : status.lastSavedAt ? `最近保存：${new Date(status.lastSavedAt).toLocaleString()}` : "打开成长工作台后开始保存。")
      .addButton(button => button.setButtonText("立即保存 / 重试").onClick(async () => {
        try {
          const saved = await this.plugin.vaultStorage.syncRuntimeToVault();
          const result = this.plugin.vaultStorage.getSaveStatus();
          new Notice(!saved ? "请先打开成长工作台并成功读取档案。" : result.exportError ? `成长数据已保存，导出待重试：${result.exportError}` : "成长数据已保存。");
        } catch (error) { new Notice(`保存未完成：${error instanceof Error ? error.message : error}`); }
        this.display();
      }));

    new Setting(containerEl)
      .setName("Vault 数据存储根目录")
      .setDesc(
        "默认自动收拢在「成长档案」目录下（无需手动设置），按需创建子目录且不在各模块目录生成冗余 JSON。"
      )
      .addText((text) =>
        text
          .setPlaceholder("默认：成长档案")
          .setValue(this.plugin.settings.vaultRootFolder)
          .onChange(value => { pendingRoot = value; })
      )
      .addButton(button => button.setButtonText("应用目录").onClick(async () => {
        try { validateVaultRoot(pendingRoot); if (await this.plugin.updateStorageRoot(pendingRoot)) this.display(); }
        catch (error) { new Notice(`目录未修改：${error instanceof Error ? error.message : error}`); }
      }));

    new Setting(containerEl)
      .setName("自动同步生成 Obsidian 双链 Markdown 笔记")
      .setDesc(
        "开启后导出完整项目、执行、随记及当前签署公约，并生成笔记索引。已有的个人行为规范手写笔记保留。"
      )
      .addToggle((toggle) =>
        toggle.setValue(this.plugin.settings.autoSyncVaultMarkdown).onChange(async (value) => {
          this.plugin.settings.autoSyncVaultMarkdown = value;
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName("启动 Obsidian 时打开成长工作台")
      .setDesc("关闭后仍可通过侧栏图标或命令打开。")
      .addToggle(toggle => toggle.setValue(this.plugin.settings.openOnStartup).onChange(async value => {
        this.plugin.settings.openOnStartup = value;
        await this.plugin.saveSettings();
      }));

    new Setting(containerEl)
      .setName("默认启动主视口")
      .setDesc("打开终身岛民工作台时默认呈现的主视口（双主视口物理互斥模型）。")
      .addDropdown((dropdown) =>
        dropdown
          .addOption("exec", "⚡ 首页执行中心视图 (Task Execution Center)")
          .addOption("plan", "🧭 海岛规划沙盘视图 (Island Canvas Sandbox)")
          .setValue(this.plugin.settings.defaultStartupView)
          .onChange(async (value: "exec" | "plan") => {
            this.plugin.settings.defaultStartupView = value;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("立即同步本地 Vault 成长档案")
      .setDesc(
        "将核心数据保存到 成长档案/00_Island_Core/domain_state.json，并按需仅对有内容的模块生成干净的双链 Markdown 笔记。"
      )
      .addButton((btn) =>
        btn
          .setButtonText("🔄 立即同步至本地 Vault")
          .setCta()
          .onClick(async () => {
            try {
              await this.plugin.activateIslandView();
              const saved = await this.plugin.vaultStorage.syncRuntimeToVault();
              const result = this.plugin.vaultStorage.getSaveStatus();
              new Notice(!saved ? "成长档案尚未就绪，未写入数据。请先检查读取提示。" : result.exportError ? `成长数据已保存，导出待重试：${result.exportError}` : "已保存完整成长档案及当前启用的导出文件。");
            } catch (error) {
              new Notice("同步未完成：" + String(error instanceof Error ? error.message : error));
            }
          })
      );

    containerEl.createEl("h3", { text: "📮 亲子邮箱 · 自建中继服务器配置" });
    containerEl.createEl("p", {
      text: "桌面端与安卓端统一通过 HTTP/HTTPS 对接你的自建邮件中继服务器（支持真实 SMTP 发信与 IMAP 收信），所有往来家书与悬赏回执同步归档至 Vault 10_FamilyLetters_亲子家书/。未配置或网络异常时绝不假报已发送。",
    });

    const mail = this.plugin.settings.mailRelay;
    new Setting(containerEl)
      .setName("自建邮件中继服务地址 (Relay Base URL)")
      .setDesc("例如：https://mail-relay.example.com （无需末尾斜杠；接口协议见 docs/MAIL_RELAY_PROTOCOL.md）")
      .addText((text) =>
        text
          .setPlaceholder("https://mail-relay.example.com")
          .setValue(mail.relayBaseUrl)
          .onChange(async (value) => {
            mail.relayBaseUrl = value.trim();
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("中继访问令牌 (API Token)")
      .setDesc("用于 Authorization: Bearer <token> 鉴权，保护你的家庭邮箱中继。")
      .addText((text) => {
        text.inputEl.type = "password";
        text
          .setPlaceholder("输入你的自建中继 Bearer Token")
          .setValue(mail.relayApiToken)
          .onChange(async (value) => {
            mail.relayApiToken = value.trim();
            await this.plugin.saveSettings();
          });
      });

    new Setting(containerEl)
      .setName("孩子电子邮箱")
      .setDesc("作为发件人地址与收件过滤条件（例如：kid@example.com）。")
      .addText((text) =>
        text
          .setPlaceholder("kid@example.com")
          .setValue(mail.childEmail)
          .onChange(async (value) => {
            mail.childEmail = value.trim();
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("家长电子邮箱")
      .setDesc("接收孩子来信、悬赏交卷物证与家庭约定协商的家长邮箱。")
      .addText((text) =>
        text
          .setPlaceholder("parent@example.com")
          .setValue(mail.parentEmail)
          .onChange(async (value) => {
            mail.parentEmail = value.trim();
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("亲子称呼（孩子 / 家长）")
      .setDesc("展示在信封和 Markdown 家书档案中的称呼。")
      .addText((text) =>
        text
          .setPlaceholder("孩子称呼，如：小岛民")
          .setValue(mail.childName)
          .onChange(async (value) => {
            mail.childName = value.trim() || "小岛民";
            await this.plugin.saveSettings();
          })
      )
      .addText((text) =>
        text
          .setPlaceholder("家长称呼，如：爸爸妈妈")
          .setValue(mail.parentName)
          .onChange(async (value) => {
            mail.parentName = value.trim() || "爸爸妈妈";
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("自动拉取家长新邮件频率")
      .setDesc("打开工作台期间按设定间隔自动检查收件箱；也可随时在亲子信箱点击「收取新邮件」。")
      .addDropdown((dd) =>
        dd
          .addOption("0", "仅手动收取")
          .addOption("5", "每 5 分钟")
          .addOption("15", "每 15 分钟")
          .addOption("30", "每 30 分钟")
          .setValue(String(mail.autoSyncIntervalMinutes || 0))
          .onChange(async (value) => {
            mail.autoSyncIntervalMinutes = Number(value) || 0;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("测试自建邮件中继连接")
      .setDesc("向 GET /api/health 发送实测请求，验证桌面或移动端网络与鉴权是否正常。")
      .addButton((btn) =>
        btn.setButtonText("🔌 测试中继连接").onClick(async () => {
          btn.setDisabled(true);
          try {
            const res = await this.plugin.mailRelay.testConnection();
            new Notice(res.ok ? `✅ 邮件中继可用：${res.detail}` : `❌ 连接失败：${res.detail}`);
          } finally {
            btn.setDisabled(false);
          }
        })
      );

    new Setting(containerEl)
      .setName("发送家长邮件交互格式手册")
      .setDesc("一键将家风传承、亲子悬赏发榜/验收发奖、日常家书等全部邮件模板发到家长邮箱，方便家长星标收藏随时使用。")
      .addButton((btn) =>
        btn.setButtonText("📘 发送交互格式给家长").onClick(async () => {
          const cfg = this.plugin.mailRelay.getPublicConfig();
          if (!cfg.configured) {
            new Notice("请先填写中继服务地址、孩子邮箱与家长邮箱后再发送。");
            return;
          }
          btn.setDisabled(true);
          try {
            const guide = buildParentMailFormatGuide(cfg);
            const res = await this.plugin.mailRelay.send({
              messageId: `format-guide-${Date.now()}`,
              threadId: `format-guide-thread-${Date.now()}`,
              from: cfg.childEmail,
              to: cfg.parentEmail,
              subject: guide.subject,
              text: guide.body,
              category: guide.category,
              metadata: { action: "format_guide" },
              attachments: [],
            });
            new Notice(res.ok ? `✅ 已将《家长邮件交互格式手册》发往 ${cfg.parentEmail}！` : `❌ 发送失败：${res.error || "请检查中继配置"}`);
          } finally {
            btn.setDisabled(false);
          }
        })
      );
  }
}
