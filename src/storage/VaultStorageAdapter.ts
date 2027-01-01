import { App, normalizePath, Notice, TFile } from "obsidian";
import { YouthIslandPluginSettings } from "../types/models";
import { globalIslandEventBus } from "../core/EventBus";
import { localDateKey, safeFileStem, validateVaultRoot } from "../core/GrowthMetrics";
import { executionMarkdown, familyMarkdown, familyMailThreadMarkdown, isNoteDate, planningMarkdown, projectNoteRelativePath, observationMarkdown, weekReviewMarkdown, personalPrincipleMarkdown, focusSessionMarkdown } from "./MarkdownExport";
import { attachmentMarkdown } from "../core/domain.mjs";
import { portfolioMarkdown } from "../core/portfolio.mjs";
import { recoverInterruptedMail } from "../core/mail.mjs";

const PAVILIONS: Record<string, string> = {
  study: "01_School_校史馆", dojo: "02_Dojo_武道馆",
  cognition: "03_Cognition_思辨馆", cultivation: "04_Classics_修身阁"
};
const SNAPSHOT = "00_Island_Core/app_state_snapshot.json";
const STORES = ["USER_PROFILE_STATE", "DOMAIN_STATE", "GANTT_PROJECTS", "PROJECT_CANVAS_STORE", "PAVILION_META", "WEEK_BOARD_DATA", "TASK_HISTORY_BY_DATE", "TREASURY_STATE", "ACHIEVEMENT_STATE", "NOTE_STATE", "BOUNTY_STATE", "INQUIRY_POOL_STATE"];

export class VaultStorageAdapter {
  private syncTimer: ReturnType<typeof setTimeout> | null = null;
  private queue: Promise<void> = Promise.resolve();
  private hydrated = false;
  private disposed = false;
  private blocked = false;
  private capturing = false;
  private lastSaveError = "";
  private lastExportError = "";
  private lastSavedAt: string | null = null;
  private lastNotice = "";
  private lastNoticeAt = 0;
  private hydratedRoot: string | null = null;
  constructor(private app: App, private getSettings: () => YouthIslandPluginSettings) {}

  private effectiveRoot(): string {
    const raw = this.getSettings().vaultRootFolder;
    return validateVaultRoot(raw === undefined ? "成长档案" : (raw || ""));
  }
  private resolvePath(relative: string): string {
    const root = this.effectiveRoot();
    return normalizePath(root ? `${root}/${relative}` : relative);
  }
  private pavilionDir(key: string): string {
    return PAVILIONS[key] || `12_Custom_自定义场馆/${safeFileStem(key)}`;
  }
  private legacyPavilionDir(key: string): string {
    return PAVILIONS[key] || `10_Custom_自定义场馆/${safeFileStem(key)}`;
  }
  private async ensureFolder(path: string): Promise<void> {
    let current = "";
    for (const part of normalizePath(path).split("/")) {
      if (!part) continue;
      current = current ? `${current}/${part}` : part;
      if (!(await this.app.vault.adapter.exists(current))) {
        try { await this.app.vault.createFolder(current); }
        catch (error) { if (!(await this.app.vault.adapter.exists(current))) throw error; }
      }
    }
  }
  private async writeText(relative: string, text: string): Promise<void> {
    try {
    const path = this.resolvePath(relative);
    await this.ensureFolder(path.slice(0, path.lastIndexOf("/")));
    const adapter = this.app.vault.adapter;
    if (await adapter.exists(path) && await adapter.read(path) === text) return;
    await adapter.write(path, text);
    } catch (error) { throw new Error(`${relative}：${error instanceof Error ? error.message : error}`); }
  }
  private async writeJson(path: string, value: unknown): Promise<void> {
    await this.writeText(path, JSON.stringify(value, null, 2));
  }
  private async readJson(path: string): Promise<any> {
    const full = this.resolvePath(path);
    if (!(await this.app.vault.adapter.exists(full))) return undefined;
    // A parse/read failure is not an empty vault: never overwrite the damaged original.
    return JSON.parse(await this.app.vault.adapter.read(full));
  }
  private async readLegacyProjection(path: string, hasPrimary: boolean): Promise<any> {
    try { return await this.readJson(path); }
    catch (error) {
      if (!hasPrimary) throw error;
      console.warn(`[YouthIsland] 旧投影读取失败，使用主档案：${path}`, error);
      return undefined;
    }
  }
  private validDomainCommit(value: any): boolean {
    return value?.schemaVersion === 3 && Array.isArray(value.projects) && Array.isArray(value.records)
      && value.nodesByProject && typeof value.nodesByProject === "object" && !Array.isArray(value.nodesByProject)
      && value.stores && typeof value.stores === "object" && !Array.isArray(value.stores);
  }

