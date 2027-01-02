import { FileView, Notice, Plugin, TFile, WorkspaceLeaf, getLanguage, MarkdownRenderChild, MarkdownRenderer, setIcon } from "obsidian";
import { InFlightAssetRegistry } from "../vendor/infinite-whiteboard/assets/in-flight-asset-registry";
import { buildNoteExcerpt } from "../vendor/infinite-whiteboard/assets/note-excerpt";
import { setHostLocaleReader } from "../vendor/infinite-whiteboard/i18n";
import { emptyBoard } from "../vendor/infinite-whiteboard/model/board";
import { deepClone } from "../vendor/infinite-whiteboard/model/clone";
import { DEFAULT_SETTINGS } from "../vendor/infinite-whiteboard/model/types";
import { serializeBoard } from "../vendor/infinite-whiteboard/persistence/serialization";
import { UnsavedBoardRecovery } from "../vendor/infinite-whiteboard/persistence/unsaved-recovery";
import { InfiniteBoardEditor } from "../vendor/infinite-whiteboard/view/infinite-board-view";
import type { VaultStorageAdapter } from "../storage/VaultStorageAdapter";
import type { YouthIslandPluginSettings } from "../types/models";
import { mountBoardReader } from "./BoardReader";
import { importFromAndroidAlbum, isAndroidAlbumHost } from "../core/AndroidAlbum";

const EDITOR = "youth-island-infinite-board";
const MIME = "application/vnd.infinite-whiteboard+json";

async function pickBoardImages(): Promise<File[]> {
  const files: File[] = [];
  const result = await importFromAndroidAlbum("image", file => { files.push(file); });
  if (result.skipped) new Notice(result.imported ? "已选择照片，其他文件已跳过。" : "没有选到可读取的照片。");
  return files;
}

