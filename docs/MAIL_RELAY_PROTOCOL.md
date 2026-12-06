# 📮 终身岛民 · 自建邮件中继服务器接口协议（v1.7.0）

为了让 Obsidian **桌面端与安卓移动端** 都能稳定、安全地使用真实电子邮箱进行亲子家书与**悬赏契约**交互（绕开移动端无原生 TCP/TLS Socket 及浏览器 CORS 限制），插件通过 Obsidian `requestUrl` 统一对接你的自建 HTTP/HTTPS 邮件中继服务器。

---

## 1. 鉴权方式

所有请求均携带（若在插件设置中填写了 Token）：

```http
Authorization: Bearer <your-relay-api-token>
Content-Type: application/json
```

---

## 2. 三个标准接口

### 2.1 健康检查：`GET /api/health`

插件设置页点击 **「🔌 测试中继连接」** 时调用。

**返回示例（HTTP 200）**：
```json
{
  "ok": true,
  "serverVersion": "1.0.0"
}
```

---

### 2.2 发送邮件：`POST /api/mail/send`

孩子写信、悬赏揭榜回信、或**附带实测照片/视频交卷请家长核验**时调用。

**请求体 JSON**：
```json
{
  "messageId": "mail-msg-...",
  "threadId": "mail-thread-...",
  "inReplyTo": "<optional-remote-message-id>",
  "from": "kid@example.com",
  "to": "parent@example.com",
  "subject": "悬赏交卷请核验：连续10天跳绳 [YI-BOUNTY:bounty-123] [YI-THREAD:mail-thread-456] [YI-ACTION:submit]",
  "text": "爸爸妈妈好！我已经完成了亲子悬赏挑战...",
  "category": "bounty",
  "metadata": {
    "bountyId": "bounty-123",
    "threadId": "mail-thread-456",
    "action": "submit"
  },
  "attachments": [
    {
      "id": "media-1",
      "name": "jump-rope.jpg",
      "mime": "image/jpeg",
      "size": 124800,
      "contentBase64": "/9j/4AAQSkZJRgABAQ..."
    }
  ]
}
```

**返回示例（HTTP 200）**：
```json
{
  "ok": true,
  "remoteMessageId": "<20261205.abc@smtp.example.com>",
  "sentAt": "2026-12-05T14:20:00.000Z"
}
```
> 若发送失败，请返回 `{"ok": false, "error": "具体错误原因"}`（或非 2xx 状态码），插件会如实将邮件标记为 **「⚠️ 发送失败（可重试）」**，绝不假报发送成功。

---

### 2.3 拉取家长来信：`GET /api/mail/inbox`

插件点击 **「🔄 收取家长邮件」** 或定时轮询时调用。

**查询参数**：
- `since`：ISO 时间戳（上次拉取时间，首次为空）
- `to`：孩子邮箱（如 `kid@example.com`）
- `from`：家长邮箱（如 `parent@example.com`）

**返回示例（HTTP 200）**：
```json
{
  "ok": true,
  "messages": [
    {
      "remoteMessageId": "<parent-reply-001@mail.example.com>",
      "inReplyTo": "<20261205.abc@smtp.example.com>",
      "from": "parent@example.com",
      "to": "kid@example.com",
      "senderName": "爸爸",
      "subject": "Re: 悬赏交卷请核验：连续10天跳绳 [YI-BOUNTY:bounty-123] [YI-THREAD:mail-thread-456]",
      "text": "太棒了！爸爸看了你拍的视频，动作越来越稳，周末我们去天文馆露营！",
      "receivedAt": "2026-12-05T15:02:11.000Z"
    }
  ]
}
```

---

## 3. 家长邮箱发榜 → 孩子应战与到期成果汇总 → 家长邮件发奖完整约定

平板端作为孩子端，**不提供平板自行发布悬赏或自行打勾核准**，完整闭环由家长真实邮件驱动：

1. **① 家长通过邮件发布悬赏**：家长直接给孩子邮箱发一封新邮件，主题以 `悬赏：` 或 `亲子挑战：` 开头（或带 `[YI-BOUNTY:NEW]`），正文格式：
   ```text
   主题：悬赏：连续7天独立整理书桌

   验收标准：每天晚饭后 10 分钟内整理完毕并拍照留痕
   心愿奖励：周末全家去自然博物馆研学
   期限：7天
   场馆：修身阁
   ```
   孩子在平板端点击 **「🔄 收取家长悬赏邮件」** 即可拆开并收下这份悬赏契约。