  public getSaveStatus(): { lastSavedAt: string | null; error: string; exportError: string } {
    return { lastSavedAt: this.lastSavedAt, error: this.lastSaveError, exportError: this.lastExportError };
  }
  private reportSaveProblem(message: string): void {
    if (message !== this.lastNotice || Date.now() - this.lastNoticeAt > 30000) {
      this.lastNotice = message; this.lastNoticeAt = Date.now(); new Notice(message);
    }
  }
  /** A recoverable write-ahead journal. DataAdapter.rename rejects existing destinations. */
  private async commitJson(relative: string, value: unknown): Promise<void> {
    const pending = relative.replace(/\.json$/, ".pending.json"), backup = relative.replace(/\.json$/, ".previous.json");
    const adapter = this.app.vault.adapter, full = this.resolvePath(relative), text = JSON.stringify(value, null, 2);
    let previous: string | undefined;
    if (await adapter.exists(full)) previous = await adapter.read(full);
    try {
      await this.writeText(pending, text);
      if (await adapter.read(this.resolvePath(pending)) !== text) throw new Error("待提交文件校验失败");
      if (previous !== undefined) {
        let valid = false; try { const parsed = JSON.parse(previous); valid = relative !== "00_Island_Core/domain_state.json" || this.validDomainCommit(parsed); } catch { /* Corrupt cache is archived by the caller. */ }
        if (valid) await this.writeText(backup, previous);
      }
      await this.writeText(relative, text);
      if (await adapter.read(full) !== text) throw new Error("主文件写入校验失败");
    } catch (error) {
      // Keep the newest pending payload for retry/restart recovery; restore the
      // old primary after a partial write when the adapter is still writable.
      if (previous !== undefined) { try { await adapter.write(full, previous); } catch { /* Both the journal and backup remain available. */ } }
      throw new Error(`${relative}：${error instanceof Error ? error.message : error}`);
    }
    try { if (typeof adapter.remove === "function") await adapter.remove(this.resolvePath(pending)); } catch { /* Equal-revision journal is harmless. */ }
  }
  private async readDomainCommit(): Promise<any> {
    let primary: any, primaryError: unknown;
    try { primary = await this.readJson("00_Island_Core/domain_state.json"); } catch (error) { primaryError = error; }
    let pending: any;
    try { pending = await this.readJson("00_Island_Core/domain_state.pending.json"); } catch { /* Preserve an unreadable journal; do not use it as a fact source. */ }
    const valid = (value: any) => this.validDomainCommit(value);
    if (primary !== undefined && !valid(primary)) primaryError = new Error("领域档案结构不完整，已暂停保存。请检查 domain_state.json 的项目、节点、记录及 stores。");
    if (valid(pending) && (primaryError || !primary || (pending.storageRevision || 0) > (primary.storageRevision || 0))) {
      if (primaryError) {
        const raw = await this.app.vault.adapter.read(this.resolvePath("00_Island_Core/domain_state.json"));
        await this.writeText(`00_Island_Core/domain_state.corrupt-${Date.now()}.json`, raw);
      }
      await this.commitJson("00_Island_Core/domain_state.json", pending);
      this.lastSavedAt = new Date().toISOString();
      return pending;
    }
    if (primaryError) throw primaryError;
    return primary;
  }

  public async ensureVaultStructure(): Promise<void> {
    // Only ensure the single core directory; visible module folders are created strictly on-demand when real content exists.
    await this.ensureFolder(this.resolvePath("00_Island_Core"));
  }

