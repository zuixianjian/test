import 'dotenv/config';
import crypto from 'node:crypto';
import express from 'express';
import nodemailer from 'nodemailer';
import { ImapFlow } from 'imapflow';
import { simpleParser } from 'mailparser';
import { createRelayOutbox } from './outbox.mjs';

const SERVER_VERSION = '1.2.0';
const PORT = Number(process.env.PORT || 8787);
const HOST = process.env.HOST || '0.0.0.0';
const RELAY_TOKEN = String(process.env.RELAY_TOKEN || '').trim();
const MAX_BODY_MB = String(process.env.MAX_BODY_MB || '30mb');
const INBOX_DEFAULT_DAYS = Math.max(1, Number(process.env.INBOX_DEFAULT_DAYS || 14));
const INBOX_MAX_MESSAGES = Math.max(1, Math.min(200, Number(process.env.INBOX_MAX_MESSAGES || 50)));
const sendOnce = createRelayOutbox(process.env.RELAY_OUTBOX_DIR || '.outbox');

const SMTP_HOST = String(process.env.SMTP_HOST || '').trim();
const SMTP_PORT = Number(process.env.SMTP_PORT || 465);
const SMTP_SECURE = String(process.env.SMTP_SECURE || (SMTP_PORT === 465 ? 'true' : 'false')) === 'true';

const IMAP_HOST = String(process.env.IMAP_HOST || '').trim();
const IMAP_PORT = Number(process.env.IMAP_PORT || 993);
const IMAP_SECURE = String(process.env.IMAP_SECURE || (IMAP_PORT === 993 ? 'true' : 'false')) === 'true';

const MAIL_USER = String(process.env.MAIL_USER || '').trim();
const MAIL_PASS = String(process.env.MAIL_PASS || '').trim();
const MAIL_FROM_NAME = String(process.env.MAIL_FROM_NAME || '').trim();
const ALLOWED_PARENT_EMAILS = String(process.env.ALLOWED_PARENT_EMAILS || '')
  .split(',')
  .map(s => s.trim().toLowerCase())
  .filter(Boolean);

if (!RELAY_TOKEN || RELAY_TOKEN === 'change-me-to-a-strong-random-token') {
  console.error('[FATAL] Please set a strong RELAY_TOKEN in .env before starting.');
  process.exit(1);
}
if (!SMTP_HOST || !IMAP_HOST || !MAIL_USER || !MAIL_PASS) {
  console.error('[FATAL] Missing required env vars: SMTP_HOST, IMAP_HOST, MAIL_USER, MAIL_PASS.');
  process.exit(1);
}

const transporter = nodemailer.createTransport({
  host: SMTP_HOST,
  port: SMTP_PORT,
  secure: SMTP_SECURE,
  auth: { user: MAIL_USER, pass: MAIL_PASS },
  connectionTimeout: 15000,
  greetingTimeout: 15000,
  socketTimeout: 30000
});

function timingSafeTokenMatch(provided, expected) {
  const a = Buffer.from(String(provided || ''), 'utf8');
  const b = Buffer.from(String(expected || ''), 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function stripHtml(html = '') {
  return String(html || '')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&amp;/gi, '&')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

let inboxQueue = Promise.resolve();
function runSerializedInbox(task) {
  const next = inboxQueue.then(task, task);
  inboxQueue = next.catch(() => {});
  return next;
}

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: MAX_BODY_MB }));

// Basic CORS for desktop/mobile webview requests
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(204).end();
  next();
});

// Bearer token authentication on all /api/* routes
app.use('/api', (req, res, next) => {
  const auth = String(req.headers.authorization || '');
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!token || !timingSafeTokenMatch(token, RELAY_TOKEN)) {
    return res.status(401).json({ ok: false, error: 'Unauthorized: invalid Bearer token' });
  }
  next();
});

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    serverVersion: SERVER_VERSION,
    mailUser: MAIL_USER,
    uptimeSeconds: Math.round(process.uptime())
  });
});

app.post('/api/mail/send', async (req, res) => {
  try {
    const { messageId, from, to, subject, text, html, inReplyTo, attachments = [] } = req.body || {};
    const toAddr = String(to || '').trim();
    const subj = String(subject || '').trim();
    if (!toAddr || !subj) {
      return res.status(400).json({ ok: false, error: 'Missing required fields: to, subject' });
    }
    if (from && String(from).trim().toLowerCase() !== MAIL_USER.toLowerCase()) {
      return res.status(400).json({ ok:false, error:'孩子邮箱与中继登录邮箱不一致' });
    }
    if (ALLOWED_PARENT_EMAILS.length && !ALLOWED_PARENT_EMAILS.includes(toAddr.toLowerCase())) {
      return res.status(403).json({ ok: false, error: 'Recipient is not in ALLOWED_PARENT_EMAILS' });
    }

    // Domestic providers (QQ/163/Aliyun) require envelope/from address to match MAIL_USER
    const fromHeader = MAIL_FROM_NAME ? `"${MAIL_FROM_NAME.replace(/"/g, '')}" <${MAIL_USER}>` : MAIL_USER;
    const mailAttachments = Array.isArray(attachments)
      ? attachments
          .filter(a => a && a.contentBase64)
          .map(a => ({
            filename: String(a.name || 'attachment.bin'),
            content: Buffer.from(String(a.contentBase64), 'base64'),
            contentType: String(a.mime || 'application/octet-stream')
          }))
      : [];

    const mail = {
      from: fromHeader,
      to: toAddr,
      subject: subj,
      text: String(text || ''),
      ...(html ? { html: String(html) } : {}),
      ...(inReplyTo ? { inReplyTo: String(inReplyTo), references: String(inReplyTo) } : {}),
      attachments: mailAttachments
    };
    const send = async () => {
      const info = await transporter.sendMail({ ...mail, ...(messageId ? {messageId:`<${messageId}@${MAIL_USER.split('@').at(-1)}>`} : {}) });
      return {ok:true,remoteMessageId:info.messageId,sentAt:new Date().toISOString()};
    };
    const receipt = messageId ? await sendOnce(String(messageId), mail, send) : await send();
    res.json(receipt);
  } catch (err) {
    console.error('[SEND ERROR]', err);
    res.status(err?.status || 500).json({ ok: false, error: err?.message || 'SMTP send failed' });
  }
});

