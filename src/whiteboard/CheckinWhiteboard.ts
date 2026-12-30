import { Plugin, TFile, WorkspaceLeaf, getLanguage, MarkdownRenderChild } from "obsidian";
import { InFlightAssetRegistry } from "../vendor/infinite-whiteboard/assets/in-flight-asset-registry";
import { buildNoteExcerpt } from "../vendor/infinite-whiteboard/assets/note-excerpt";
import { setHostLocaleReader } from "../vendor/infinite-whiteboard/i18n";
import { emptyBoard } from "../vendor/infinite-whiteboard/model/board";
import { deepClone } from "../vendor/infinite-whiteboard/model/clone";
import { DEFAULT_SETTINGS } from "../vendor/infinite-whiteboard/model/types";
import { serializeBoard } from "../vendor/infinite-whiteboard/persistence/serialization";
import { UnsavedBoardRecovery } from "../vendor/infinite-whiteboard/persistence/unsaved-recovery";
import { InfiniteBoardView } from "../vendor/infinite-whiteboard/view/infinite-board-view";
import type { VaultStorageAdapter } from "../storage/VaultStorageAdapter";
import type { YouthIslandPluginSettings } from "../types/models";
import { mountBoardReader } from "./BoardReader";

const EDITOR = "youth-island-infinite-board";
const MIME = "application/vnd.infinite-whiteboard+json";

export function registerCheckinWhiteboard(plugin: Plugin & { vaultStorage: VaultStorageAdapter; settings: YouthIslandPluginSettings; saveSettings(): Promise<void> }): void {
  const { app, vaultStorage } = plugin;
  const win = window as any;
  const pending = new WeakMap<WorkspaceLeaf, { file: TFile; label: string; attach: (file: TFile) => Promise<void> }>();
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
        if (leaf.view instanceof InfiniteBoardView) leaf.view.refreshPaperAppearance();
      }
    },
    openWelcomeGuide() {}
  };

  class CheckinBoardEditor extends InfiniteBoardView {
    getViewType(): string { return EDITOR; }

    async onLoadFile(file: TFile): Promise<void> {
      const session = pending.get(this.leaf);
      this.attachCheckinBoard = session?.file === file ? session.attach : undefined;
      this.attachCheckinLabel = session?.label;
      await super.onLoadFile(file);
    }

    async onUnloadFile(file: TFile): Promise<void> {
      if (pending.get(this.leaf)?.file === file) pending.delete(this.leaf);
      await super.onUnloadFile(file);
    }
  }

  setHostLocaleReader(() => getLanguage?.());
  plugin.registerView(EDITOR, leaf => new CheckinBoardEditor(leaf, boardHost));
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
      }
    });
  };
  win.__previewCheckinBoard = preview;
  win.__openCheckinBoardEditor = async (attach: (media: object) => boolean, label = "保存到打卡") => {
    const previous = app.workspace.activeLeaf;
    const file = await vaultStorage.createCheckinBoard(serializeBoard(emptyBoard()));
    const leaf = app.workspace.getLeaf("tab");
    pending.set(leaf, { file, label, attach: async saved => {
      if (saved !== file) throw new Error("当前画板已切换。");
      const original = await vaultStorage.readAttachment(saved.path);
      if (!attach({ id: saved.basename, path: saved.path, name: saved.name, type: "board", mime: MIME,
        size: original.byteLength, source: "drawing", uploadedAt: new Date().toISOString() })) {
        throw new Error("记录已关闭或过期。画板仍保存在知识库中。");
      }
      pending.delete(leaf);
      // Finish the upstream button handler before detaching its content.
      window.setTimeout(() => {
        leaf.detach();
        if (previous) void app.workspace.revealLeaf(previous).catch(console.error);
      }, 0);
    } });
    try { await leaf.setViewState({ type: EDITOR, state: { file: file.path }, active: true }); }
    catch (error) {
      pending.delete(leaf);
      leaf.detach();
      throw error;
    }
  };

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
    app.workspace.detachLeavesOfType(EDITOR);
    delete win.__previewCheckinBoard;
    delete win.__openCheckinBoardEditor;
    setHostLocaleReader(null);
  });
}