2. **② 孩子在平板接受挑战**：点击 **「⚔️ 接受挑战并回信」**，自动开始计时并回信通知家长。
3. **③ 契约到期（或提前完成）成果汇总发送到家长邮箱**：孩子上传挑战过程照片/视频/语音并写几句总结，点击 **「📮 汇总成果发给家长」**，插件自动汇总期间打卡记录、总结心得与全部实测附件（Base64），通过中继发往家长邮箱（主题自动携带 `[YI-BOUNTY:<bountyId>] [YI-ACTION:submit]`）。
4. **④ 家长邮件确认完成并发放奖励（或反馈继续加油）**：
   - **确认完成发放奖励**：家长直接点击「回复」写下鼓励寄语（可选写一行 `奖励：xxx` 调整或明确最终奖励名），发送后孩子在平板端点击 **「🔄 收取家长核准邮件」** → **「🏆 领取奖励并沉淀到成就馆」**，奖励与家长寄语、邮件凭证、实测物证自动沉淀入 **🏆 成就馆**。
   - **暂未达标需继续努力**：家长回复中注明 `未完成` / `未通过` / `[YI-ACTION:reject]` 并写下建议，插件会温柔提示孩子继续补充成果后再次汇总发送，不会误发奖励。

---

## 4. Node.js 极简自建中继参考实现（Express + Nodemailer + ImapFlow）

在你的 VPS / NAS / 家庭服务器上执行 `npm init -y && npm i express nodemailer imapflow mailparser`，保存为 `server.mjs` 并用 PM2 / Docker 运行：

```js
import express from 'express';
import nodemailer from 'nodemailer';
import { ImapFlow } from 'imapflow';
import { simpleParser } from 'mailparser';

const app = express();
app.use(express.json({ limit: '30mb' }));

const TOKEN = process.env.RELAY_TOKEN || 'change-me';
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT || 465),
  secure: true,
  auth: { user: process.env.MAIL_USER, pass: process.env.MAIL_PASS }
});

app.use((req, res, next) => {
  if (req.headers.authorization !== `Bearer ${TOKEN}`) return res.status(401).json({ ok: false, error: 'Unauthorized' });
  next();
});

app.get('/api/health', (req, res) => res.json({ ok: true, serverVersion: '1.0.0' }));

app.post('/api/mail/send', async (req, res) => {
  try {
    const { from, to, subject, text, inReplyTo, attachments = [] } = req.body;
    const info = await transporter.sendMail({
      from: from || process.env.MAIL_USER,
      to, subject, text, inReplyTo,
      attachments: attachments.filter(a => a.contentBase64).map(a => ({
        filename: a.name, content: Buffer.from(a.contentBase64, 'base64'), contentType: a.mime
      }))
    });
    res.json({ ok: true, remoteMessageId: info.messageId, sentAt: new Date().toISOString() });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.get('/api/mail/inbox', async (req, res) => {
  const client = new ImapFlow({
    host: process.env.IMAP_HOST,
    port: Number(process.env.IMAP_PORT || 993),
    secure: true,
    auth: { user: process.env.MAIL_USER, pass: process.env.MAIL_PASS }
  });
  try {
    await client.connect();
    await client.mailboxOpen('INBOX');
    const sinceDate = req.query.since ? new Date(String(req.query.since)) : new Date(Date.now() - 14 * 86400000);
    const messages = [];
    for await (const msg of client.fetch({ since: sinceDate }, { source: true })) {
      const parsed = await simpleParser(msg.source);
      const fromAddr = parsed.from?.value?.[0]?.address || '';
      if (req.query.from && fromAddr.toLowerCase() !== String(req.query.from).toLowerCase()) continue;
      messages.push({
        remoteMessageId: parsed.messageId || String(msg.uid),
        inReplyTo: parsed.inReplyTo || '',
        from: fromAddr,
        to: parsed.to?.value?.[0]?.address || '',
        senderName: parsed.from?.value?.[0]?.name || '家长',
        subject: parsed.subject || '',
        text: (parsed.text || '').trim(),
        receivedAt: (parsed.date || new Date()).toISOString()
      });
    }
    await client.logout();
    res.json({ ok: true, messages });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.listen(Number(process.env.PORT || 8787), () => console.log('Youth Island Mail Relay listening'));
```
