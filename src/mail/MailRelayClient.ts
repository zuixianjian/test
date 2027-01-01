import { requestUrl } from "obsidian";
import type { MailRelaySettings } from "../types/models";

export interface RelayAttachmentPayload {
  id: string;
  name: string;
  mime: string;
  size: number;
  contentBase64?: string;
}

export interface RelaySendPayload {
  messageId: string;
  threadId: string;
  inReplyTo?: string;
  from: string;
  to: string;
  subject: string;
  text: string;
  html?: string;
  category?: string;
  metadata?: Record<string, any>;
  attachments?: RelayAttachmentPayload[];
}

export interface RelaySendResponse {
  ok: boolean;
  remoteMessageId?: string;
  sentAt?: string;
  error?: string;
}

export interface RelayInboxResponse {
  ok: boolean;
  messages: any[];
  fetchedAt: string;
  error?: string;
}
interface RelayInboxAttachment {
  uid: number;
  uidValidity: string;
  index: number;
}

export class MailRelayClient {
  constructor(private readonly getSettings: () => MailRelaySettings | undefined) {}

  public getPublicConfig() {
    const cfg = this.getSettings();
    const baseUrl = String(cfg?.relayBaseUrl || "").trim().replace(/\/+$/, "");
    const childEmail = String(cfg?.childEmail || "").trim();
    const parentEmail = String(cfg?.parentEmail || "").trim();
    return {
      configured: Boolean(baseUrl && childEmail && parentEmail),
      relayBaseUrl: baseUrl,
      hasToken: Boolean(String(cfg?.relayApiToken || "").trim()),
      childEmail,
      parentEmail,
      childName: String(cfg?.childName || "小岛民").trim() || "小岛民",
      parentName: String(cfg?.parentName || "爸爸妈妈").trim() || "爸爸妈妈",
      autoSyncIntervalMinutes: Number(cfg?.autoSyncIntervalMinutes || 0),
    };
  }

  private headers(): Record<string, string> {
    const token = String(this.getSettings()?.relayApiToken || "").trim();
    return {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  }

  private baseUrl(): string {
    const url = String(this.getSettings()?.relayBaseUrl || "").trim().replace(/\/+$/, "");
    if (!url) throw new Error("尚未在插件设置中配置自建邮件中继服务器地址。");
    if (!/^https?:\/\//i.test(url)) throw new Error("中继服务器地址须以 http:// 或 https:// 开头。");
    return url;
  }

  public async testConnection(): Promise<{ ok: boolean; detail: string; serverVersion?: string }> {
    try {
      const url = `${this.baseUrl()}/api/health`;
      const res = await requestUrl({ url, method: "GET", headers: this.headers(), throw: false });
      if (res.status < 200 || res.status >= 300) {
        return { ok: false, detail: `中继返回状态码 HTTP ${res.status}` };
      }
      const data = res.json || {};
      if (data.ok !== true) return { ok: false, detail: String(data.error || "地址未返回邮件中继健康检查结果") };
      const config = this.getPublicConfig();
      if (data.mailUser && config.childEmail && String(data.mailUser).toLowerCase() !== config.childEmail.toLowerCase()) {
        return { ok: false, detail: "孩子邮箱与中继服务登录的邮箱不一致" };
      }
      return {
        ok: true,
        detail: `连接成功${data.serverVersion ? `（v${data.serverVersion}）` : ""}`,
        serverVersion: data.serverVersion,
      };
    } catch (error) {
      return { ok: false, detail: error instanceof Error ? error.message : String(error) };
    }
  }

  public async send(payload: RelaySendPayload): Promise<RelaySendResponse> {
    try {
      const url = `${this.baseUrl()}/api/mail/send`;
      const res = await requestUrl({
        url,
        method: "POST",
        headers: this.headers(),
        body: JSON.stringify(payload),
        throw: false,
      });
      if (res.status < 200 || res.status >= 300) {
        const errBody = (() => { try { return res.json?.error || res.text; } catch { return res.text; } })();
        return { ok: false, error: `HTTP ${res.status}${errBody ? `: ${String(errBody).slice(0, 160)}` : ""}` };
      }
      const data = res.json || {};
      if (!data.ok) return { ok: false, error: String(data.error || "中继服务器拒绝发送") };
      return {
        ok: true,
        remoteMessageId: String(data.remoteMessageId || data.messageId || payload.messageId),
        sentAt: String(data.sentAt || new Date().toISOString()),
      };
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : String(error) };
    }
  }

  public async fetchInbox(since = ""): Promise<RelayInboxResponse> {
    const fetchedAt = new Date().toISOString();
    try {
      const cfg = this.getPublicConfig();
      const params = new URLSearchParams({paged:"1"});
      if (since) params.set("since", since);
      if (cfg.childEmail) params.set("to", cfg.childEmail);
      if (cfg.parentEmail) params.set("from", cfg.parentEmail);
      const base = this.baseUrl(), headers = this.headers(), seenCursors = new Set<string>();
      const messages: any[] = [];
      let snapshot = "";
      do {
        const res = await requestUrl({ url: `${base}/api/mail/inbox?${params}`, method: "GET", headers, throw: false });
        if (res.status < 200 || res.status >= 300) {
          throw new Error(`拉取收件箱失败：HTTP ${res.status}`);
        }
        const data = res.json || {};
        if (data.ok !== true || !Array.isArray(data.messages)) throw new Error(String(data.error || "中继返回拉取失败"));
        messages.push(...data.messages);
        if (!snapshot && typeof data.fetchedAt === "string" && Number.isFinite(Date.parse(data.fetchedAt))) snapshot = data.fetchedAt;
        if (!data.nextCursor) break;
        const cursor = data.nextCursor;
        if (typeof cursor !== "string" || cursor.length > 120 || seenCursors.has(cursor) || seenCursors.size >= 2000) {
          throw new Error("收件箱续页无效，本次收信未完成");
        }
        seenCursors.add(cursor);
        params.set("cursor", cursor);
      } while (true);
      return { ok: true, messages, fetchedAt: snapshot || fetchedAt };
    } catch (error) {
      return {
        ok: false,
        messages: [],
        fetchedAt,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  public async fetchInboxAttachment(attachment: RelayInboxAttachment): Promise<ArrayBuffer> {
    const cfg = this.getPublicConfig();
    const params = new URLSearchParams({
      to: cfg.childEmail, from: cfg.parentEmail, uid: String(attachment.uid),
      index: String(attachment.index), validity: attachment.uidValidity,
    });
    const url = `${this.baseUrl()}/api/mail/attachment?${params}`;
    const res = await requestUrl({ url, method: "GET", headers: this.headers(), throw: false });
    if (res.status < 200 || res.status >= 300) {
      throw new Error(`读取原件失败（HTTP ${res.status}），请重试或在原邮件中查看。`);
    }
    return res.arrayBuffer;
  }
}