  public async hydrateRuntimeFromVault(): Promise<void> {
    this.hydrated = false;
    this.blocked = false;
    this.hydratedRoot = null;
    const win = window as any;
    try {
      const primary = await this.readDomainCommit();
      if (primary && (primary.schemaVersion !== 3 || !Array.isArray(primary.projects) || !Array.isArray(primary.records))) throw new Error("领域档案结构不正确，已暂停保存");
      let snapshot: any;
      try { snapshot = await this.readJson(SNAPSHOT); }
      catch (error) {
        // Keep both files untouched on corruption, even when the backup can be read.
        if (!primary) {
          this.blocked = true;
          throw new Error("成长数据快照无法读取。已暂停自动写入，请先备份并检查 app_state_snapshot.json 和 .previous.json。");
        }
      }
      if (snapshot && (!Array.isArray(snapshot.GANTT_PROJECTS) || !snapshot.USER_PROFILE_STATE)) {
        if (!primary) throw new Error("成长数据快照结构不完整，已暂停写入。");
        snapshot = undefined;
      }
      const restore = (key: string, value: any) => {
        if (value === undefined) return;
        // Only BOUNTY_STATE can legitimately be null; never wipe core object/array stores to null.
        if (value === null && key !== "BOUNTY_STATE") return;
        if (Array.isArray(value) && Array.isArray(win[key])) win[key].splice(0, win[key].length, ...value);
        else if (value && typeof value === "object" && !Array.isArray(value) && win[key] && !Array.isArray(win[key])) {
          for (const old of Object.keys(win[key])) delete win[key][old];
          Object.assign(win[key], value);
        } else win[key] = value; // null bounty and null -> active bounty are both meaningful.
      };
      if (snapshot) {
        if (!Array.isArray(snapshot.GANTT_PROJECTS) || !snapshot.USER_PROFILE_STATE) throw new Error("成长数据快照结构不完整，已暂停写入。");
        for (const key of STORES) if (Object.prototype.hasOwnProperty.call(snapshot, key)) restore(key, snapshot[key]);
        // Execution cards and their empty state are rebuilt from structured entities.
        // Older snapshots deliberately store an empty deck string; restoring it erases the empty state.
        win.currentTertiaryProjId = snapshot.currentTertiaryProjId || null;
        win.__restoredCanvasProjectId = win.currentTertiaryProjId;
      } else {
        const files: Record<string, string> = {
          USER_PROFILE_STATE: "00_Island_Core/user_profile.json", PAVILION_META: "00_Island_Core/island_topology.json",
          TREASURY_STATE: "05_Treasury_藏金屋/ledger.json", ACHIEVEMENT_STATE: "06_Achievements_成就馆/achievements.json",
          NOTE_STATE: "08_Daily_每日随记/journal.json", BOUNTY_STATE: "09_Bounties_悬赏公告/bounties.json",
          INQUIRY_POOL_STATE: "04_Classics_修身阁/01_Inquiry_Pool/inquiries.json"
        };
        for (const [key, path] of Object.entries(files)) {
          if (primary?.stores && Object.prototype.hasOwnProperty.call(primary.stores, key)) continue;
          const saved = await this.readLegacyProjection(path, Boolean(primary));
          if (key === "BOUNTY_STATE" && saved?.schemaVersion === 3 && Array.isArray(saved.items)) {
            restore("BOUNTY_STATE", saved.items.find((b: any) => b.id === saved.activeId) || null);
            win.DOMAIN_STATE = { ...(win.DOMAIN_STATE || {}), bounties: saved.items };
          } else restore(key, saved);
        }
        restore("GANTT_PROJECTS", []);
        win.PROJECT_CANVAS_STORE = {};
        const settings = Object.prototype.hasOwnProperty.call(primary?.stores || {}, "USER_PROFILE_STATE")
          ? undefined : await this.readLegacyProjection("00_Island_Core/island_settings.json", Boolean(primary));
        if (settings && typeof settings === "object") {
          if (!win.USER_PROFILE_STATE || typeof win.USER_PROFILE_STATE !== "object") win.USER_PROFILE_STATE = {};
          win.USER_PROFILE_STATE.settings = settings;
        }
        // Fresh vaults start without the prototype's sample inquiry and canvas.
        if (!primary && !await this.app.vault.adapter.exists(this.resolvePath(files.USER_PROFILE_STATE)) &&
            !await this.app.vault.adapter.exists(this.resolvePath(files.INQUIRY_POOL_STATE))) {
          restore("INQUIRY_POOL_STATE", []);
          win.PROJECT_CANVAS_STORE = {};
          win.currentTertiaryProjId = null;
        }
      }
      if (primary) {
        for (const [key, value] of Object.entries(primary.stores || {})) if (STORES.includes(key) && !["DOMAIN_STATE", "GANTT_PROJECTS", "PROJECT_CANVAS_STORE"].includes(key)) restore(key, value);
        restore("DOMAIN_STATE", primary);
        restore("GANTT_PROJECTS", primary.projects);
        if (Object.prototype.hasOwnProperty.call(primary, "currentTertiaryProjId")) {
          win.currentTertiaryProjId = primary.currentTertiaryProjId || null;
          win.__restoredCanvasProjectId = win.currentTertiaryProjId;
        }
        if (!win.PROJECT_CANVAS_STORE || typeof win.PROJECT_CANVAS_STORE !== "object") win.PROJECT_CANVAS_STORE = {};
        for (const [id, nodes] of Object.entries(primary.nodesByProject || {})) win.PROJECT_CANVAS_STORE[id] = { ...(win.PROJECT_CANVAS_STORE[id] || {}), nodes, edges: primary.edgesByProject?.[id] || win.PROJECT_CANVAS_STORE[id]?.edges || [] };
        if (!win.USER_PROFILE_STATE || typeof win.USER_PROFILE_STATE !== "object") win.USER_PROFILE_STATE = {};
        win.USER_PROFILE_STATE.checkinRecords = primary.records;
      }
      // Read legacy module JSON projections only if present in older vaults.
      if (snapshot && !Object.prototype.hasOwnProperty.call(primary?.stores || {}, "PAVILION_META")) {
        const topology = await this.readLegacyProjection("00_Island_Core/island_topology.json", Boolean(primary));
        if (topology) restore("PAVILION_META", topology);
      }
      const keys = new Set([...Object.keys(PAVILIONS), ...Object.keys(win.PAVILION_META || {}).filter(key => key.startsWith("custom-")), ...(primary?.projects || []).map((p: any) => p.pavilion || p.moduleKey || "study")]);
      const loadedProjects: any[] = []; const seenProjectIds = new Set<string>(); let foundIndex = false;
      for (const key of keys as Set<string>) {
        let dir = this.pavilionDir(key);
        let list = await this.readLegacyProjection(`${dir}/projects.json`, Boolean(primary));
        if (list === undefined && this.legacyPavilionDir(key) !== dir) {
          dir = this.legacyPavilionDir(key);
          list = await this.readLegacyProjection(`${dir}/projects.json`, Boolean(primary));
        }
        const primaryForKey = (primary?.projects || []).filter((p: any) => (p.pavilion || p.moduleKey || "study") === key);
        const validProjects = Array.isArray(list) && list.every((p: any) => p && typeof p.id === "string" && p.id);
        if (list !== undefined && !validProjects && !primary) throw new Error("项目列表必须是包含项目 ID 的数组");
        const indexRevision = primary && validProjects ? await this.readLegacyProjection(`${dir}/projects.revision.json`, true) : undefined;
        const minRevision = primary?.storageRevision || 0;
        const readProjection = validProjects && (!primary || (indexRevision?.storageRevision >= minRevision &&
          list.every((p: any) => p.storageRevision >= minRevision)));
        if (readProjection) foundIndex = true;
        else list = primaryForKey;
        for (const project of list) {
          if (project?.id && seenProjectIds.has(project.id)) continue;
          if (project?.id) seenProjectIds.add(project.id);
          loadedProjects.push(project);
          const data = await this.readLegacyProjection(`${dir}/02_Projects/nodes_${safeFileStem(project.id)}.json`, Boolean(primary));
          if (data && !primary) win.PROJECT_CANVAS_STORE[project.id] = data;
          else if (Array.isArray(data?.nodes) && (data.edges === undefined || Array.isArray(data.edges)) && data.storageRevision >= minRevision) {
            const previous = win.PROJECT_CANVAS_STORE[project.id];
            win.PROJECT_CANVAS_STORE[project.id] = { ...previous, ...data, edges: data.edges ?? previous?.edges ?? [] };
          }
        }
      }
      if (foundIndex || primary) restore("GANTT_PROJECTS", loadedProjects);
      for (const [key, path] of Object.entries({ TREASURY_STATE: "05_Treasury_藏金屋/ledger.json", ACHIEVEMENT_STATE: "06_Achievements_成就馆/achievements.json", NOTE_STATE: "08_Daily_每日随记/journal.json", INQUIRY_POOL_STATE: "04_Classics_修身阁/01_Inquiry_Pool/inquiries.json" })) {
        if (primary?.stores && Object.prototype.hasOwnProperty.call(primary.stores, key)) continue;
        const saved = await this.readLegacyProjection(path, Boolean(primary)); if (saved !== undefined) restore(key, saved);
      }
      if (win.DOMAIN_STATE?.growth?.mailbox) recoverInterruptedMail(win.DOMAIN_STATE);
      this.hydrated = true;
      this.hydratedRoot = this.effectiveRoot();
    } catch (error) {
      this.blocked = true;
      throw error;
    }
  }

