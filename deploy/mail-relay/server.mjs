import 'dotenv/config';
import crypto from 'node:crypto';
import express from 'express';
import nodemailer from 'nodemailer';
import { ImapFlow } from 'imapflow';
import { simpleParser } from 'mailparser';
import { createRelayOutbox } from './outbox.mjs';
import { inboxWindow, nextInboxCursor, inboxCandidateUids, describeInboxAttachment } from './inbox.mjs';

const SERVER_VERSION = '1.3.0';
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

function parentAllowed(address, query) {
  const from = String(address || '').trim().toLowerCase();
  const filter = String(query.from || '').trim().toLowerCase();
  return Boolean(from&&(!filter||from===filter)&&(!ALLOWED_PARENT_EMAILS.length||ALLOWED_PARENT_EMAILS.includes(from)));
}

function validateInboxAccount(query) {
  const to = String(query.to || '').trim().toLowerCase();
  if (to&&to!==MAIL_USER.toLowerCase()) throw Object.assign(new Error('孩子邮箱与中继登录邮箱不一致'),{status:400});
}

function withInbox(task) {
  return runSerializedInbox(async () => {
    const client = new ImapFlow({
      host: IMAP_HOST,
      port: IMAP_PORT,
      secure: IMAP_SECURE,
      auth: {user:MAIL_USER,pass:MAIL_PASS},
      logger: false,
      connectionTimeout:15000,
      greetingTimeout:15000,
      socketTimeout:30000,
      clientInfo: {name:'youth-island-mail-relay',version:SERVER_VERSION,vendor:'LifelongIslander'}
    });
    await client.connect();
    try {
      // Required by 163 / 126 / Yeah.net IMAP servers before opening INBOX.
      if (typeof client.id === 'function') {
        await client.id({name:'youth-island-mail-relay',version:SERVER_VERSION}).catch(()=>{});
      }
      const lock = await client.getMailboxLock('INBOX');
      try {
        return await task(client);
      } finally {
        lock.release();
      }
    } finally {
      await client.logout().catch(()=>{});
    }
  });
}

app.get('/api/mail/inbox', async (req, res) => {
  try {
    validateInboxAccount(req.query);
    const result = await withInbox(async client => {
      const page = inboxWindow(req.query, client.mailbox.uidValidity, client.mailbox.uidNext, INBOX_DEFAULT_DAYS);
      const query = {since:new Date(Math.max(0, page.since - 86400000))};
      if (req.query.from) query.from = String(req.query.from).trim();
      const uids = page.high ? await client.search(query,{uid:true}) : [];
      const paged = req.query.paged === '1';
      const candidates = paged ? inboxCandidateUids(uids || [],page,INBOX_MAX_MESSAGES)
        : (uids || []).filter(uid=>uid<=page.high).sort((a,b)=>a-b).slice(-INBOX_MAX_MESSAGES);
      const batch = candidates.slice(0,INBOX_MAX_MESSAGES);
      const messages = [];
      if (batch.length) {
          for await (const msg of client.fetch(batch.join(','), {uid:true,internalDate:true,source:true}, {uid:true})) {
            const parsed = await simpleParser(msg.source);
            const fromEntry = parsed.from?.value?.[0] || {};
            const fromAddr = String(fromEntry.address || '').trim();
            if (!parentAllowed(fromAddr,req.query)) continue;
            const arrivalDate = msg.internalDate || parsed.date || new Date(page.fetchedAt);
            if (arrivalDate.getTime() < page.since) continue;

            const bodyText = (parsed.text || '').trim() || stripHtml(parsed.html || '');
            messages.push({
              remoteMessageId: parsed.messageId || `<imap-uid-${msg.uid}@${IMAP_HOST}>`,
              inReplyTo: String(parsed.inReplyTo || ''),
              references: parsed.references || [],
              from: fromAddr,
              to: String(parsed.to?.value?.[0]?.address || MAIL_USER),
              senderName: String(fromEntry.name || '家长').trim() || '家长',
              subject: String(parsed.subject || '').trim(),
              text: bodyText,
              receivedAt: arrivalDate.toISOString(),
              attachments: (parsed.attachments || []).map((attachment,index)=>({
                ...describeInboxAttachment(attachment,index),uid:msg.uid,uidValidity:page.validity
              }))
            });
          }
      }
      const nextCursor=candidates.length>batch.length?nextInboxCursor(page,batch.at(-1)):'';
      return {messages,fetchedAt:new Date(page.fetchedAt).toISOString(),nextCursor};
    });
    res.json({ok:true,...result});
  } catch (err) {
    console.error('[INBOX ERROR]', err);
    res.status(err?.status || 500).json({ ok: false, error: err?.message || 'IMAP fetch failed' });
  }
});

app.get('/api/mail/attachment', async (req,res) => {
  try {
    validateInboxAccount(req.query);
    const uid = Number(req.query.uid), index = Number(req.query.index);
    if (!Number.isSafeInteger(uid)||uid<=0||!Number.isSafeInteger(index)||index<0||!req.query.from) {
      return res.status(400).json({ok:false,error:'邮件附件编号无效'});
    }
    const item = await withInbox(async client => {
      if (String(client.mailbox.uidValidity)!==String(req.query.validity)) return null;
      const message=await client.fetchOne(uid,{source:true},{uid:true});
      if (!message?.source) return null;
      const parsed=await simpleParser(message.source);
      if (!parentAllowed(parsed.from?.value?.[0]?.address,req.query)) return null;
      const attachment=parsed.attachments?.[index];
      return attachment&&describeInboxAttachment(attachment,index).available?attachment:null;
    });
    if (!item) return res.status(404).json({ok:false,error:'无法取得这份原件，请在原邮件中查看'});
    res.setHeader('Cache-Control','no-store');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.type('application/octet-stream').send(item.content);
  } catch (err) {
    console.error('[ATTACHMENT ERROR]',err);
    res.status(err?.status || 500).json({ok:false,error:err?.message || '读取原件失败'});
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
