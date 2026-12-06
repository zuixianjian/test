// Real parent-child email interaction via user's self-hosted HTTP relay + Vault Markdown archive.
let familyMailDraft = null, familyMailUiState = { filter: 'all', activeThreadId: '' }, familyMailPollTimer = null;

function familyMailRelayBridge() { return window.__islandMailRelay || null; }
function familyMailConfig() {
  const bridge = familyMailRelayBridge();
  if (bridge && typeof bridge.getConfig === 'function') return bridge.getConfig();
  const local = familyMailboxState().localConfig || {};
  const baseUrl = String(local.relayBaseUrl || '').trim().replace(/\/+$/, '');
  const childEmail = String(local.childEmail || '').trim();
  const parentEmail = String(local.parentEmail || '').trim();
  return {
    configured: Boolean(baseUrl && childEmail && parentEmail),
    relayBaseUrl: baseUrl,
    hasToken: Boolean(String(local.relayApiToken || '').trim()),
    childEmail,
    parentEmail,
    childName: String(local.childName || '小岛民').trim() || '小岛民',
    parentName: String(local.parentName || '爸爸妈妈').trim() || '爸爸妈妈',
    autoSyncIntervalMinutes: Number(local.autoSyncIntervalMinutes || 0)
  };
}
function familyMailboxState() { return ensureMailboxOnState(getDomainState()); }
function familyMailUnreadCount() {
  return (familyMailboxState().messages || []).filter(m => m.direction === 'inbound' && !m.read).length;
}
function updateMailboxLauncherBadge() {
  const badge = document.getElementById('mailbox-unread-badge');
  if (!badge) return;
  const count = familyMailUnreadCount();
  badge.textContent = count > 99 ? '99+' : String(count);
  badge.hidden = count <= 0;
}
function installFamilyMailboxEntry() {
  const launcher = document.getElementById('home-island-launcher');
  if (!launcher) return;
  let btn = document.getElementById('launcher-btn-mailbox');
  if (!btn) {
    btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'launcher-btn-mailbox';
    btn.className = 'a-my-island-plugin-launcher-button is-bottom-module';
    btn.onclick = () => openFamilyMailbox('all', '');
    btn.title = '打开亲子信箱（通过自建邮件中继与家长真实收发家书与悬赏回执）';
    btn.innerHTML = '<span class="a-my-island-plugin-launcher-icon">📮</span><span class="a-my-island-plugin-launcher-label">亲子信箱</span><span id="mailbox-unread-badge" class="mailbox-unread-badge" hidden>0</span>';
    const treeBtn = document.getElementById('launcher-btn-tree');
    if (treeBtn && treeBtn.nextSibling) launcher.insertBefore(btn, treeBtn.nextSibling);
    else launcher.appendChild(btn);
  }
  updateMailboxLauncherBadge();
}
function openFamilyMailSettings() {
  const cfg = familyMailConfig();
  growthDialog('family-mail-settings-dialog', '⚙️ 自建邮件中继与亲子邮箱配置',
    '<p class="growth-muted">在这里直接配置你的自建邮件中继服务器与亲子双方邮箱，保存后立即同步到插件配置，桌面端与安卓端均可直接使用。</p>'
    + '<label class="growth-field">自建邮件中继服务地址（Relay Base URL）<input id="mail-cfg-url" type="url" value="' + escapeIslandText(cfg.relayBaseUrl) + '" placeholder="https://mail-relay.example.com"></label>'
    + '<label class="growth-field">中继访问令牌（Bearer Token）<input id="mail-cfg-token" type="password" value="" placeholder="' + (cfg.hasToken ? '已保存访问令牌（留空保持不变，输入新值则覆盖）' : '输入自建中继 Bearer Token（选填）') + '"></label>'
    + '<div class="growth-two-col">'
    + '<label class="growth-field">孩子电子邮箱<input id="mail-cfg-child-email" type="email" value="' + escapeIslandText(cfg.childEmail) + '" placeholder="kid@example.com"></label>'
    + '<label class="growth-field">家长电子邮箱<input id="mail-cfg-parent-email" type="email" value="' + escapeIslandText(cfg.parentEmail) + '" placeholder="parent@example.com"></label>'
    + '</div>'
    + '<div class="growth-two-col">'
    + '<label class="growth-field">孩子称呼<input id="mail-cfg-child-name" type="text" maxlength="20" value="' + escapeIslandText(cfg.childName) + '" placeholder="小岛民"></label>'
    + '<label class="growth-field">家长称呼<input id="mail-cfg-parent-name" type="text" maxlength="20" value="' + escapeIslandText(cfg.parentName) + '" placeholder="爸爸妈妈"></label>'
    + '</div>'
    + '<label class="growth-field">自动收取家长新邮件频率<select id="mail-cfg-interval">'
    + [['0', '仅手动收取'], ['5', '每 5 分钟'], ['15', '每 15 分钟'], ['30', '每 30 分钟']].map(([v, l]) => '<option value="' + v + '"' + (String(cfg.autoSyncIntervalMinutes || 0) === v ? ' selected' : '') + '>' + l + '</option>').join('')
    + '</select></label>'
    + '<p id="mail-cfg-status" role="status" class="growth-muted"></p>'
    + '<div class="mailbox-toolbar">'
    + growthAction('💾 保存邮箱配置', 'saveFamilyMailSettingsForm()')
    + growthAction('🔌 保存并测试中继连接', 'testFamilyMailSettingsForm()', true)
    + growthAction('📘 发送交互格式给家长', 'sendParentMailFormatGuide(true)', true)
    + (familyMailRelayBridge()?.openSettings ? growthAction('打开 Obsidian 插件设置页', 'familyMailRelayBridge().openSettings()', true) : '')
    + '</div>'
    + '<details class="child-optional"><summary>📖 查看自建中继 3 个标准接口</summary>'
    + '<p class="growth-muted">所有请求带 <code>Authorization: Bearer &lt;token&gt;</code>：<br>'
    + '1. <code>GET /api/health</code> → <code>{"ok":true}</code><br>'
    + '2. <code>POST /api/mail/send</code> → 接收 <code>{from,to,subject,text,inReplyTo,attachments}</code>，返回 <code>{"ok":true,"remoteMessageId":"..."}</code><br>'
    + '3. <code>GET /api/mail/inbox?since=&amp;to=&amp;from=</code> → 返回 <code>{"ok":true,"messages":[...]}</code></p>'
    + '</details>');
  return true;
}
function resetFamilyMailPollTimer() {
  const minutes = Number(familyMailConfig().autoSyncIntervalMinutes || 0);
  if (familyMailPollTimer) { clearInterval(familyMailPollTimer); familyMailPollTimer = null; }
  if (minutes > 0 && familyMailConfig().configured) {
    familyMailPollTimer = setInterval(() => { if (document.visibilityState !== 'hidden') void syncFamilyMailboxInbox({ silent: true }); }, minutes * 60000);
  }
}
async function saveFamilyMailSettingsForm(silentToast = false) {
  const statusEl = document.getElementById('mail-cfg-status');
  const patch = {
    relayBaseUrl: document.getElementById('mail-cfg-url')?.value.trim() || '',
    relayApiToken: document.getElementById('mail-cfg-token')?.value.trim() || '',
    childEmail: document.getElementById('mail-cfg-child-email')?.value.trim() || '',
    parentEmail: document.getElementById('mail-cfg-parent-email')?.value.trim() || '',
    childName: document.getElementById('mail-cfg-child-name')?.value.trim() || '小岛民',
    parentName: document.getElementById('mail-cfg-parent-name')?.value.trim() || '爸爸妈妈',
    autoSyncIntervalMinutes: Number(document.getElementById('mail-cfg-interval')?.value || 0)
  };
  if (patch.relayBaseUrl && !/^https?:\/\//i.test(patch.relayBaseUrl)) {
    if (statusEl) { statusEl.className = 'batch-error'; statusEl.textContent = '中继服务地址必须以 http:// 或 https:// 开头。'; }
    return false;
  }
  try {
    const bridge = familyMailRelayBridge();
    if (bridge && typeof bridge.saveConfig === 'function') {
      await bridge.saveConfig(patch);
    } else {
      const box = familyMailboxState();
      const prev = box.localConfig || {};
      box.localConfig = { ...prev, ...patch, relayApiToken: patch.relayApiToken || prev.relayApiToken || '' };
      notifyIslandStateChanged();
    }
    resetFamilyMailPollTimer();
    refreshOpenMailViews();
    if (statusEl) { statusEl.className = 'mail-relay-pill is-ready'; statusEl.textContent = '✅ 已保存自建邮件中继与亲子邮箱配置！'; }
    if (!silentToast) showIslandToast('✅ 亲子邮箱与自建中继配置已保存！');
    return true;
  } catch (error) {
    if (statusEl) { statusEl.className = 'batch-error'; statusEl.textContent = '保存失败：' + (error?.message || String(error)); }
    return false;
  }
}
async function testFamilyMailSettingsForm() {
  const saved = await saveFamilyMailSettingsForm(true);
  if (!saved) return false;
  const statusEl = document.getElementById('mail-cfg-status');
  const bridge = familyMailRelayBridge();
  if (!bridge || typeof bridge.testConnection !== 'function') {
    if (statusEl) { statusEl.className = 'mail-relay-pill is-warn'; statusEl.textContent = '配置已保存；当前为离线预览环境，请在 Obsidian 中测试真实中继连接。'; }
    return false;
  }
  if (statusEl) { statusEl.className = 'growth-muted'; statusEl.textContent = '正在向自建中继发送健康检查请求…'; }
  const res = await bridge.testConnection();
  if (statusEl) {
    statusEl.className = res?.ok ? 'mail-relay-pill is-ready' : 'batch-error';
    statusEl.textContent = res?.ok ? '✅ 自建中继连接成功：' + (res.detail || '正常') : '❌ 连接失败：' + (res?.detail || '请检查中继地址与 Token');
  }
  showIslandToast(res?.ok ? '✅ 邮件中继连接成功！' : '❌ 邮件中继连接失败：' + (res?.detail || ''));
  return !!(res && res.ok);
}
async function mailUint8ToBase64(bytes) {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  return btoa(binary);
}
async function buildRelayAttachmentPayloads(mediaList = []) {
  const out = [];
  for (const m of mediaList || []) {
    if (!m || !m.path) continue;
    const item = { id: m.id || '', name: m.name || 'attachment', mime: m.mime || m.type || 'application/octet-stream', size: Number(m.size || 0) };
    if (typeof window.__readIslandAttachment === 'function' && item.size <= 15 * 1024 * 1024) {
      try {
        const buf = await window.__readIslandAttachment(m.path);
        item.contentBase64 = await mailUint8ToBase64(new Uint8Array(buf));
      } catch {}
    }
    out.push(item);
  }
  return out;
}
async function dispatchLocalMailMessage(localMessageId) {
  const state = getDomainState(), box = familyMailboxState(), msg = box.messages.find(m => m.id === localMessageId);
  if (!msg) return false;
  const bridge = familyMailRelayBridge(), cfg = familyMailConfig();
  if (!bridge || typeof bridge.send !== 'function' || !cfg.configured) {
    markMailSendResult(state, localMessageId, { ok: false, error: '尚未配置自建邮件中继地址或收发邮箱，邮件已安全暂存本地，请配置后点「重试发送」。' });
    notifyIslandStateChanged();
    refreshOpenMailViews();
    return false;
  }
  msg.status = 'sending';
  msg.from = msg.from || cfg.childEmail;
  msg.to = msg.to || cfg.parentEmail;
  notifyIslandStateChanged();
  refreshOpenMailViews();
  const attachments = await buildRelayAttachmentPayloads(msg.media);
  const res = await bridge.send({
    messageId: msg.id,
    threadId: msg.threadId,
    inReplyTo: msg.inReplyTo || undefined,
    from: msg.from,
    to: msg.to,
    subject: msg.subject,
    text: msg.body,
    category: msg.category,
    metadata: msg.metadata || {},
    attachments
  });
  markMailSendResult(state, localMessageId, res);
  if (res && res.ok) {
    if (msg.bountyId && msg.action === 'submit') {
      const linkedBounty = (state.bounties || []).find(b => b.id === msg.bountyId);
      if (linkedBounty && linkedBounty.status === 'accepted') {
        linkedBounty.submittedAt = msg.sentAt || new Date().toISOString();
        linkedBounty.submittedMailId = msg.remoteMessageId || msg.id;
      }
    }
    domainEvent('mail.sent', msg.id, '寄出一封亲子邮件《' + msg.displaySubject + '》', { threadId: msg.threadId, bountyId: msg.bountyId || null });
    showIslandToast('📮 邮件已通过自建中继真实发出！');
  } else {
    showIslandToast('⚠️ 发送未完成：' + (res?.error || '请检查自建中继网络'));
  }
  notifyIslandStateChanged();
  refreshOpenMailViews();
  return !!(res && res.ok);
}
async function syncFamilyMailboxInbox(options = {}) {
  const bridge = familyMailRelayBridge(), cfg = familyMailConfig(), box = familyMailboxState();
  if (!bridge || typeof bridge.fetchInbox !== 'function' || !cfg.configured) {
    box.lastSyncError = '尚未配置自建邮件中继服务器地址或亲子邮箱。';
    if (!options.silent) showIslandToast('请先在插件设置里配置自建邮件中继与邮箱地址。');
    refreshOpenMailViews();
    return { ok: false, added: 0 };
  }
  const res = await bridge.fetchInbox(box.lastFetchedAt || '');
  if (!res || !res.ok) {
    box.lastSyncError = String(res?.error || '无法连接自建邮件中继服务器');
    if (!options.silent) showIslandToast('收取邮件失败：' + box.lastSyncError);
    notifyIslandStateChanged();
    refreshOpenMailViews();
    return { ok: false, added: 0 };
  }
  const added = ingestRemoteInboxMessages(getDomainState(), res.messages || [], res.fetchedAt || new Date().toISOString());
  for (const msg of added) {
    domainEvent('mail.received', msg.id, '收到家长来信《' + msg.displaySubject + '》', { threadId: msg.threadId, bountyId: msg.bountyId || null });
  }
  notifyIslandStateChanged();
  updateMailboxLauncherBadge();
  refreshOpenMailViews();
  if (options.reopenBounty && document.getElementById('bounty-modal-backdrop')?.style.display !== 'none') renderBountyModalAndBillboard();
  if (options.refreshPrinciples && typeof refreshPrincipleList === 'function') refreshPrincipleList();
  if (!options.silent) showIslandToast(added.length ? '📩 收到 ' + added.length + ' 封家长新邮件！' : '已检查收件箱，暂时没有新邮件。');
  return { ok: true, added: added.length };
}
function refreshOpenMailViews() {
  updateMailboxLauncherBadge();
  if (document.getElementById('family-mailbox-dialog')) renderFamilyMailboxBody();
  if (document.getElementById('jiafeng-inbox-dialog') && typeof renderJiafengInboxModalBody === 'function') renderJiafengInboxModalBody();
  if (document.getElementById('bounty-modal-backdrop')?.style.display !== 'none') renderBountyMailPanel();
  if (document.getElementById('principles-workspace') && typeof refreshPrincipleList === 'function') refreshPrincipleList();
}
function renderFamilyMailDraftMedia() {
  const box = document.getElementById('family-mail-draft-media');
  if (!box) return;
  const list = familyMailDraft?.media || [];
  box.innerHTML = list.length ? list.map(m => '<span class="mail-attachment-pill"><button type="button" class="growth-button is-secondary" onclick="openDomainMedia(' + escapeIslandText(JSON.stringify(m.id)) + ')">📎 ' + escapeIslandText(m.name) + '</button><button type="button" class="mail-attachment-remove" onclick="removeFamilyMailDraftMedia(' + escapeIslandText(JSON.stringify(m.id)) + ')" aria-label="移除附件">✕</button></span>').join('') : '<p class="growth-muted">可以直接拍照、选图或录一段语音随邮件发给家长。</p>';
}
function removeFamilyMailDraftMedia(id) {
  if (!familyMailDraft) return;
  familyMailDraft.media = (familyMailDraft.media || []).filter(m => m.id !== id);
  renderFamilyMailDraftMedia();
}
function openComposeFamilyMail(preset = {}) {
  const cfg = familyMailConfig();
  familyMailDraft = {
    id: domainId('mail-draft'),
    threadId: preset.threadId || '',
    inReplyTo: preset.inReplyTo || '',
    bountyId: preset.bountyId || '',
    action: preset.action || '',
    category: preset.category || (preset.bountyId ? 'bounty' : 'share'),
    to: preset.to || cfg.parentEmail || '',
    subject: preset.subject || '',
    body: preset.body || '',
    media: Array.isArray(preset.media) ? [...preset.media] : [],
    sourceRefs: Array.isArray(preset.sourceRefs) ? [...preset.sourceRefs] : []
  };
  const cfgBanner = cfg.configured
    ? '<p class="mail-relay-pill is-ready">🟢 将经自建中继从 <strong>' + escapeIslandText(cfg.childEmail) + '</strong> 发往 <strong>' + escapeIslandText(cfg.parentEmail) + '</strong></p>'
    : '<p class="mail-relay-pill is-warn">🟡 尚未配置自建邮件中继：现在写好的信会安全暂存本地，配置好后可一键重试发送。' + growthAction('⚙️ 去配置中继', 'openFamilyMailSettings()', true) + '</p>';
  growthDialog('family-mail-compose', preset.dialogTitle || '✍️ 给爸爸妈妈写一封信',
    cfgBanner
    + '<div class="growth-two-col">'
    + '<label class="growth-field">信件主题<input id="family-mail-subject" type="text" maxlength="120" value="' + escapeIslandText(familyMailDraft.subject) + '" placeholder="例如：今天学会的新本领 / 悬赏交卷啦"></label>'
    + '<label class="growth-field">信件分类<select id="family-mail-category">' + Object.entries(mailCategoryMeta).map(([k, v]) => '<option value="' + k + '"' + (familyMailDraft.category === k ? ' selected' : '') + '>' + escapeIslandText(v.icon + ' ' + v.label) + '</option>').join('') + '</select></label>'
    + '</div>'
    + growthInput('family-mail-body', '想和爸爸妈妈说的话（不会打字可以直接在下面录语音或拍照片）', familyMailDraft.body)
    + '<section class="mail-compose-media"><h4>🎙️ 附带照片、视频或语音（选填）</h4>' + mediaPickerControls('mail', 'image/*,video/*,audio/*') + '<div id="family-mail-draft-media"></div></section>'
    + '<p id="family-mail-error" role="alert"></p>'
    + '<div class="mail-compose-actions">'
    + growthAction('📮 经邮件中继真实发送', 'submitComposeFamilyMail()')
    + growthAction('先存本地暂不发', 'submitComposeFamilyMail(true)', true)
    + '</div>');
  renderFamilyMailDraftMedia();
  return true;
}
async function submitComposeFamilyMail(saveOnly = false) {
  if (!familyMailDraft) return false;
  if (mediaJobs.has('mail:' + familyMailDraft.id)) { showIslandToast('附件还在保存，请稍等。'); return false; }
  const cfg = familyMailConfig();
  const subject = document.getElementById('family-mail-subject')?.value || '';
  const category = document.getElementById('family-mail-category')?.value || familyMailDraft.category;
  const body = document.getElementById('family-mail-body')?.value || '';
  let created;
  try {
    created = composeMailMessage(getDomainState(), {
      threadId: familyMailDraft.threadId,
      inReplyTo: familyMailDraft.inReplyTo,
      bountyId: familyMailDraft.bountyId,
      action: familyMailDraft.action,
      category,
      from: cfg.childEmail,
      to: familyMailDraft.to || cfg.parentEmail,
      senderName: cfg.childName,
      recipientName: cfg.parentName,
      subject,
      body,
      media: familyMailDraft.media || [],
      sourceRefs: familyMailDraft.sourceRefs || []
    });
  } catch (error) {
    const err = document.getElementById('family-mail-error');
    if (err) err.textContent = error.message;
    return false;
  }
  familyMailDraft = null;
  closeGrowthDialog('family-mail-compose');
  notifyIslandStateChanged();
  familyMailUiState.activeThreadId = created.thread.id;
  if (saveOnly) {
    showIslandToast('已保存在亲子信箱（状态：待发送），随时可以点发送。');
    refreshOpenMailViews();
    return created.message;
  }
  await dispatchLocalMailMessage(created.message.id);
  return created.message;
}
function openParentMailFormatGuide() {
  const cfg = familyMailConfig();
  const guide = buildParentMailFormatGuide(cfg);
  return openComposeFamilyMail({
    dialogTitle: '📘 发送家长邮件交互格式手册',
    category: guide.category,
    action: 'format_guide',
    subject: guide.subject,
    body: guide.body
  });
}
async function sendParentMailFormatGuide(direct = false) {
  if (document.getElementById('family-mail-settings-dialog')) {
    const saved = await saveFamilyMailSettingsForm(true);
    if (!saved) return false;
  }
  const cfg = familyMailConfig();
  if (!direct) return openParentMailFormatGuide();
  const statusEl = document.getElementById('mail-cfg-status');
  if (!cfg.configured) {
    const msg = '请先填写并保存中继服务地址、孩子邮箱与家长邮箱，再发送交互格式手册。';
    if (statusEl) { statusEl.className = 'batch-error'; statusEl.textContent = msg; }
    showIslandToast(msg);
    return false;
  }
  const guide = buildParentMailFormatGuide(cfg);
  if (statusEl) { statusEl.className = 'growth-muted'; statusEl.textContent = '正在将邮件交互格式手册发送至家长邮箱…'; }
  const created = composeMailMessage(getDomainState(), {
    category: guide.category,
    action: 'format_guide',
    from: cfg.childEmail,
    to: cfg.parentEmail,
    senderName: cfg.childName,
    recipientName: cfg.parentName,
    subject: guide.subject,
    body: guide.body
  });
  notifyIslandStateChanged();
  const ok = await dispatchLocalMailMessage(created.message.id);
  if (statusEl) {
    statusEl.className = ok ? 'mail-relay-pill is-ready' : 'batch-error';
    statusEl.textContent = ok
      ? '✅ 已将《家长邮件交互格式手册》发送至 ' + cfg.parentEmail + '！'
      : '❌ 发送失败：' + (created.message.errorMessage || '请检查中继配置与网络');
  }
  return ok ? created.message : false;
}
function openFamilyMailbox(filter = 'all', activeThreadId = '') {
  familyMailUiState.filter = filter || 'all';
  if (activeThreadId) familyMailUiState.activeThreadId = activeThreadId;
  growthDialog('family-mailbox-dialog', '📮 亲子信箱 · 真实邮件往来', '<div id="family-mailbox-body"></div>');
  renderFamilyMailboxBody();
  return true;
}
function setFamilyMailFilter(filter) {
  familyMailUiState.filter = filter || 'all';
  renderFamilyMailboxBody();
}
function selectFamilyMailThread(threadId) {
  familyMailUiState.activeThreadId = threadId;
  markThreadRead(getDomainState(), threadId);
  notifyIslandStateChanged();
  updateMailboxLauncherBadge();
  renderFamilyMailboxBody();
}
function renderFamilyMailboxBody() {
  const host = document.getElementById('family-mailbox-body');
  if (!host) return;
  const box = familyMailboxState(), cfg = familyMailConfig();
  const threads = (box.threads || []).filter(t => familyMailUiState.filter === 'all' || t.category === familyMailUiState.filter);
  const active = threads.find(t => t.id === familyMailUiState.activeThreadId) || threads[0] || null;
  if (active && active.id !== familyMailUiState.activeThreadId) familyMailUiState.activeThreadId = active.id;
  const statusBanner = cfg.configured
    ? '<div class="mail-relay-pill is-ready">🟢 自建中继已配置：<strong>' + escapeIslandText(cfg.childEmail) + '</strong> ⇄ <strong>' + escapeIslandText(cfg.parentEmail) + '</strong>' + (box.lastFetchedAt ? ' · 上次收信 ' + escapeIslandText(box.lastFetchedAt.slice(0, 16).replace('T', ' ')) : '') + '</div>'
    : '<div class="mail-relay-pill is-warn">🟡 尚未配置自建邮件中继服务器（点击右侧「配置中继」填写 URL / Token / 双方邮箱后即可真实收发）</div>';
  const tabs = [['all', '📥 全部'], ['bounty', '⚔️ 悬赏往来'], ['share', '💌 成长家书'], ['family', '🤝 家庭协商'], ['principle', '📜 行为规范'], ['inquiry', '❓ 问题讨论']];
  const threadListHtml = threads.map(t => {
    const msgs = box.messages.filter(m => m.threadId === t.id), last = msgs[msgs.length - 1], cat = mailCategoryMeta[t.category] || mailCategoryMeta.share;
    return '<button type="button" class="mailbox-thread-item' + (active?.id === t.id ? ' is-active' : '') + '" onclick="selectFamilyMailThread(' + escapeIslandText(JSON.stringify(t.id)) + ')">'
      + '<div class="mailbox-thread-top"><span>' + cat.icon + ' ' + escapeIslandText(t.subject) + '</span>' + (t.unreadCount ? '<span class="mailbox-thread-unread">' + t.unreadCount + ' 新</span>' : '') + '</div>'
      + '<small>' + escapeIslandText((last?.date || '') + ' · ' + msgs.length + ' 封 · ' + (mailStatusMeta[last?.status]?.label || '')) + '</small>'
      + '</button>';
  }).join('') || '<p class="growth-muted">这个分类下还没有书信。点上方「写一封信」或「收取家长邮件」开始互动。</p>';

  let detailHtml = '<div class="mailbox-empty-detail"><p>选择左侧一封书信查看完整往来记录，或写一封新信给爸爸妈妈。</p></div>';
  if (active) {
    const msgs = box.messages.filter(m => m.threadId === active.id).sort((a, b) => String(a.createdAt || '').localeCompare(String(b.createdAt || '')));
    const linkedBounty = active.bountyId ? getDomainState().bounties.find(b => b.id === active.bountyId) : null;
    detailHtml = '<div class="mailbox-thread-detail">'
      + '<header class="mailbox-detail-head"><div><h3>' + escapeIslandText(active.subject) + '</h3><small>' + escapeIslandText((mailCategoryMeta[active.category]?.label || '亲子书信') + (linkedBounty ? ' · 关联悬赏《' + linkedBounty.title + '》' : '')) + '</small></div>'
      + '<div class="mailbox-detail-actions">'
      + (linkedBounty ? growthAction('⚔️ 打开悬赏契约', 'closeGrowthDialog(\'family-mailbox-dialog\');selectDomainBounty(' + JSON.stringify(linkedBounty.id) + ');openBountyModal()', true) : '')
      + growthAction('↩️ 回信', 'openComposeFamilyMail(' + JSON.stringify({ threadId: active.id, bountyId: active.bountyId || '', category: active.category, subject: 'Re: ' + active.subject, inReplyTo: msgs.at(-1)?.remoteMessageId || '', dialogTitle: '↩️ 回复：' + active.subject }) + ')')
      + '</div></header>'
      + msgs.map(m => {
        const st = mailStatusMeta[m.status] || { icon: '✉️', label: m.status };
        const canAdoptBounty = m.direction === 'inbound' && linkedBounty && linkedBounty.status === 'accepted';
        const canCreateBounty = m.direction === 'inbound' && m.isNewBountyProposal && !m.adoptedForBountyId;
        const canAdoptPrinciple = m.direction === 'inbound' && m.isPrincipleProposal && !m.adoptedForPrincipleId;
        return '<article class="mailbox-msg-card is-' + escapeIslandText(m.direction) + '">'
          + '<div class="mailbox-msg-head"><strong>' + (m.direction === 'inbound' ? '📩 ' + escapeIslandText(m.senderName || '家长') : '📤 ' + escapeIslandText(m.senderName || '我') + ' → ' + escapeIslandText(m.recipientName || '家长')) + '</strong><span class="mailbox-status-pill is-' + escapeIslandText(m.status) + '">' + st.icon + ' ' + escapeIslandText(st.label) + '</span></div>'
          + '<small class="growth-muted">' + escapeIslandText((m.date || '') + (m.remoteMessageId ? ' · 邮件ID ' + m.remoteMessageId.slice(0, 24) : '')) + '</small>'
          + '<p class="mailbox-msg-body">' + escapeIslandText(m.body || '（语音/图片来信）') + '</p>'
          + (m.errorMessage ? '<p class="batch-error">' + escapeIslandText(m.errorMessage) + '</p>' : '')
          + ((m.media || []).length ? '<div class="mailbox-msg-media">' + m.media.map(f => growthAction('📎 ' + f.name, 'openDomainMedia(' + JSON.stringify(f.id) + ')', true)).join('') + '</div>' : '')
          + '<div class="mailbox-msg-actions">'
          + (['queued', 'failed'].includes(m.status) ? growthAction('🔄 经中继发送 / 重试', 'dispatchLocalMailMessage(' + JSON.stringify(m.id) + ')') : '')
          + (canAdoptBounty ? growthAction('📜 采纳这封家长来信寄语并核准悬赏', 'adoptParentReplyForBounty(' + JSON.stringify(m.id) + ')') : '')
          + (canCreateBounty ? growthAction('⚔️ 收到悬赏来信 · 生成契约并揭榜', 'adoptBountyProposalFromMail(' + JSON.stringify(m.id) + ')') : '')
          + (canAdoptPrinciple ? growthAction('🤝 同意规范约定 · 收进考察期', 'adoptPrincipleProposalFromMail(' + JSON.stringify(m.id) + ')') : '')
          + '</div></article>';
      }).join('')
      + '</div>';
  }
  host.innerHTML = statusBanner
    + (box.lastSyncError ? '<p class="batch-error">最近收信提示：' + escapeIslandText(box.lastSyncError) + '</p>' : '')
    + '<div class="mailbox-toolbar">'
    + growthAction('✍️ 写一封信', 'openComposeFamilyMail()')
    + growthAction('🔄 收取家长邮件', 'syncFamilyMailboxInbox()', true)
    + growthAction('📘 发交互格式给家长', 'openParentMailFormatGuide()', true)
    + growthAction('⚙️ 配置中继邮箱', 'openFamilyMailSettings()', true)
    + '</div>'
    + '<div class="mailbox-filter-tabs">' + tabs.map(([k, l]) => '<button type="button" class="modal-3d-btn parchment" aria-pressed="' + (familyMailUiState.filter === k) + '" onclick="setFamilyMailFilter(' + escapeIslandText(JSON.stringify(k)) + ')">' + escapeIslandText(l) + '</button>').join('') + '</div>'
    + '<div class="mailbox-split"><aside class="mailbox-thread-list">' + threadListHtml + '</aside><section class="mailbox-detail-pane">' + detailHtml + '</section></div>';
}

