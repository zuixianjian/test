# 终身岛民邮件中继接口（中继 1.3.0）

为了让 Obsidian **桌面端与安卓移动端** 都能稳定、安全地使用真实电子邮箱进行亲子家书与**悬赏契约**交互（绕开移动端无原生 TCP/TLS Socket 及浏览器 CORS 限制），插件通过 Obsidian `requestUrl` 统一对接你的自建 HTTP/HTTPS 邮件中继服务器。

---

## 1. 鉴权方式

所有请求均携带（若在插件设置中填写了 Token）：

```http
Authorization: Bearer <your-relay-api-token>
Content-Type: application/json
```

---

## 2. 中继接口

### 2.1 健康检查：`GET /api/health`

插件设置页点击 **「🔌 测试中继连接」** 时调用。

**返回示例（HTTP 200）**：
```json
{
  "ok": true,
  "serverVersion": "1.3.0"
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
- `paged=1` 开启分页。带 `nextCursor` 的响应还有后续页，保持其他参数并将其作为 `cursor` 继续请求。
- `fetchedAt` 是此次分页快照的时间。只有全部页面读取成功才更新收信进度。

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
      "receivedAt": "2026-12-05T15:02:11.000Z",
      "attachments": [
        {"uid": 51, "uidValidity": "18", "index": 0, "name": "活动照片.jpg", "mime": "image/jpeg", "size": 512000, "available": true}
      ]
    }
  ],
  "fetchedAt": "2026-12-05T15:10:00.000Z",
  "nextCursor": ""
}
```

### 2.4 获取来信原件 `GET /api/mail/attachment`

使用同一收发邮箱和授权令牌，传入原件目录里的 `uid`、`index`，以及 `validity`（目录中的 `uidValidity`）。支持的照片、视频和音频以二进制返回，单份最多 15 MiB。格式不支持或超限的文件在邮件里列出名称及说明，原件可通过邮箱查看。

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
   - 家长回复最新成果汇总，在正文明确写「已达标」或「核验通过」。鼓励寄语和另起一行的 `奖励：xxx` 可以一并填写。孩子确认核验、实际收到奖励并发出签收信后，契约与物证收入成就馆。
   - 家长可以在正文写「未达标」「未完成」或「未通过」并附建议。孩子确认后，这次契约以未达标结案。

---

## 4. 部署

请使用仓库维护的 [邮件中继 1.3.0 部署模板](../deploy/mail-relay/README.md)。