  public scheduleSync(delay = 300): void {
    if (this.disposed || !this.hydrated || this.blocked || this.capturing) return;
    if (this.syncTimer) clearTimeout(this.syncTimer);
    this.syncTimer = setTimeout(() => {
      this.syncTimer = null;
      void this.syncRuntimeToVault().catch(error => {
        console.error("[YouthIsland] 保存失败", error);
        this.lastSaveError = error instanceof Error ? error.message : String(error);
        this.reportSaveProblem("成长数据保存失败：" + this.lastSaveError + "。当前界面内容未清空，请重试保存。");
      });
    }, delay);
  }

  public async syncRuntimeToVault(): Promise<boolean> {
    if (!this.hydrated || this.blocked) return false; // Commands before opening the view cannot erase saved data.
    this.assertHydratedRoot();
    if (this.syncTimer) { clearTimeout(this.syncTimer); this.syncTimer = null; }
    const win = window as any;
    if (typeof win.captureDomainLayout === "function") win.captureDomainLayout();
    this.capturing = true;
    try {
      if (typeof win.saveCurrentProjectCanvasSnapshot === "function" && win.currentTertiaryProjId) win.saveCurrentProjectCanvasSnapshot();
    } finally { this.capturing = false; }
    const deck = document.getElementById("day-card-deck");
    if (deck && typeof win.syncFormStateToAttributes === "function") win.syncFormStateToAttributes(deck);
    const state: any = { schemaVersion: 3, updatedAt: new Date().toISOString(), currentTertiaryProjId: win.currentTertiaryProjId || null, dayCardDeckHtml: "" };
    for (const key of STORES) state[key] = win[key] ?? null;
    // Freeze the state before the first await. Serialized saves cannot mix revisions.
    const copy = JSON.parse(JSON.stringify(state));
    const root = this.getSettings().vaultRootFolder;
    const save = this.queue.catch(() => {}).then(async () => {
      if (root !== this.getSettings().vaultRootFolder) throw new Error("保存期间数据目录发生变化，请重新同步");
      await this.persist(copy);
    });
    this.queue = save;
    try { await save; this.lastSaveError = ""; }
    catch (error) { this.lastSaveError = error instanceof Error ? error.message : String(error); throw error; }
    return true;
  }