// === Bounty Contract Email Interaction Loop (Parent Email Publish -> Child Accept -> Due Summary Email -> Parent Email Award -> Achievement Hall) ===
function saveBountyChildSummary(value) {
  const b = window.BOUNTY_STATE;
  if (!b || b.status !== 'accepted') return;
  b.childSummary = String(value || '');
  notifyIslandStateChanged();
}
function bountyPeriodRecords(bounty) {
  if (!bounty) return [];
  const start = bounty.acceptedDate || bounty.createdDate || domainDate();
  const end = bounty.endDate || domainDate();
  const all = (getDomainState().records || []).filter(r => r && r.date >= start && r.date <= (domainDate() > end ? domainDate() : end) && !r.bountyId);
  const matching = bounty.pavilionId ? all.filter(r => r.pavilionId === bounty.pavilionId) : all;
  return matching.length ? matching : all;
}
function submitBountySummaryEmail() {
  return openBountySubmissionMail();
}
function openBountySubmissionMail() {
  const b = window.BOUNTY_STATE;
  if (!b) return false;
  const media = Array.isArray(b.evidence) ? b.evidence : [];
  const summary = String(b.childSummary || document.getElementById('bounty-child-summary-input')?.value || '').trim();
  const periodRecs = bountyPeriodRecords(b);
  if (!media.length && !summary && !periodRecs.length) {
    showIslandToast('请先上传挑战实测照片/视频/语音，或写几句成果总结，再汇总发给家长哦！');
    return false;
  }
  const totalMin = Math.floor(periodRecs.reduce((s, r) => s + (Number(r.focusSeconds) || 0), 0) / 60);
  const passedCount = periodRecs.filter(r => r.validated).length;
  const recLines = periodRecs.slice(-10).map(r => '- ' + r.date + ' ' + r.title + (r.validated ? '（已达标）' : '（真实尝试）') + (r.reflection ? '：' + String(r.reflection).slice(0, 60) : ''));
  const today = domainDate();
  const isDue = today >= (b.endDate || today);
  const existingThread = familyMailboxState().threads.find(t => t.bountyId === b.id);
  const bodyLines = [
    '爸爸妈妈好！',
    (isDue ? '契约时间已到（' + (b.acceptedDate || b.createdDate) + ' ～ ' + b.endDate + '），我把这次悬赏挑战的全部成果汇总发给你们验收：' : '我完成了这次悬赏挑战《' + b.title + '》（原定到期 ' + b.endDate + '），提前把成果汇总发给你们验收：'),
    '',
    '【契约信息】',
    '- 挑战主题：' + b.title,
    '- 验收标准：' + b.criteria,
    '- 约定心愿奖励：' + (b.reward || '共同约定'),
    '- 上传物证附件：' + media.length + ' 份',
    '- 期间相关打卡：' + periodRecs.length + ' 次（达标 ' + passedCount + ' 次，累计专注 ' + totalMin + ' 分钟）',
    ...(summary ? ['', '【我的成果总结】', summary] : []),
    ...(recLines.length ? ['', '【期间真实打卡记录】', ...recLines] : []),
    '',
    '请爸爸妈妈审阅后直接回复这封邮件确认是否完成并发放奖励（如确认通过，回复鼓励寄语即可；若需指定奖励名称可写“奖励：xxx”；若还需努力可写“未完成”并说明建议）。'
  ];
  return openComposeFamilyMail({
    dialogTitle: '📮 汇总悬赏成果发送到家长邮箱 · ' + b.title,
    category: 'bounty',
    bountyId: b.id,
    threadId: existingThread?.id || '',
    action: 'submit',
    subject: '悬赏成果汇总请核验：' + b.title,
    body: bodyLines.join('\n'),
    media: [...media]
  });
}
function acceptBountyAndComposeMail() {
  const b = window.BOUNTY_STATE;
  if (!b) return false;
  if (b.status === 'published') {
    if (typeof acceptParentBounty === 'function') acceptParentBounty();
    else if (typeof acceptBountyDemo === 'function') acceptBountyDemo();
  }
  const existingThread = familyMailboxState().threads.find(t => t.bountyId === b.id);
  return openComposeFamilyMail({
    dialogTitle: '📮 回信告知爸爸妈妈我已接受挑战 · ' + b.title,
    category: 'bounty',
    bountyId: b.id,
    threadId: existingThread?.id || '',
    action: 'accept',
    subject: '我已接受悬赏挑战：' + b.title,
    body: '爸爸妈妈好！\n我已经在平板上接受了这次悬赏挑战《' + b.title + '》（验收标准：' + b.criteria + '；约定心愿：' + (b.reward || '共同约定') + '；到期日：' + b.endDate + '）。\n挑战期间我会认真留痕，到期后把全部成果汇总发邮件给你们验收！'
  });
}
function claimBountyRewardFromMail(messageId) {
  return adoptParentReplyForBounty(messageId);
}
function adoptParentReplyForBounty(messageId) {
  const state = getDomainState(), box = familyMailboxState(), msg = box.messages.find(m => m.id === messageId);
  if (!msg) return false;
  const bounty = state.bounties.find(b => b.id === msg.bountyId) || window.BOUNTY_STATE;
  if (!bounty) { showIslandToast('没有找到对应的悬赏契约。'); return false; }
  if (bounty.status !== 'accepted') { showIslandToast('这条悬赏契约当前不在待发奖状态。'); return false; }
  const parsed = parseBountyDecisionFromMail(msg, bounty.reward);
  if (parsed.decision === 'needs_work') {
    showIslandToast('家长回信提示还需要再努力一下，先补充新成果再重新发邮件验收吧！');
    return false;
  }
  if (!(bounty.evidence || []).length) { showIslandToast('请先在契约中附带至少一份实测成果物证，再领取奖励沉淀到成就馆。'); return false; }
  closeGrowthDialog('family-mailbox-dialog');
  selectDomainBounty(bounty.id);
  openBountyModal();
  const commentEl = document.getElementById('bounty-parent-comment-input');
  const confirmEl = document.getElementById('domain-parent-confirm');
  if (commentEl) commentEl.value = parsed.comment.slice(0, 300);
  if (confirmEl) confirmEl.checked = true;
  bounty.verifiedByEmailId = msg.remoteMessageId || msg.id;
  bounty.verifiedByEmailFrom = msg.from || msg.senderName || '';
  bounty.awardedReward = parsed.awardedReward;
  bounty.reward = parsed.awardedReward;
  msg.read = true;
  msg.adoptedForBountyId = bounty.id;
  const done = completeBountyDemo();
  if (done) {
    const award = (window.ACHIEVEMENT_STATE?.cultivationItems || []).find(a => a.id === bounty.achievementId || a.bountyId === bounty.id);
    if (award) {
      award.title = '🎁 ' + parsed.awardedReward + ' · ' + bounty.title;
      award.reward = parsed.awardedReward;
      award.verifiedByEmailId = bounty.verifiedByEmailId;
      award.verifiedByEmailFrom = bounty.verifiedByEmailFrom;
      award.issuer = (msg.senderName || '家长') + '（邮件核准发奖：' + (msg.from || '家长邮箱') + '）';
      award.desc = '【家长邮件发奖】' + parsed.awardedReward + '\n【家长鼓励寄语】' + parsed.comment;
      notifyIslandStateChanged();
    }
    showIslandToast('🎉 奖励《' + parsed.awardedReward + '》已通过家长邮件发放并沉淀到成就馆！');
  }
  return done;
}
function adoptBountyProposalFromMail(messageId) {
  const state = getDomainState(), box = familyMailboxState(), msg = box.messages.find(m => m.id === messageId);
  if (!msg) return false;
  const parsed = parseBountyProposalFromMail(msg);
  const today = domainDate();
  const bounty = {
    id: domainId('bounty'),
    title: parsed.title,
    criteria: parsed.criteria,
    reward: parsed.reward,
    days: parsed.days,
    createdDate: today,
    endDate: domainShift(today, Math.max(0, parsed.days - 1)),
    pavilionId: parsed.pavilionId || 'cultivation',
    pavilionLabel: parsed.pavilionLabel || '修身阁',
    status: 'published',
    evidence: [],
    childSummary: '',
    sourceMailMessageId: msg.remoteMessageId || msg.id,
    sourceMailFrom: msg.from || msg.senderName || '',
    mailThreadId: msg.threadId
  };
  state.bounties.unshift(bounty);
  msg.bountyId = bounty.id;
  msg.adoptedForBountyId = bounty.id;
  msg.read = true;
  const thread = box.threads.find(t => t.id === msg.threadId);
  if (thread) { thread.bountyId = bounty.id; thread.category = 'bounty'; thread.unreadCount = 0; }
  domainEvent('bounty.received-by-mail', bounty.id, '从家长邮件收到新的亲子悬赏《' + bounty.title + '》', { bountyId: bounty.id, mailId: msg.id });
  selectDomainBounty(bounty.id);
  closeGrowthDialog('family-mailbox-dialog');
  openBountyModal();
  showIslandToast('📩 已拆开爸爸妈妈的悬赏来信！点下方按钮即可接受挑战。');
  return bounty;
}
function renderBountyMailPanel() {
  const modal = document.getElementById('bounty-modal-backdrop');
  if (!modal) return;
  const body = document.getElementById('bounty-modal-body') || modal.querySelector('.bounty-dialog-body');
  if (!body) return;
  const box = familyMailboxState(), cfg = familyMailConfig();

  // 1. Incoming parent bounty proposal emails waiting to be unpacked
  const proposalsBox = document.getElementById('bounty-incoming-proposals');
  const proposals = (box.messages || []).filter(m => m.direction === 'inbound' && m.isNewBountyProposal && !m.adoptedForBountyId);
  if (proposalsBox) {
    proposalsBox.hidden = !proposals.length;
    proposalsBox.innerHTML = proposals.length
      ? '<h3>📩 爸爸妈妈发来了新的悬赏契约（' + proposals.length + ' 封）</h3>' + proposals.map(m => {
        const p = parseBountyProposalFromMail(m);
        return '<article class="bounty-proposal-card"><strong>⚔️ ' + escapeIslandText(p.title) + '</strong><p class="growth-muted">发件家长：' + escapeIslandText(m.senderName || '家长') + (m.from ? '（' + escapeIslandText(m.from) + '）' : '') + ' · 期限 ' + p.days + ' 天 · 心愿奖励：' + escapeIslandText(p.reward) + '</p><p>' + escapeIslandText(p.criteria) + '</p>' + growthAction('📥 拆开并收下这份悬赏契约', 'adoptBountyProposalFromMail(' + JSON.stringify(m.id) + ')') + '</article>';
      }).join('')
      : '';
  }

  // 2. Empty state guide when no bounty exists yet (NO tablet-side publish form!)
  const b = window.BOUNTY_STATE;
  const emptyGuide = document.getElementById('bounty-empty-email-guide');
  if (emptyGuide) {
    emptyGuide.hidden = !!b;
    emptyGuide.innerHTML = !b
      ? '<div class="bounty-empty-card"><h3>📬 等待爸爸妈妈通过邮件发布悬赏契约</h3>'
        + '<p>平板端只供孩子接受挑战、汇总成果发邮件和领取奖励，不在平板上自行发布悬赏哦。</p>'
        + '<div class="mailbox-toolbar">' + growthAction('🔄 收取家长悬赏邮件', 'syncFamilyMailboxInbox({reopenBounty:true})') + growthAction('⚙️ 配置自建邮件中继', 'openFamilyMailSettings()', true) + growthAction('📮 打开亲子信箱', 'closeBountyModal();openFamilyMailbox(\'bounty\')', true) + '</div>'
        + '<details class="child-optional"><summary>📖 给爸爸妈妈看：发邮件发布悬赏的格式</summary>'
        + '<p class="growth-muted">家长用自己的邮箱给孩子邮箱发信，主题以 <code>悬赏：</code> 开头即可自动识别：</p>'
        + '<pre class="bounty-mail-template">主题：悬赏：连续7天独立整理书桌\n\n验收标准：每天晚饭后10分钟内整理完毕并拍照\n心愿奖励：周末全家去自然博物馆研学\n期限：7天\n场馆：修身阁</pre></details></div>'
      : '';
  }

  // 3. Deadline banner & period check-in records preview
  const deadlineEl = document.getElementById('bounty-deadline-banner');
  const periodEl = document.getElementById('bounty-period-records-preview');
  if (b && deadlineEl) {
    const today = domainDate(), leftDays = diffGanttDays(today, b.endDate || today);
    if (b.status === 'redeemed') {
      deadlineEl.innerHTML = '<div class="mail-relay-pill is-ready">🏆 爸爸妈妈已确认完成并发放奖励：<strong>' + escapeIslandText(b.awardedReward || b.reward) + '</strong>（已沉淀到成就馆）</div>';
    } else if (b.status === 'accepted' && b.submittedAt) {
      deadlineEl.innerHTML = '<div class="mail-relay-pill is-ready">📨 成果汇总邮件已发出（' + escapeIslandText(b.submittedAt.slice(0, 16).replace('T', ' ')) + '），请等待爸爸妈妈回信确认并发放奖励！</div>';
    } else if (b.status === 'accepted' && leftDays <= 0) {
      deadlineEl.innerHTML = '<div class="mail-relay-pill is-due">⏰ 契约时间到啦！快把这期间的照片、总结和打卡成果一键汇总发送到家长邮箱吧！</div>';
    } else if (b.status === 'accepted') {
      deadlineEl.innerHTML = '<div class="mail-relay-pill is-warn">⏳ 挑战进行中 · 距离契约到期（' + escapeIslandText(b.endDate) + '）还有 ' + leftDays + ' 天（提前完成也可以汇总发送）</div>';
    } else {
      deadlineEl.innerHTML = '<div class="mail-relay-pill is-warn">📩 这是爸爸妈妈发来的悬赏契约，点下方「接受挑战并回信」就开始计时！</div>';
    }
  } else if (deadlineEl) { deadlineEl.innerHTML = ''; }

  if (b && periodEl && b.status !== 'published') {
    const recs = bountyPeriodRecords(b), totalMin = Math.floor(recs.reduce((s, r) => s + (Number(r.focusSeconds) || 0), 0) / 60);
    periodEl.innerHTML = '<p class="growth-muted">📊 契约期间自动汇总到的相关打卡记录：<strong>' + recs.length + ' 条</strong>（累计专注 ' + totalMin + ' 分钟），点击「汇总成果发给家长」会自动写入成果汇总邮件。</p>';
  } else if (periodEl) { periodEl.innerHTML = ''; }

  // 4. Parent-Child Email Thread & Parent Reward Decision Panel
  let panel = document.getElementById('bounty-mail-panel');
  if (!panel) {
    panel = document.createElement('section');
    panel.id = 'bounty-mail-panel';
    panel.className = 'bounty-mail-panel';
    const history = document.getElementById('domain-bounty-history');
    if (history && history.parentElement === body) body.insertBefore(panel, history);
    else body.appendChild(panel);
  }
  if (!b) { panel.hidden = true; return; }
  panel.hidden = false;
  const msgs = (box.messages || []).filter(m => m.bountyId === b.id).sort((a, b2) => String(b2.createdAt || '').localeCompare(String(a.createdAt || '')));
  const parentReplies = msgs.filter(m => m.direction === 'inbound' && !m.isNewBountyProposal);
  const latestReply = parentReplies[0] || null;
  const latestDecision = latestReply ? parseBountyDecisionFromMail(latestReply, b.reward) : null;

  let decisionCardHtml = '';
  if (b.status === 'redeemed') {
    decisionCardHtml = '<div class="bounty-award-box is-claimed"><h4>🏆 家长邮件奖励已沉淀到成就馆</h4><p>发放奖励：<strong>' + escapeIslandText(b.awardedReward || b.reward) + '</strong></p><p>家长寄语：' + escapeIslandText(b.parentComment || '已核准通过') + '</p>' + (b.verifiedByEmailId ? '<small class="growth-muted">邮件凭证 ID：' + escapeIslandText(b.verifiedByEmailId) + '</small>' : '') + '<div class="mailbox-toolbar" style="margin-top:8px;">' + growthAction('🏆 去成就馆看看这份奖励', 'closeBountyModal();enterSecondaryWorkspace(\'achieve\',\'specialized\')') + '</div></div>';
  } else if (b.status === 'accepted' && latestReply && latestDecision?.decision === 'approved') {
    decisionCardHtml = '<div class="bounty-award-box is-ready"><h4>🎉 爸爸妈妈回信确认你完成了挑战，并发放了奖励！</h4><p>发放奖励：<strong>' + escapeIslandText(latestDecision.awardedReward) + '</strong></p><p>家长回信：' + escapeIslandText(latestDecision.comment) + '</p><small class="growth-muted">发件家长：' + escapeIslandText(latestReply.senderName || '家长') + (latestReply.from ? '（' + escapeIslandText(latestReply.from) + '）' : '') + ' · ' + escapeIslandText(latestReply.date) + '</small><div class="mailbox-toolbar" style="margin-top:8px;">' + growthAction('🏆 领取奖励并沉淀到成就馆', 'claimBountyRewardFromMail(' + JSON.stringify(latestReply.id) + ')') + '</div></div>';
  } else if (b.status === 'accepted' && latestReply && latestDecision?.decision === 'needs_work') {
    decisionCardHtml = '<div class="bounty-award-box is-feedback"><h4>💬 爸爸妈妈的邮件反馈：再加把劲就能拿奖！</h4><p>' + escapeIslandText(latestDecision.comment) + '</p><p class="growth-muted">补充新成果照片或总结后，可以再次点击「汇总成果发给家长」申请核验。</p></div>';
  }

  panel.innerHTML = '<div class="bounty-mail-head"><div><h4>📮 悬赏契约 · 亲子往来邮件（' + msgs.length + ' 封）</h4><small>' + (cfg.configured ? '自建中继：' + escapeIslandText(cfg.childEmail) + ' ⇄ ' + escapeIslandText(cfg.parentEmail) : '请先点上方「配置中继邮箱」填写自建中继与双方邮箱') + '</small></div>'
    + '<div class="bounty-mail-actions">'
    + growthAction('🔄 收取家长核准邮件', 'syncFamilyMailboxInbox({reopenBounty:true})', true)
    + growthAction('打开亲子信箱', 'closeBountyModal();openFamilyMailbox(\'bounty\')', true)
    + '</div></div>'
    + decisionCardHtml
    + (msgs.length ? '<div class="bounty-mail-list">' + msgs.slice(0, 5).map(m => {
      const st = mailStatusMeta[m.status] || { icon: '✉️', label: m.status };
      return '<article class="bounty-mail-item is-' + escapeIslandText(m.direction) + '"><div class="mailbox-msg-head"><strong>' + (m.direction === 'inbound' ? '📩 家长来信' : '📤 我发出的邮件') + ' · ' + escapeIslandText(m.displaySubject || m.subject) + '</strong><span>' + st.icon + ' ' + escapeIslandText(st.label) + '</span></div><p>' + escapeIslandText(String(m.body || '').slice(0, 180)) + '</p>'
        + (['queued', 'failed'].includes(m.status) ? growthAction('🔄 重试发送', 'dispatchLocalMailMessage(' + JSON.stringify(m.id) + ')', true) : '')
        + '</article>';
    }).join('') + '</div>' : '<p class="growth-muted">这条悬赏还没有往来邮件。接受挑战或到期后点击「汇总成果发给家长」，家长回复确认即可发放奖励入成就馆。</p>');
}