export function registerCheckinWhiteboard(plugin: Plugin & { vaultStorage: VaultStorageAdapter; settings: YouthIslandPluginSettings; saveSettings(): Promise<void> }): void {
  const { app, vaultStorage } = plugin;
  const win = window as any;
  let embedded: { editor: InfiniteBoardEditor; close: (force?: boolean) => Promise<void> } | undefined;
  const boardHost = {
    manifest: plugin.manifest,
    settings: deepClone(plugin.settings.checkinWhiteboard || DEFAULT_SETTINGS),
    unsavedRecovery: new UnsavedBoardRecovery(),
    inFlightAssets: new InFlightAssetRegistry(),
    saveSettings() {
      plugin.settings.checkinWhiteboard = deepClone(boardHost.settings);
      return plugin.saveSettings();
    },
    refreshOpenViews() {
      for (const leaf of app.workspace.getLeavesOfType(EDITOR)) {
        if (leaf.view instanceof CheckinBoardFileView) leaf.view.editor.refreshPaperAppearance();
      }
      embedded?.editor.refreshPaperAppearance();
    },
    openWelcomeGuide() {}
  };

  class CheckinBoardFileView extends FileView {
    readonly editor: InfiniteBoardEditor;

    constructor(leaf: WorkspaceLeaf) {
      super(leaf);
      this.editor = this.addChild(new InfiniteBoardEditor(app, this.contentEl, boardHost, {
        viewType: EDITOR,
        pickImageFiles: isAndroidAlbumHost() ? pickBoardImages : undefined,
        ownerView: this,
        addHeaderAction: (icon, label, action) => this.addAction(icon, label, action),
        isActiveLeaf: active => active === leaf,
        titleContainer: this.containerEl
      }));
    }

    getViewType(): string { return EDITOR; }
    getIcon(): string { return "pen-tool"; }
    getDisplayText(): string { return this.file?.basename ?? "画板"; }
    getLiveAssetRefs(): readonly string[] { return this.editor.getLiveAssetRefs(); }
    getInFlightAssetRefs(): readonly string[] { return this.editor.getInFlightAssetRefs(); }
    hasActiveAssetOperations(): boolean { return this.editor.hasActiveAssetOperations(); }

    async onLoadFile(file: TFile): Promise<void> {
      await super.onLoadFile(file);
      await this.editor.onLoadFile(file);
    }

    async onUnloadFile(file: TFile): Promise<void> {
      await this.editor.onUnloadFile(file);
      await super.onUnloadFile(file);
    }
  }

  setHostLocaleReader(() => getLanguage?.());
  plugin.registerView(EDITOR, leaf => new CheckinBoardFileView(leaf));
  try { plugin.registerExtensions(["board"], EDITOR); }
  catch (error) {
    // Infinite Whiteboard may already own the extension. Direct file opens can use its editor.
    const existing = (app as typeof app & { viewRegistry?: { getTypeByExtension?: (ext: string) => string } }).viewRegistry?.getTypeByExtension?.("board");
    if (existing !== "infinite-board-view") throw error;
  }
  plugin.registerEvent(app.workspace.on("css-change", () => boardHost.refreshOpenViews()));

  const preview = async (element: HTMLElement, path: string) => {
    const raw = new TextDecoder().decode(await vaultStorage.readAttachment(path));
    return mountBoardReader(element, raw, {
      imageUrl: source => {
        const file = app.vault.getAbstractFileByPath(source);
        return file instanceof TFile ? app.vault.getResourcePath(file) : "";
      },
      note: async source => {
        const file = app.vault.getAbstractFileByPath(source);
        if (!(file instanceof TFile) || file.extension !== "md") return undefined;
        return { title: file.basename, excerpt: buildNoteExcerpt(await app.vault.cachedRead(file)), missing: false };
      },
      renderNote: async (source, content, signal) => {
        const file = app.vault.getAbstractFileByPath(source);
        if (!(file instanceof TFile) || file.extension !== "md") throw new Error("笔记已移动或删除。");
        const markdown = await app.vault.cachedRead(file);
        if (signal.aborted) return;
        const child = new MarkdownRenderChild(content);
        child.load();
        signal.addEventListener("abort", () => child.unload(), { once: true });
        content.replaceChildren();
        await MarkdownRenderer.render(app, markdown, content, file.path, child);
        for (const input of content.querySelectorAll("input")) input.disabled = true;
      }
    });
  };
  win.__previewCheckinBoard = preview;
  win.__openCheckinBoardEditor = async (attach: (media: object) => boolean, label = "保存到打卡", from = document.activeElement) => {
    if (embedded) return;
    const root = from?.closest(".youth-island-plugin-root") ?? document.querySelector(".youth-island-plugin-root");
    if (!(root instanceof HTMLElement)) throw new Error("请在成长岛工作台中打开画板。");

    const overlay = root.ownerDocument.createElement("div");
    overlay.className = "growth-modal island-embedded-drawing";
    overlay.id = "checkin-drawing-dialog";
    overlay.setAttrs({ role: "dialog", "aria-modal": "true", "aria-labelledby": "island-drawing-title" });
    const sheet = overlay.createDiv({ cls: "growth-sheet island-drawing-sheet" });
    const header = sheet.createEl("header", { cls: "island-drawing-header" });
    const back = header.createEl("button", { cls: "growth-button growth-secondary island-drawing-back", attr: { type: "button" } });
    setIcon(back.createSpan(), "arrow-left");
    back.createSpan({ text: "返回" });
    header.createEl("h2", { text: label === "保存到打卡" ? "打卡画板" : "记录画板", attr: { id: "island-drawing-title" } });
    const actions = header.createDiv({ cls: "island-drawing-actions view-actions", attr: { role: "group", "aria-label": "画板工具" } });
    const commands = header.createDiv({ cls: "island-drawing-commands" });
    const fullscreen = commands.createEl("button", {
      cls: "growth-button growth-secondary island-drawing-fullscreen",
      attr: { type: "button", "aria-pressed": "false" }
    });
    const fullscreenIcon = fullscreen.createSpan();
    const fullscreenLabel = fullscreen.createSpan({ cls: "island-drawing-fullscreen-label" });
    const save = commands.createEl("button", { cls: "growth-button island-board-attach", text: label, attr: { type: "button" } });
    save.disabled = true;
    const status = sheet.createDiv({ cls: "island-drawing-status", text: "正在打开画板…", attr: { role: "status" } });
    const surface = sheet.createDiv({ cls: "island-drawing-surface" });
    const editor = new InfiniteBoardEditor(app, surface, boardHost, {
      viewType: EDITOR,
      pickImageFiles: isAndroidAlbumHost() ? pickBoardImages : undefined,
      addHeaderAction(icon, title, action) {
        const button = actions.createEl("button", {
          cls: "clickable-icon view-action", attr: { type: "button", title, "aria-label": title }
        });
        setIcon(button, icon);
        button.onclick = action;
        actions.prepend(button);
        return button;
      },
      isActiveLeaf: leaf => !!leaf?.view?.containerEl.contains(root),
      startInAnnotateMode: true
    });
    const behind = Array.from(root.children).filter((el): el is HTMLElement => el instanceof HTMLElement && !el.inert);
    for (const el of behind) el.inert = true;
    root.append(overlay);
    back.focus({ preventScroll: true });

    const doc = overlay.ownerDocument;
    const workbench = root.closest<HTMLElement>('.workspace-leaf-content[data-type="youth-holistic-growth-island-view"]');
    const workspaceLeaf = workbench?.closest<HTMLElement>(".workspace-leaf");
    const setFullscreen = (active: boolean) => {
      overlay.classList.toggle("is-drawing-fullscreen", active);
      sheet.classList.toggle("growth-sheet", !active);
      workbench?.classList.toggle("island-drawing-fullscreen-host", active);
      workspaceLeaf?.classList.toggle("island-drawing-fullscreen-leaf", active);
      doc.body.classList.toggle("island-drawing-fullscreen-open", active);
      const title = active ? "退出全屏" : "全屏";
      fullscreen.setAttrs({ "aria-pressed": String(active), "aria-label": title, title });
      fullscreenLabel.textContent = title;
      setIcon(fullscreenIcon, active ? "minimize" : "maximize");
    };
    fullscreen.onclick = () => setFullscreen(fullscreen.getAttribute("aria-pressed") !== "true");
    setFullscreen(false);

    const report = (error: unknown) => {
      status.textContent = error instanceof Error ? error.message : "画板保存失败，请重试。";
    };
    let file: TFile | undefined;
    let saving: Promise<void> | undefined;
    let closing: Promise<void> | undefined;
    const setBusy = (busy: boolean) => {
      save.disabled = busy || !file;
      back.disabled = busy;
      fullscreen.disabled = busy;
      actions.inert = surface.inert = busy;
    };
    const close = (force = false) => closing ??= (async () => {
      setBusy(true);
      await ready.catch(() => {});
      await saving;
      try {
        if (file) await editor.onUnloadFile(file);
      } catch (error) {
        if (!force) {
          report(error);
          closing = undefined;
          setBusy(false);
          return;
        }
        new Notice("画板关闭前保存未完成。");
        console.error(error);
      }
      editor.unload();
      setFullscreen(false);
      overlay.remove();
      embedded = undefined;
      for (const el of behind) el.inert = false;
      const focus = from instanceof HTMLElement && from.isConnected && !from.matches(":disabled") ? from : document.getElementById("island-real-submit");
      focus?.focus({ preventScroll: true });
    })();
    Object.assign(overlay, { closeCheckinDrawing: () => close(true) });
    embedded = { editor, close };

    back.onclick = () => void close();
    save.onclick = async () => {
      if (saving || closing) return;
      setBusy(true);
      status.textContent = "";
      let attached = false;
      saving = (async () => {
        const saved = await editor.saveForAttachment();
        const original = await vaultStorage.readAttachment(saved.path);
        attached = attach({ id: saved.basename, path: saved.path, name: saved.name, type: "board", mime: MIME,
          size: original.byteLength, source: "drawing", uploadedAt: new Date().toISOString() });
        if (!attached) throw new Error("原记录已关闭或过期。画板已保存在知识库中。");
      })().catch(report);
      await saving;
      saving = undefined;
      if (attached) await close(true);
      else if (!closing) setBusy(false);
    };
    overlay.onkeydown = event => {
      if (event.key === "Escape" && (event.target === back || event.target === save || event.target === fullscreen)) {
        event.preventDefault();
        if (fullscreen.getAttribute("aria-pressed") === "true") setFullscreen(false);
        else if (!saving && event.target !== fullscreen) void close();
      }
      if (event.key === "Tab") {
        const keys = Array.from(overlay.querySelectorAll<HTMLElement>("button, input, textarea, select, [tabindex='0']"))
          .filter(el => el.tabIndex >= 0 && !el.matches(":disabled") && !el.closest("[inert]") && el.getClientRects().length);
        const first = keys[0], last = keys.at(-1);
        if (event.shiftKey ? document.activeElement === first : document.activeElement === last) {
          event.preventDefault();
          (event.shiftKey ? last : first)?.focus({ preventScroll: true });
        }
      }
      if (event.key === "Escape" || event.defaultPrevented) event.stopPropagation();
    };

    const ready = (async () => {
      const created = await vaultStorage.createCheckinBoard(serializeBoard(emptyBoard()));
      editor.load();
      file = created;
      await editor.onLoadFile(file);
      status.textContent = "";
      if (!closing) save.disabled = false;
    })();
    try { await ready; }
    catch (error) {
      await close(true);
      throw error;
    }
  };
  win.__closeCheckinBoardEditor = () => embedded?.close(true);

  plugin.registerMarkdownCodeBlockProcessor("island-board", (source, element, context) => {
    const child = new MarkdownRenderChild(element);
    let active = true;
    let dispose: (() => void) | undefined;
    child.register(() => { active = false; dispose?.(); });
    context.addChild(child);
    void preview(element, source.trim()).then(cleanup => {
      if (active) dispose = cleanup;
      else cleanup();
    }).catch(() => { if (active) element.textContent = "无法读取画板原件。"; });
  });

  plugin.register(() => {
    void embedded?.close(true);
    app.workspace.detachLeavesOfType(EDITOR);
    delete win.__previewCheckinBoard;
    delete win.__openCheckinBoardEditor;
    delete win.__closeCheckinBoardEditor;
    setHostLocaleReader(null);
  });
}