  private async persist(state: any): Promise<void> {
    await this.ensureVaultStructure();
    const fullSnapshot = this.resolvePath(SNAPSHOT);
    const adapter = this.app.vault.adapter;
    let previousDomain: any;
    if (state.DOMAIN_STATE) {
      previousDomain = await this.readDomainCommit();
      const revision = Math.max(Date.now(), (previousDomain?.storageRevision || 0) + 1);
      state.DOMAIN_STATE.storageRevision = revision;
      state.DOMAIN_STATE.currentTertiaryProjId = state.currentTertiaryProjId || null;
      state.DOMAIN_STATE.projects = state.GANTT_PROJECTS;
      state.DOMAIN_STATE.nodesByProject = Object.fromEntries(Object.entries(state.PROJECT_CANVAS_STORE || {}).filter(([, data]: any) => Array.isArray(data.nodes)).map(([id, data]: any) => [id, data.nodes]));
      state.DOMAIN_STATE.edgesByProject = Object.fromEntries(Object.entries(state.PROJECT_CANVAS_STORE || {}).map(([id, data]: any) => [id, data.edges || []]));
      state.DOMAIN_STATE.stores = Object.fromEntries(STORES.filter(key => !["DOMAIN_STATE", "GANTT_PROJECTS", "PROJECT_CANVAS_STORE", "WEEK_BOARD_DATA", "TASK_HISTORY_BY_DATE"].includes(key)).map(key => [key, state[key]]));
      await this.commitJson("00_Island_Core/domain_state.json", state.DOMAIN_STATE);
      this.lastSavedAt = new Date().toISOString();
    }
    try {
      // Preserve any corrupted legacy snapshot for inspection without writing new redundant JSON files.
      if (await adapter.exists(fullSnapshot)) {
        const previous = await adapter.read(fullSnapshot);
        try { JSON.parse(previous); }
        catch (error) {
          if (!state.DOMAIN_STATE) throw error;
          await this.writeText(`00_Island_Core/app_state_snapshot.corrupt-${Date.now()}.json`, previous);
        }
      }
      if (!this.lastSavedAt) this.lastSavedAt = new Date().toISOString();
      if (this.getSettings().autoSyncVaultMarkdown) {
        const projects = state.GANTT_PROJECTS || [];
        let previousNotes: any;
        try { previousNotes = await this.readJson("00_Island_Core/notes_index.json"); } catch { /* Rebuild derived index. */ }
        const projectNotes: any[] = [];
        for (const project of projects) {
          const key = project.pavilion || project.moduleKey || "study";
          const dir = this.pavilionDir(key);
          const data = state.PROJECT_CANVAS_STORE?.[project.id] || { cardsHtml: "", edges: [] };
          const oldProject = previousDomain?.projects?.find((item: any) => item.id === project.id);
          const path = this.projectNotePath(project), previous = previousNotes?.projects?.find((item: any) => item.projectId === project.id) || (oldProject ? { path: this.projectNotePath(oldProject) } : undefined);
          const aliases = [...new Set([...(previous?.aliases || []), ...(previous?.path && previous.path !== path ? [previous.path] : [])])].filter(alias => alias !== path);
          await this.writeText(projectNoteRelativePath(project, dir), this.projectMarkdown(project, key, data, state.DOMAIN_STATE));
          for (const alias of aliases) await this.updateHistoricalNoteLink(String(alias), path, project.id);
          projectNotes.push({ projectId: project.id, path, aliases, nodeIds: (data.nodes || []).map((node: any) => node.id) });
        }

        const ach = state.ACHIEVEMENT_STATE || {};
        const hasAchievements = Boolean((ach.cultivationItems || []).length || (ach.accidentalItems || []).length || (ach.portfolio?.items || []).length);
        if (hasAchievements) {
          await this.writeText("06_Achievements_成就馆/my_growth_collection.md", portfolioMarkdown(state.ACHIEVEMENT_STATE, state.DOMAIN_STATE));
        }

        const growth = state.DOMAIN_STATE?.growth || { observations: [], weeklyReviews: [], principles: [], focusSessions: [] };
        let entries = [...(state.NOTE_STATE?.historyEntries || [])];
        const note = state.NOTE_STATE;
        const date = note?.dateKey || localDateKey();
        if (note && !entries.some((e: any) => e.date === date) && (note.journalText || note.todayAutoLogs?.length || note.mediaList?.length)) {
          entries.push({ date, text: note.journalText, autoLogs: note.todayAutoLogs, media: note.mediaList, mood: note.currentMood, energy: note.currentEnergy });
        } else if (note) {
          entries = entries.map((entry: any) => entry.date === date ? { ...entry, text: note.journalText ?? entry.text, draft: entry.draft || note.journalText !== entry.text, autoLogs: note.todayAutoLogs, media: note.mediaList, mood: note.currentMood, energy: note.currentEnergy } : entry);
        }
        const focusSessions = (growth.focusSessions || []).filter((item: any) => item.id && isNoteDate(item.date));
        const written = new Set<string>();
        for (const item of focusSessions) {
          if (!entries.some((entry: any) => entry.date === item.date)) entries.push({ date: item.date, text: "", autoLogs: [], media: [] });
        }
        for (const observation of growth.observations || []) {
          if (isNoteDate(observation.date) && !entries.some((entry: any) => entry.date === observation.date)) entries.push({ date: observation.date, text: "", autoLogs: [], media: [] });
        }
        for (const record of state.DOMAIN_STATE?.records || []) {
          if (isNoteDate(record.date) && !entries.some((entry: any) => entry.date === record.date)) entries.push({ date: record.date, text: "", autoLogs: [], media: [] });
        }
        for (const entry of entries) {
          if (!/^\d{4}-\d{2}-\d{2}$/.test(entry.date) || written.has(entry.date)) continue;
          written.add(entry.date);
          await this.writeText(`08_Daily_每日随记/${entry.date.slice(0, 4)}/${entry.date}.md`, this.dailyMarkdown(entry, state.DOMAIN_STATE));
        }

        const family = state.DOMAIN_STATE?.family;
        const violations = state.USER_PROFILE_STATE?.violationRecords || [];
        const hasFamilyPact = Boolean(family?.signedAt || (family?.clauses || []).length || violations.length || await adapter.exists(this.resolvePath("07_Baseline_个人行为规范/family_pact.md")));
        if (hasFamilyPact) {
          await this.writeText("07_Baseline_个人行为规范/family_pact.md", familyMarkdown(family, violations));
        }

        const growthNotes: any[] = [];
        for (const item of growth.principles || []) {
          const path = `07_Baseline_个人行为规范/principle-${safeFileStem(item.id)}.md`;
          await this.writeText(path, personalPrincipleMarkdown(item)); growthNotes.push({ id: item.id, kind: "principle", path: this.resolvePath(path) });
        }
        for (const item of growth.observations || []) {
          const path = `11_Growth_成长发现/observation-${safeFileStem(item.id)}.md`;
          await this.writeText(path, observationMarkdown(item)); growthNotes.push({ id: item.id, kind: "observation", path: this.resolvePath(path) });
        }
        for (const item of focusSessions) {
          const path = `11_Growth_成长发现/focus-${safeFileStem(item.id)}.md`;
          await this.writeText(path, focusSessionMarkdown(item)); growthNotes.push({ id: item.id, kind: "focus", path: this.resolvePath(path) });
        }
        for (const item of growth.weeklyReviews || []) {
          const path = `11_Growth_成长发现/week-${safeFileStem(item.weekStart)}.md`;
          await this.writeText(path, weekReviewMarkdown(item)); growthNotes.push({ id: item.id, kind: "week-review", path: this.resolvePath(path) });
        }
        const mailbox = growth.mailbox;
        if (mailbox && Array.isArray(mailbox.threads) && mailbox.threads.length) {
          for (const thread of mailbox.threads) {
            const threadMsgs = (mailbox.messages || []).filter((m: any) => m.threadId === thread.id);
            const path = `10_FamilyLetters_亲子家书/thread-${safeFileStem(thread.id)}.md`;
            await this.writeText(path, familyMailThreadMarkdown(thread, threadMsgs));
            growthNotes.push({ id: thread.id, kind: "family-mail", path: this.resolvePath(path) });
          }
        }
        const hasGrowthDirItems = growthNotes.some(n => ["observation", "focus", "week-review"].includes(n.kind));
        if (hasGrowthDirItems) {
          await this.writeText("11_Growth_成长发现/index.md", "# 自己的成长发现\n\n" + growthNotes.map(item => `- [[${item.path}]]；${item.id}`).join("\n"));
        }
        const journals = [...written].map(d => ({ date: d, path: this.resolvePath(`08_Daily_每日随记/${d.slice(0, 4)}/${d}.md`), recordIds: (state.DOMAIN_STATE?.records || []).filter((record: any) => record.date === d).map((record: any) => record.id), focusIds: focusSessions.filter((item: any) => item.date === d).map((item: any) => item.id), observationIds: (growth.observations || []).filter((item: any) => item.date === d).map((item: any) => item.id) }));
        const retiredProjects = [...(previousNotes?.retiredProjects || []), ...(previousNotes?.projects || [])].filter((item: any, index: number, all: any[]) => !projects.some((project: any) => project.id === item.projectId) && all.findIndex(other => other.projectId === item.projectId) === index);
        const hasAnyNotes = projectNotes.length || journals.length || growthNotes.length || hasAchievements || hasFamilyPact || retiredProjects.length;
        if (hasAnyNotes) {
          await this.writeJson("00_Island_Core/notes_index.json", {
            storageRevision: state.DOMAIN_STATE?.storageRevision || 0,
            projects: projectNotes, retiredProjects, journals, growth: growthNotes,
            family: { version: state.DOMAIN_STATE?.family?.version || 0, path: hasFamilyPact ? this.resolvePath("07_Baseline_个人行为规范/family_pact.md") : "" }
          });
          await this.writeText("00_Island_Core/notes_index.md", "# 成长笔记索引\n\n从稳定来源ID查询当前笔记。Markdown是导出投影，领域事实保存在domain_state.json。\n\n## 项目\n" + projectNotes.map(item => `- [[${item.path}]]；项目ID: ${item.projectId}`).join("\n") + "\n\n## 每日随记\n" + journals.map(item => `- [[${item.path}|${item.date}]]；记录ID: ${item.recordIds.join("、") || "无执行记录"}`).join("\n") + "\n\n## 成长发现、个人想法与专注\n" + growthNotes.map(item => `- [[${item.path}]]；${item.kind}：${item.id}`).join("\n") + (hasAchievements ? `\n\n[[${this.resolvePath("06_Achievements_成就馆/my_growth_collection.md")}|成长收藏与成果]]` : "") + "\n\n## 保留的历史项目导出\n" + retiredProjects.map((item: any) => `- [[${item.path}]]；项目ID: ${item.projectId}（当前规划中已移除，历史文件保留）`).join("\n") + (hasFamilyPact ? `\n\n[[${this.resolvePath("07_Baseline_个人行为规范/family_pact.md")}|当前共同签署公约]]\n` : "\n"));
        }
      }
      globalIslandEventBus.emit("vault:synced", { timestamp: state.updatedAt });
      this.lastExportError = "";
    } catch (error) {
      if (!state.DOMAIN_STATE) throw error;
      this.lastExportError = error instanceof Error ? error.message : String(error);
      console.error("[YouthIsland] 主档案已保存，导出未完成", error);
      this.reportSaveProblem("成长数据已保存，但笔记或缓存导出未完成：" + this.lastExportError + "。下次保存会重试导出。");
    }
  }