app.get('/api/mail/inbox', async (req, res) => {
  try {
    const toFilter = String(req.query.to || '').trim().toLowerCase();
    if (toFilter && toFilter !== MAIL_USER.toLowerCase()) return res.status(400).json({ok:false,error:'孩子邮箱与中继登录邮箱不一致'});
    const fetchedAt = new Date().toISOString();
    const messages = await runSerializedInbox(async () => {
      const client = new ImapFlow({
        host: IMAP_HOST,
        port: IMAP_PORT,
        secure: IMAP_SECURE,
        auth: { user: MAIL_USER, pass: MAIL_PASS },
        logger: false,
        clientInfo: {
          name: 'youth-island-mail-relay',
          version: SERVER_VERSION,
          vendor: 'LifelongIslander'
        }
      });

      const fromFilter = String(req.query.from || '').trim().toLowerCase();
      const sinceRaw = String(req.query.since || '').trim();
      const parsedSince = sinceRaw && !Number.isNaN(Date.parse(sinceRaw)) ? Date.parse(sinceRaw) : NaN;
      // Guard against client clocks ahead of server time & allow generous 24h overlap (client deduplicates by remoteMessageId)
      const nowMs = Date.now();
      const sinceDate = Number.isFinite(parsedSince) && parsedSince <= nowMs + 300000
        ? new Date(parsedSince)
        : new Date(nowMs - INBOX_DEFAULT_DAYS * 86400000);
      const imapSinceDate = new Date(sinceDate.getTime() - 86400000);

      await client.connect();
      try {
        // Required by 163 / 126 / Yeah.net IMAP servers before opening INBOX
        if (typeof client.id === 'function') {
          await client.id({ name: 'youth-island-mail-relay', version: SERVER_VERSION }).catch(() => {});
        }
        const lock = await client.getMailboxLock('INBOX');
        try {
          const collected = [];
          for await (const msg of client.fetch({ since: imapSinceDate }, { uid: true, envelope: true, internalDate: true, source: true })) {
            const parsed = await simpleParser(msg.source);
            const fromEntry = parsed.from?.value?.[0] || {};
            const fromAddr = String(fromEntry.address || '').trim();
            const fromLower = fromAddr.toLowerCase();
            if (fromFilter && fromLower !== fromFilter) continue;
            if (ALLOWED_PARENT_EMAILS.length && !ALLOWED_PARENT_EMAILS.includes(fromLower)) continue;

            const arrivalDate = msg.internalDate || parsed.date || new Date();
            if (arrivalDate.getTime() < imapSinceDate.getTime()) continue;

            const bodyText = (parsed.text || '').trim() || stripHtml(parsed.html || '');
            collected.push({
              remoteMessageId: parsed.messageId || `<imap-uid-${msg.uid}@${IMAP_HOST}>`,
              inReplyTo: String(parsed.inReplyTo || ''),
              references: parsed.references || [],
              from: fromAddr,
              to: String(parsed.to?.value?.[0]?.address || MAIL_USER),
              senderName: String(fromEntry.name || '家长').trim() || '家长',
              subject: String(parsed.subject || '').trim(),
              text: bodyText,
              receivedAt: arrivalDate.toISOString()
            });
          }
          collected.sort((a, b) => a.receivedAt.localeCompare(b.receivedAt));
          return collected.slice(-INBOX_MAX_MESSAGES);
        } finally {
          lock.release();
        }
      } finally {
        await client.logout().catch(() => {});
      }
    });

    res.json({ ok: true, messages, fetchedAt });
  } catch (err) {
    console.error('[INBOX ERROR]', err);
    res.status(500).json({ ok: false, error: err?.message || 'IMAP fetch failed' });
  }
});

const server = app.listen(PORT, HOST, () => {
  console.log(`[youth-island-mail-relay v${SERVER_VERSION}] listening on http://${HOST}:${PORT} (user=${MAIL_USER})`);
});

function shutdown(signal) {
  console.log(`[youth-island-mail-relay] received ${signal}, shutting down...`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 5000).unref();
}
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