function openShareItemByMail(preset = {}) {
  return openComposeFamilyMail({
    dialogTitle: preset.dialogTitle || '📮 寄一封分享信给爸爸妈妈',
    category: preset.category || 'share',
    subject: preset.subject || '想和爸爸妈妈分享我的成长收获',
    body: preset.body || '',
    media: preset.media || [],
    sourceRefs: preset.sourceRefs || []
  });
}

// Hook into Bounty modal, media picker, and runtime lifecycle
const mailOriginalRenderBounty = renderBountyModalAndBillboard;
renderBountyModalAndBillboard = function (...args) {
  const res = mailOriginalRenderBounty(...args);
  renderBountyMailPanel();
  return res;
};
const mailOriginalSyncBounty = syncBountyDialogPresentation;
syncBountyDialogPresentation = function (...args) {
  const res = mailOriginalSyncBounty(...args);
  renderBountyMailPanel();
  return res;
};
const mailOriginalRestore = restoreBusinessViews;
restoreBusinessViews = function (...args) {
  const res = mailOriginalRestore(...args);
  installFamilyMailboxEntry();
  resetFamilyMailPollTimer();
  return res;
};
const mailOriginalMediaList = allDomainMedia;
allDomainMedia = function () {
  const box = familyMailboxState();
  return [...mailOriginalMediaList(), ...(familyMailDraft?.media || []), ...(box.messages || []).flatMap(m => m.media || [])];
};