  public async saveAttachment(file: File): Promise<{ path: string; url: string }> {
    this.assertHydratedRoot();
    if (!/^(image|video|audio)\//.test(file.type)) throw new Error("请选择照片、视频或音频文件");
    if (file.size > 200 * 1024 * 1024) throw new Error("单个附件不能超过 200 MB");
    const path = this.resolvePath(`attachments/${localDateKey()}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safeFileStem(file.name.replace(/\.[^.]+$/, ""))}.${file.name.split(".").pop()?.replace(/[^a-z0-9]/gi, "") || "bin"}`);
    await this.ensureFolder(path.slice(0, path.lastIndexOf("/")));
    await this.app.vault.adapter.writeBinary(path, await file.arrayBuffer());
    return { path, url: this.app.vault.adapter.getResourcePath(path) };
  }
  public attachmentUrl(path: string): string { return this.app.vault.adapter.getResourcePath(path); }
  public async createCheckinBoard(content: string): Promise<TFile> {
    this.assertHydratedRoot();
    if (!this.hydrated || this.blocked) throw new Error("成长档案尚未读取，无法新建打卡画板。");
    const folder = this.resolvePath(`attachments/${localDateKey()}`);
    await this.ensureFolder(folder);
    return this.app.vault.create(`${folder}/打卡画板-${globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + "-" + Math.random().toString(36).slice(2)}.board`, content);
  }
  public async readAttachment(path: string): Promise<Uint8Array> {
    this.assertHydratedRoot();
    const normalized=normalizePath(path),prefix=this.resolvePath('attachments')+'/';
    if(!this.hydrated||this.blocked||path.replace(/\\/g,'/').split('/').includes('..')||!normalized.startsWith(prefix))throw new Error('原件不在当前成长档案附件目录中');
    return new Uint8Array(await this.app.vault.adapter.readBinary(normalized));
  }
  public async exportArchive(relative: string, bytes: Uint8Array): Promise<string> {
    this.assertHydratedRoot();
    if(!/^exports\/[a-zA-Z0-9_-]+\.zip$/.test(relative))throw new Error('合集导出路径无效');
    if(!await this.syncRuntimeToVault())throw new Error('成长档案尚未读取，未导出合集');
    if(this.lastExportError)throw new Error('关联笔记导出未完成：'+this.lastExportError);
    const path=this.resolvePath(relative);await this.ensureFolder(path.slice(0,path.lastIndexOf('/')));
    await this.app.vault.adapter.writeBinary(path,Uint8Array.from(bytes).buffer as ArrayBuffer);
    new Notice('合集已保存：'+path);return path;
  }
  public projectNotePath(project: any): string { return this.resolvePath(projectNoteRelativePath(project, this.pavilionDir(project.pavilion || project.moduleKey || "study"))); }
  private async updateHistoricalNoteLink(path: string, current: string, id: string): Promise<void> {
    const normalized = normalizePath(path), prefix = this.resolvePath("");
    if (!normalized.endsWith(`--${safeFileStem(id)}.md`) || !normalized.includes("/02_Projects/") || normalized.split("/").includes("..") || (prefix && !normalized.startsWith(prefix.replace(/\/$/, "") + "/"))) return;
    const adapter = this.app.vault.adapter;
    if (!await adapter.exists(normalized)) return;
    const content = await adapter.read(normalized);
    if (!content.includes(`project_id: ${JSON.stringify(id)}\n`) || !content.includes("type: growth-project")) return;
    const marker = "<!-- island-current-project-note -->", end = "<!-- /island-current-project-note -->";
    const startAt = content.indexOf(marker), endAt = content.indexOf(end, startAt);
    const base = startAt >= 0 && endAt >= startAt ? content.slice(0, startAt) + content.slice(endAt + end.length) : content;
    await adapter.write(normalized, base.trimEnd() + `\n\n${marker}\n这是保留的历史导出。[[${current}|查看此项目当前笔记]]\n${end}\n`);
  }
  public documentPath(relative: string): string { return this.resolvePath(relative); }
  private assertHydratedRoot(): void {
    if (this.hydratedRoot !== null && this.hydratedRoot !== this.effectiveRoot()) throw new Error("数据目录已改变，请重新打开工作台读取目标目录。当前数据不会写入新目录。");
  }
  public async exportDocument(path: string, content: string): Promise<void> {
    this.assertHydratedRoot();
    if (!await this.syncRuntimeToVault()) throw new Error("成长档案尚未成功读取，未导出文件。");
    if (this.lastExportError) throw new Error(`关联笔记导出尚未完成：${this.lastExportError}`);
    await this.writeText(path, content);
    new Notice(`已导出真实档案：${path}`);
  }
  private dailyMarkdown(entry: any, domain?: any): string {
    const logs = (entry.autoLogs || []).map((log: any) => {
      if (typeof log === "string") return log;
      const project = domain?.projects?.find((p: any) => p.id === log.projectId);
      const link = project ? ` [[${this.projectNotePath(project)}|来源项目]]` : "";
      return `${log.time ? `[${log.time}] ` : ""}${log.text || ""}${log.sourceId ? `（来源ID: ${log.sourceId}）` : ""}${link}`;
    });
    const media = entry.media || entry.mediaList || [];
    const text = String(entry.text || entry.reflection || entry.content || "");
    const records = (domain?.records || []).filter((record: any) => record.date === entry.date);
    const observations = (domain?.growth?.observations || []).filter((item: any) => item.date === entry.date);
    const focusSessions = (domain?.growth?.focusSessions || []).filter((item: any) => item.date === entry.date);
    return `---\ntype: daily-journal\ngenerated_by: youth-holistic-growth-island\ndate: ${entry.date}\ndraft: ${entry.draft !== false}\nmood: ${JSON.stringify(entry.mood || null)}\nenergy_level: ${entry.energy ?? "null"}\nauto_logs: ${JSON.stringify(logs)}\nmedia_attachments: ${JSON.stringify(media.map((m: any) => ({ id: m.id, type: m.type, path: m.path || "", desc: m.caption || m.name || "" })))}\ncontent_reflection: ${JSON.stringify(text)}\n---\n\n# ${entry.date} 每日随记\n\n## 客观事实流水\n${logs.map((l: string) => `- ${l}`).join("\n") || "尚无自动事件"}\n\n## 心流随笔\n${text}\n\n## 当日原始执行记录\n${records.map((record: any) => { const project = domain?.projects?.find((p: any) => p.id === record.projectId); return executionMarkdown(record) + (project ? `\n\n[[${this.projectNotePath(project)}|来源项目]]` : ""); }).join("\n\n") || "尚无执行记录"}\n\n## 当天记下的事\n${observations.map((item: any) => `- [[${this.resolvePath(`11_Growth_成长发现/observation-${safeFileStem(item.id)}.md`)}|${String(item.event || "照片或录音记录").replace(/[\[\]\r\n|]/g, " ").slice(0,80)}]]；记录ID：${item.id}`).join("\n") || "尚无成长发现"}\n\n## 当日独立专注\n${focusSessions.map((item: any) => `### ${item.title || "一次专注"}\n${item.focusSeconds || 0}秒；记录ID：${item.id}\n[[${this.resolvePath(`11_Growth_成长发现/focus-${safeFileStem(item.id)}.md`)}|独立专注原始记录]]`).join("\n\n") || "尚无独立专注记录"}\n\n## 附件原件\n${media.map(attachmentMarkdown).join("\n")}\n\n[[${this.resolvePath("07_Baseline_个人行为规范/family_pact.md")}|当前共同签署公约]]\n`;
  }
  private projectMarkdown(project: any, key: string, data: any, domain?: any): string {
    const records = (domain?.records || []).filter((record: any) => record.projectId === project.id);
    const executions = records.map((record: any) => executionMarkdown(record) + (isNoteDate(record.date) ? `\n\n[[${this.resolvePath(`08_Daily_每日随记/${record.date.slice(0, 4)}/${record.date}.md`)}|当日随记]]` : "")).join("\n\n");
    return `---\ntype: growth-project\ngenerated_by: youth-holistic-growth-island\nproject_id: ${JSON.stringify(project.id)}\npavilion: ${JSON.stringify(key)}\ncategory: ${JSON.stringify(project.category || "")}\nstart_date: ${JSON.stringify(project.startDate || "")}\nend_date: ${JSON.stringify(project.endDate || "")}\narchived: ${!!project.isArchived}\nsource_inquiry_id: ${JSON.stringify(project.sourceInquiryId || null)}\nsource_violation_id: ${JSON.stringify(project.sourceViolationId || null)}\n---\n\n# ${project.title}\n\n${project.desc || ""}\n\n## 当前规划\n\n${planningMarkdown(data)}\n\n## 原始执行记录\n\n${executions || "尚无执行记录"}\n\n[[${this.resolvePath("07_Baseline_个人行为规范/family_pact.md")}|当前共同签署公约]]\n\n本文件是领域数据的笔记投影。规划请在插件或受支持的同版本JSON中维护；执行事实以记录及其标准快照为准。\n`;
  }
  public async dispose(): Promise<void> {
    this.disposed = true;
    if (this.syncTimer) { clearTimeout(this.syncTimer); this.syncTimer = null; }
    await this.queue.catch(() => {});
  }
  public async waitForPendingSaves(): Promise<void> { await this.queue; }
}
