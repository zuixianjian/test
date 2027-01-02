// Real parent-child email interaction via user's self-hosted HTTP relay + Vault Markdown archive.
let familyMailDraft = null, familyMailUiState = { filter: 'all', activeThreadId: '' }, familyMailPollTimer = null;
const familyMailJobs = new Set();
const familyMailAttachmentJobs = new Map();
let familyMailClosing = false, familyMailInboxJob = null;

async function flushFamilyMailBeforeClose() {
  familyMailClosing = true;
  clearInterval(familyMailPollTimer);
  await Promise.allSettled([...familyMailJobs]);
}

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
  const limit = 15 * 1024 * 1024;
  const totalLimit = 22 * 1024 * 1024;
  let total = 0;
  for (const m of mailReportMedia(mediaList)) {
    const name = m.name || '未命名原件';
    if (Number(m.size) > limit) throw Error('附件「' + name + '」超过 15 MB。请在亲子信箱编辑邮件，移除该附件或换用较小的文件。');
    let bytes;
    try { bytes = new Uint8Array(await window.__readIslandAttachment(m.path)); }
    catch { throw Error('无法读取附件「' + name + '」。请在亲子信箱编辑邮件，重新添加原件。'); }
    if (bytes.byteLength > limit) throw Error('附件「' + name + '」超过 15 MB。请在亲子信箱编辑邮件，移除该附件或换用较小的文件。');
    if (!bytes.byteLength) throw Error('附件「' + name + '」内容为空。请在亲子信箱编辑邮件，重新添加原件。');
    total += bytes.byteLength;
    if (total > totalLimit) throw Error('本封邮件原件合计超过 22 MB。请在亲子信箱编辑附件，或将原件分封发送。');
    const mime = m.mime || (String(m.type).includes('/') ? m.type : 'application/octet-stream');
    out.push({id:m.id||'', name, mime, size:bytes.byteLength, contentBase64:await mailUint8ToBase64(bytes)});
  }
  return out;
}
function dispatchLocalMailMessage(localMessageId) {
  if (familyMailClosing) return Promise.resolve(false);
  const job = deliverFamilyMail(localMessageId);
  familyMailJobs.add(job);
  job.then(() => familyMailJobs.delete(job), () => familyMailJobs.delete(job));
  return job;
}
async function deliverFamilyMail(localMessageId) {
  const state = getDomainState(), box = familyMailboxState(), msg = box.messages.find(m => m.id === localMessageId);
  if (!msg || !['queued', 'failed'].includes(msg.status)) return false;
  const bounty = msg.bountyId && state.bounties.find(item => item.id === msg.bountyId);
  const requiredStatus = msg.bountyId && { accept: 'accepted', submit: 'accepted', reward_received: 'achieved' }[msg.action];
  if (requiredStatus && bounty?.status !== requiredStatus) {
    markMailSendResult(state, localMessageId, {ok:false,error:'悬赏状态已变化，请回到契约确认最新进度。'});
    notifyIslandStateChanged();refreshOpenMailViews();return false;
  }
  const bridge = familyMailRelayBridge(), cfg = familyMailConfig();
  if (!bridge || typeof bridge.send !== 'function' || !cfg.configured) {
    markMailSendResult(state, localMessageId, { ok: false, error: '尚未配置自建邮件中继地址或收发邮箱，邮件已安全暂存本地，请配置后点「重试发送」。' });
    notifyIslandStateChanged();
    refreshOpenMailViews();
    return false;
  }
  if ((msg.from && msg.from.toLowerCase() !== cfg.childEmail.toLowerCase()) ||
      (msg.to && msg.to.toLowerCase() !== cfg.parentEmail.toLowerCase())) {
    markMailSendResult(state, localMessageId, {ok:false,error:'这封信的收发邮箱与当前配置不同，请核对后在信箱编辑保存。'});
    notifyIslandStateChanged();refreshOpenMailViews();return false;
  }
  msg.status = 'sending';
  msg.from = msg.from || cfg.childEmail;
  msg.to = msg.to || cfg.parentEmail;
  notifyIslandStateChanged();
  refreshOpenMailViews();
  let res;
  try {
    if (bridge.saveOutbox && !await bridge.saveOutbox()) throw Error('邮件暂存失败，本次未发出。');
    const attachments = await buildRelayAttachmentPayloads(msg.media);
    res = await bridge.send({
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
  } catch (error) {
    res = {ok:false, error:error?.message || '中继服务未响应。'};
  }
  const delivered=markMailSendResult(state, localMessageId, res);
  if (res && res.ok) {
    if (msg.bountyId && msg.action === 'submit') {
      const linkedBounty = (state.bounties || []).find(b => b.id === msg.bountyId);
      if (linkedBounty && linkedBounty.status === 'accepted') {
        const currentSubmission=Date.parse(linkedBounty.submittedAt||'');
        if (!Number.isFinite(currentSubmission)||Date.parse(delivered.sentAt)>=currentSubmission) {
          linkedBounty.submittedAt = delivered.sentAt;
          linkedBounty.submittedMailId = delivered.remoteMessageId || delivered.id;
        }
      }
    }
    if (msg.bountyId && msg.action === 'reward_received') {
      finalizeBountyRewardReceived(msg.bountyId, delivered);
    }
    domainEvent('mail.sent', msg.id, '寄出一封亲子邮件《' + msg.displaySubject + '》', { threadId: msg.threadId, bountyId: msg.bountyId || null });
    if (msg.bountyId && document.getElementById('bounty-modal-backdrop')?.style.display !== 'none') {
      renderBountyModalAndBillboard();
    }
    showIslandToast('📮 邮件已通过自建中继真实发出！');
  } else {
    showIslandToast('⚠️ 发送未完成：' + (res?.error || '请检查自建中继网络'));
  }
  notifyIslandStateChanged();
  refreshOpenMailViews();
  return !!(res && res.ok);
}
function syncFamilyMailboxInbox(options = {}) {
  if (familyMailClosing) return Promise.resolve({ok:false,added:0});
  if (familyMailInboxJob) return familyMailInboxJob;
  const job = fetchFamilyMailboxInbox(options);
  familyMailInboxJob = job;
  familyMailJobs.add(job);
  const done = () => {familyMailInboxJob=null;familyMailJobs.delete(job);};
  job.then(done,done);
  return job;
}
async function fetchFamilyMailboxInbox(options) {
  const bridge = familyMailRelayBridge(), cfg = familyMailConfig(), box = familyMailboxState();
  if (!bridge || typeof bridge.fetchInbox !== 'function' || !cfg.configured) {
    box.lastSyncError = '尚未配置自建邮件中继服务器地址或亲子邮箱。';
    if (!options.silent) showIslandToast('请先在插件设置里配置自建邮件中继与邮箱地址。');
    refreshOpenMailViews();
    return { ok: false, added: 0 };
  }
  const account = familyMailAccount(cfg);
  // Auto-sync resumes from its last completed request. Manual sync also recovers gaps in the default recent window.
  const checkpoint = box.lastSyncAccount === account ? Date.parse(box.lastFetchedAt) : NaN;
  const sinceParam = Number.isFinite(checkpoint) && (options.silent || checkpoint < Date.now()-14*86400000)
    ? new Date(Math.min(Date.now(), checkpoint)).toISOString() : '';
  let res;
  try { res = await bridge.fetchInbox(sinceParam); }
  catch (error) { res={ok:false,error:error?.message}; }
  if (account !== familyMailAccount(familyMailConfig())) return {ok:false,added:0};
  if (!res?.ok || !Array.isArray(res.messages)) {
    familyMailboxState().lastSyncError = String(res?.error || '无法读取中继返回的来信列表');
    if (!options.silent) showIslandToast('收取邮件失败：' + familyMailboxState().lastSyncError);
    notifyIslandStateChanged();
    refreshOpenMailViews();
    return { ok: false, added: 0 };
  }
  const parentEmail=String(cfg.parentEmail||'').trim().toLowerCase();
  const current=familyMailboxState();
  const previous=new Map(current.messages.filter(m=>m.direction==='inbound'&&m.remoteMessageId&&normalizeFamilyMailAddress(m.from)===parentEmail)
    .map(m=>[m.remoteMessageId,m]));
  const received=res.messages.filter(m=>normalizeFamilyMailAddress(m?.from)===parentEmail).map(message=>{
    const inboundAttachments=familyMailAttachmentList(message.attachments,account);
    const saved=previous.get(String(message.remoteMessageId||message.messageId||message.id||'').trim());
    if(saved&&inboundAttachments.length) {
      const known=new Map((saved.inboundAttachments||[]).map(item=>[familyMailAttachmentKey(item),item]));
      saved.inboundAttachments=inboundAttachments.map(item=>{
        const match=known.get(familyMailAttachmentKey(item));
        return match?.mediaId?{...item,mediaId:match.mediaId}:item;
      });
    }
    return {...message,inboundAttachments};
  }).sort((first,second)=>(Date.parse(first.receivedAt||'')||0)-(Date.parse(second.receivedAt||'')||0));
  const added = ingestRemoteInboxMessages(getDomainState(), received, res.fetchedAt || new Date().toISOString());
  familyMailboxState().lastSyncAccount=account;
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
function normalizeFamilyMailAddress(address){return String(address||'').trim().toLowerCase();}
function familyMailAccount(cfg){
  return JSON.stringify([cfg.relayBaseUrl||'',normalizeFamilyMailAddress(cfg.childEmail),normalizeFamilyMailAddress(cfg.parentEmail)]);
}
function familyMailAttachmentKey(item){return [item.account,item.uidValidity,item.uid,item.index].join(':');}
function familyMailAttachmentList(items,account){
  if(!Array.isArray(items))return [];
  return items.filter(item=>item&&Number.isSafeInteger(item.uid)&&item.uid>0&&/^\d+$/.test(String(item.uidValidity))
    &&Number.isSafeInteger(item.index)&&item.index>=0&&Number.isSafeInteger(item.size)&&item.size>=0)
    .map(item=>{
      const mime=String(item.mime||'');
      const available=item.available===true&&/^(image|video|audio)\/[a-z0-9-]+$/.test(mime)&&mime!=='image/svg+xml'
        &&item.size>0&&item.size<=15*1024*1024;
      return {uid:item.uid,uidValidity:String(item.uidValidity),index:item.index,size:item.size,
        name:String(item.name||'未命名附件').slice(0,180),mime,account,available,
        reason:available?'':String(item.reason||'此附件请在原邮件中查看').slice(0,160)};
    });
}
function openFamilyMailAttachment(messageId,index){
  if(familyMailClosing)return Promise.resolve(false);
  const message=familyMailboxState().messages.find(item=>item.id===messageId&&item.direction==='inbound');
  const item=message?.inboundAttachments?.[index];
  if(!item?.available)return Promise.resolve(false);
  if(item.mediaId&&message.media.some(media=>media.id===item.mediaId))return Promise.resolve(openDomainMedia(item.mediaId));
  const key=familyMailAttachmentKey(item);
  if(familyMailAttachmentJobs.has(key))return familyMailAttachmentJobs.get(key);
  const job=saveFamilyMailAttachment(message,item);
  familyMailAttachmentJobs.set(key,job);familyMailJobs.add(job);
  const done=()=>{familyMailAttachmentJobs.delete(key);familyMailJobs.delete(job);};
  job.then(done,done);
  return job;
}
async function saveFamilyMailAttachment(message,item){
  try{
    const bridge=familyMailRelayBridge(),account=familyMailAccount(familyMailConfig());
    if(account!==item.account||!bridge?.fetchInboxAttachment)throw Error('请使用收取这封邮件时的中继和亲子邮箱配置，或在原邮件中查看附件。');
    const bytes=await bridge.fetchInboxAttachment(item);
    if(account!==familyMailAccount(familyMailConfig()))return false;
    if(bytes?.byteLength!==item.size)throw Error('附件原件大小与邮件记录不一致，请重新收取邮件后再尝试。');
    const media=await persistDomainMedia(new File([bytes],item.name,{type:item.mime}));
    message.media.push(media);
    const linked=message.inboundAttachments.find(attachment=>familyMailAttachmentKey(attachment)===familyMailAttachmentKey(item));
    if(linked)linked.mediaId=media.id;
    notifyIslandStateChanged();refreshOpenMailViews();
    return await openDomainMedia(media.id);
  }catch(error){
    showIslandToast(error?.message||'邮件附件读取失败，请重试。');return false;
  }
}
function familyMailAttachmentsHtml(message){
  const imported=new Set((message.inboundAttachments||[]).map(item=>item.mediaId).filter(Boolean));
  const local=(message.media||[]).filter(item=>!imported.has(item.id))
    .map(item=>growthAction('📎 '+item.name,'openDomainMedia('+JSON.stringify(item.id)+')',true));
  const remote=(message.inboundAttachments||[]).map((item,index)=>item.available
    ?growthAction('📎 '+item.name,'openFamilyMailAttachment('+JSON.stringify(message.id)+','+index+')',true)
    :'<span class="growth-muted">'+escapeIslandText(item.name+' · '+item.reason)+'</span>');
  return local.length||remote.length?'<div class="mailbox-msg-media">'+[...local,...remote].join('')+'</div>':'';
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
  box.innerHTML = list.length ? list.map(m => '<span class="mail-attachment-pill"><button type="button" class="growth-button is-secondary" onclick="openDomainMedia(' + escapeIslandText(JSON.stringify(m.id)) + ')">📎 ' + escapeIslandText(m.name) + '</button><button type="button" class="mail-attachment-remove" onclick="removeFamilyMailDraftMedia(' + escapeIslandText(JSON.stringify(m.id)) + ')" aria-label="移除附件">✕</button></span>').join('') : '<p class="growth-muted">可以把照片、视频、录音或画板随邮件发给家长。</p>';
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
    existingMessageId: preset.existingMessageId || '',
    threadId: preset.threadId || '',
    inReplyTo: preset.inReplyTo || '',
    bountyId: preset.bountyId || '',
    action: preset.action || '',
    category: preset.category || (preset.bountyId ? 'bounty' : 'share'),
    to: preset.to || cfg.parentEmail || '',
    subject: preset.subject || '给爸爸妈妈的一封信',
    body: preset.body || '',
    media: Array.isArray(preset.media) ? [...preset.media] : [],
    sourceRefs: Array.isArray(preset.sourceRefs) ? [...preset.sourceRefs] : []
  };
  const simple=isChildSimpleMode();
  const cfgBanner = cfg.configured
    ? '<p class="mail-relay-pill is-ready">寄给 ' + escapeIslandText(cfg.parentName||'爸爸妈妈') + '（' + escapeIslandText(cfg.parentEmail) + '）</p>'
    : '<p class="mail-relay-pill is-warn">邮箱还没设置好。可以先存草稿，请家长一起设置。' + growthAction('设置邮箱', 'openFamilyMailSettings()', true) + '</p>';
  const mailDetails='<div class="growth-two-col">'
    + '<label class="growth-field">信件主题<input id="family-mail-subject" type="text" maxlength="120" value="' + escapeIslandText(familyMailDraft.subject) + '" placeholder="例如：今天学会的新本领 / 悬赏交卷啦"></label>'
    + '<label class="growth-field">信件分类<select id="family-mail-category"'+(familyMailDraft.existingMessageId||familyMailDraft.threadId||familyMailDraft.bountyId?' disabled':'')+'>' + Object.entries(mailCategoryMeta).map(([k, v]) => '<option value="' + k + '"' + (familyMailDraft.category === k ? ' selected' : '') + '>' + escapeIslandText(v.icon + ' ' + v.label) + '</option>').join('') + '</select></label>'
    + '</div>';
  const mailMedia='<p class="growth-muted">单个文件最多 15 MB，一封信最多 22 MB。</p>'+mediaPickerControls('mail','image/*,video/*,audio/*')+'<div id="family-mail-draft-media"></div>';
  const dialog=growthDialog('family-mail-compose', preset.dialogTitle || '✍️ 给爸爸妈妈写一封信',
    cfgBanner
    + (simple?'':mailDetails)
    + growthInput('family-mail-body','想和爸爸妈妈说什么？',familyMailDraft.body)
    + (simple?childInputDetails('加照片、录音或画图',mailMedia,Boolean(familyMailDraft.media.length))
      +childInputDetails('改主题或分类',mailDetails):'<section class="mail-compose-media"><h4>加附件（选填）</h4>'+mailMedia+'</section>')
    + '<p id="family-mail-error" role="alert"></p>'
    + '<div class="mail-compose-actions">'
    + growthAction('发送给爸爸妈妈', 'submitComposeFamilyMail()')
    + growthAction('先存草稿', 'submitComposeFamilyMail(true)', true)
    + '</div>');
  renderFamilyMailDraftMedia();
  if(simple)dialog.querySelector('#family-mail-body')?.focus();
  return true;
}
async function submitComposeFamilyMail(saveOnly = false) {
  if (!familyMailDraft) return false;
  if (mediaJobs.has('mail:' + familyMailDraft.id)) { showIslandToast('附件还在保存，请稍等。'); return false; }
  const cfg = familyMailConfig();
  const subject = document.getElementById('family-mail-subject')?.value.trim() || familyMailDraft.subject;
  const category = document.getElementById('family-mail-category')?.value || familyMailDraft.category;
  const body = document.getElementById('family-mail-body')?.value || '';
  let created;
  try {
    const input = {
      threadId: familyMailDraft.threadId,
      inReplyTo: familyMailDraft.inReplyTo,
      bountyId: familyMailDraft.bountyId,
      action: familyMailDraft.action,
      category,
      from: cfg.childEmail,
      to: cfg.parentEmail || familyMailDraft.to,
      senderName: cfg.childName,
      recipientName: cfg.parentName,
      subject,
      body,
      media: familyMailDraft.media || [],
      sourceRefs: familyMailDraft.sourceRefs || []
    };
    if(familyMailDraft.existingMessageId){
      created=reviseQueuedMailMessage(getDomainState(),familyMailDraft.existingMessageId,input);
    }else created=composeMailMessage(getDomainState(),input);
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
  const sent=await dispatchLocalMailMessage(created.message.id);
  if(!sent)openFamilyMailbox('all',created.thread.id);
  return created.message;
}
function editQueuedFamilyMail(id) {
  const message=familyMailboxState().messages.find(item=>item.id===id);
  if(!message||!['queued','failed'].includes(message.status))return false;
  return openComposeFamilyMail({...message,subject:message.displaySubject||message.subject,existingMessageId:id,dialogTitle:'编辑待发送邮件'});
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
  if (active && active.unreadCount > 0) {
    markThreadRead(getDomainState(), active.id);
    updateMailboxLauncherBadge();
  }
  const statusBanner = cfg.configured
    ? '<div class="mail-relay-pill is-ready">🟢 自建中继已配置：<strong>' + escapeIslandText(cfg.childEmail) + '</strong> ⇄ <strong>' + escapeIslandText(cfg.parentEmail) + '</strong>' + (box.lastFetchedAt && box.lastSyncAccount===familyMailAccount(cfg) ? ' · 上次收信 ' + escapeIslandText(formatLocalLedgerTime(box.lastFetchedAt)) : '') + '</div>'
    : '<div class="mail-relay-pill is-warn">🟡 尚未配置自建邮件中继服务器（点击右侧「配置中继」填写 URL / Token / 双方邮箱后即可真实收发）</div>';
  const tabs = [['all', '📥 全部'], ['bounty', '⚔️ 悬赏往来'], ['principle', '📜 行为规范与家风'], ['share', '💌 成长家书']];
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
    const replyTarget=msgs.findLast(m=>m.direction==='inbound'&&m.remoteMessageId);
    const replySubject=/^\s*(?:Re|回复|答复)\s*[:：]/i.test(active.subject)?active.subject:'Re: '+active.subject;
    const linkedBounty = active.bountyId ? getDomainState().bounties.find(b => b.id === active.bountyId) : null;
    detailHtml = '<div class="mailbox-thread-detail">'
      + '<header class="mailbox-detail-head"><div><h3>' + escapeIslandText(active.subject) + '</h3><small>' + escapeIslandText((mailCategoryMeta[active.category]?.label || '亲子书信') + (linkedBounty ? ' · 关联悬赏《' + linkedBounty.title + '》' : '')) + '</small></div>'
      + '<div class="mailbox-detail-actions">'
      + (linkedBounty ? growthAction('⚔️ 打开悬赏契约', 'closeGrowthDialog(\'family-mailbox-dialog\');selectDomainBounty(' + JSON.stringify(linkedBounty.id) + ');openBountyModal()', true) : '')
      + growthAction('↩️ 回信', 'openComposeFamilyMail(' + JSON.stringify({ threadId: active.id, bountyId: active.bountyId || '', category: active.category, subject: replySubject, inReplyTo: replyTarget?.remoteMessageId || '', dialogTitle: '↩️ 回复：' + active.subject }) + ')')
      + '</div></header>'
      + msgs.map(m => {
        const st = mailStatusMeta[m.status] || { icon: '✉️', label: m.status };
        const canCreateBounty = isMailFromConfiguredParent(m) && m.isNewBountyProposal && !m.adoptedForBountyId;
        const canAdoptPrinciple = isMailFromConfiguredParent(m) && m.isPrincipleProposal && !m.adoptedForPrincipleId;
        return '<article class="mailbox-msg-card is-' + escapeIslandText(m.direction) + '">'
          + '<div class="mailbox-msg-head"><strong>' + (m.direction === 'inbound' ? '📩 ' + escapeIslandText(m.senderName || '家长') : '📤 ' + escapeIslandText(m.senderName || '我') + ' → ' + escapeIslandText(m.recipientName || '家长')) + '</strong><span class="mailbox-status-pill is-' + escapeIslandText(m.status) + '">' + st.icon + ' ' + escapeIslandText(st.label) + '</span></div>'
          + '<small class="growth-muted">' + escapeIslandText((m.date || '') + (m.remoteMessageId ? ' · 邮件ID ' + m.remoteMessageId.slice(0, 24) : '')) + '</small>'
          + '<p class="mailbox-msg-body">' + escapeIslandText(m.body || '（语音/图片来信）') + '</p>'
          + (m.errorMessage ? '<p class="batch-error">' + escapeIslandText(m.errorMessage) + '</p>' : '')
          + familyMailAttachmentsHtml(m)
          + '<div class="mailbox-msg-actions">'
          + (['queued', 'failed'].includes(m.status) ? growthAction('编辑邮件', 'editQueuedFamilyMail(' + JSON.stringify(m.id) + ')', true) : '')
          + (['queued', 'failed'].includes(m.status) ? growthAction('🔄 经中继发送 / 重试', 'dispatchLocalMailMessage(' + JSON.stringify(m.id) + ')') : '')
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

// === Bounty Contract Closed Loop: Publish -> Accept & Create/Link Pavilion Project -> Execute & Evaluate -> Submit Project Report -> Parent Verify (Achieved / Unmet) -> Reward Received Receipt Mail -> Complete ===
function saveBountyChildSummary(value) {
  const b = window.BOUNTY_STATE;
  if (!b || b.status !== 'accepted') return;
  b.childSummary = String(value || '');
  notifyIslandStateChanged();
}
function bountyLinkedProject(bounty, includeRemoved = false) {
  if (!bounty) return null;
  const projects = getDomainState().projects || [];
  const eligible = project => includeRemoved || !project.moduleRemoved;
  return (bounty.linkedProjectId && projects.find(p => p.id === bounty.linkedProjectId && eligible(p)))
    || projects.find(p => p.sourceBountyId === bounty.id && eligible(p))
    || null;
}
function createProjectForBounty(bountyId, openWizard = true) {
  const state = getDomainState();
  const b = (state.bounties || []).find(x => x.id === bountyId) || window.BOUNTY_STATE;
  if (!b) { showIslandToast('找不到对应的悬赏契约。'); return false; }
  if (b.status === 'published') {
    selectDomainBounty(b.id);
    if (typeof acceptParentBounty === 'function') acceptParentBounty();
  }
  const existing = bountyLinkedProject(b);
  if (existing) {
    closeBountyModal();
    enterTertiaryWorkspace(existing.id);
    return existing;
  }
  const pavId = b.pavilionId || 'cultivation';
  const pavMeta = PAVILION_META[pavId] || { name: b.pavilionLabel || '修身阁', cat: '修身立宪' };
  const start = b.acceptedDate || domainDate();
  const end = b.endDate && b.endDate >= start ? b.endDate : domainShift(start, Math.max(0, (Number(b.days) || 7) - 1));
  const project = {
    id: domainId('project'),
    title: String(b.title || '悬赏挑战项目').slice(0, 30),
    desc: '【悬赏契约项目】\n验收标准：' + (b.criteria || '') + '\n约定心愿：' + (b.reward || '共同约定'),
    pavilion: pavId,
    category: pavMeta.cat || pavMeta.name || '修身立宪',
    startDate: start,
    endDate: end,
    status: 'active',
    completedDays: [],
    isArchived: false,
    sourceBountyId: b.id,
    createdAt: new Date().toISOString()
  };
  state.projects.push(project);
  state.nodesByProject[project.id] = [];
  window.PROJECT_CANVAS_STORE[project.id] = { nodes: [], edges: [], cardsHtml: '' };
  b.linkedProjectId = project.id;
  b.linkedProjectTitle = project.title;
  domainEvent('bounty.project-created', b.id, '为悬赏契约《' + b.title + '》在' + pavMeta.name + '创建项目并进入脑图规划', { bountyId: b.id, projectId: project.id });
  refreshDomainProjections();
  if (typeof renderGanttChart === 'function') renderGanttChart();
  if (typeof updatePavilionBadges === 'function') updatePavilionBadges();
  closeBountyModal();
  enterTertiaryWorkspace(project.id);
  if (openWizard && typeof openProjectLifecycleWizard === 'function') {
    openProjectLifecycleWizard();
    const goalTitleEl = document.getElementById('lc-goal-title');
    const criteriaEl = document.getElementById('lc-goal-criteria');
    if (goalTitleEl) goalTitleEl.value = ('悬赏目标 · ' + b.title).slice(0, 28);
    if (criteriaEl) criteriaEl.value = b.criteria || '';
  }
  showIslandToast('🚀 已在「' + pavMeta.name + '」创建悬赏项目，快规划你的目标与任务吧！完成后可点顶部「🏅 悬赏汇总」发给家长。');
  return project;
}
function linkProjectToBounty(bountyId, projectId) {
  const state = getDomainState();
  const b = (state.bounties || []).find(x => x.id === bountyId) || window.BOUNTY_STATE;
  const pid = projectId || document.getElementById('bounty-link-project-select')?.value || '';
  const proj = (state.projects || []).find(p => p.id === pid && !p.moduleRemoved);
  if (!b || !proj) { showIslandToast('请先选择一个有效项目。'); return false; }
  const ownerBounty = (state.bounties || []).find(x => x.id !== b.id && (x.linkedProjectId === proj.id || proj.sourceBountyId === x.id));
  if (ownerBounty) {
    showIslandToast('项目《' + proj.title + '》已绑定给悬赏《' + ownerBounty.title + '》，每个项目只能对应一个悬赏契约。');
    return false;
  }
  if (b.linkedProjectId && b.linkedProjectId !== proj.id) {
    const oldProj = (state.projects || []).find(p => p.id === b.linkedProjectId);
    if (oldProj && oldProj.sourceBountyId === b.id) oldProj.sourceBountyId = '';
  }
  b.linkedProjectId = proj.id;
  b.linkedProjectTitle = proj.title;
  proj.sourceBountyId = b.id;
  domainEvent('bounty.project-linked', b.id, '悬赏契约《' + b.title + '》已关联项目《' + proj.title + '》', { bountyId: b.id, projectId: proj.id });
  notifyIslandStateChanged();
  renderBountyModalAndBillboard();
  showIslandToast('🔗 已关联项目《' + proj.title + '》，项目结束后可一键汇总执行记录与目标达成情况！');
  return proj;
}
function unlinkProjectFromBounty(bountyId) {
  const state = getDomainState();
  const b = (state.bounties || []).find(x => x.id === bountyId) || window.BOUNTY_STATE;
  if (!b || b.status !== 'accepted') return false;
  if (b.linkedProjectId) {
    const oldProj = (state.projects || []).find(p => p.id === b.linkedProjectId);
    if (oldProj && oldProj.sourceBountyId === b.id) oldProj.sourceBountyId = '';
  }
  b.linkedProjectId = '';
  b.linkedProjectTitle = '';
  domainEvent('bounty.project-unlinked', b.id, '已解除悬赏契约《' + b.title + '》的项目关联', { bountyId: b.id });
  notifyIslandStateChanged();
  renderBountyModalAndBillboard();
  showIslandToast('已解除原项目关联，可以重新创建或关联其他项目。');
  return true;
}
function bountyPeriodRecords(bounty) {
  if (!bounty) return [];
  const state = getDomainState();
  const projectId = bountyLinkedProject(bounty, true)?.id || bounty.linkedProjectId;
  if (projectId) {
    return (state.records || []).filter(r => r && r.projectId === projectId && !r.bountyId);
  }
  const otherBountyProjectIds = new Set();
  for (const other of state.bounties || []) {
    if (other && other.id !== bounty.id && other.linkedProjectId) otherBountyProjectIds.add(other.linkedProjectId);
  }
  for (const p of state.projects || []) {
    if (p && p.sourceBountyId && p.sourceBountyId !== bounty.id) otherBountyProjectIds.add(p.id);
  }
  const start = bounty.acceptedDate || bounty.createdDate || domainDate();
  const end = bounty.endDate || domainDate();
  return (state.records || []).filter(r => r && !r.bountyId && !otherBountyProjectIds.has(r.projectId) &&
    (!bounty.pavilionId || r.pavilionId === bounty.pavilionId) && r.date >= start && r.date <= end && r.date <= domainDate());
}
function projectExecutionMailReport(project, records, evidence = []) {
  const state = getDomainState();
  const progress = project ? computeProjectProgressAndStatus(project) : null;
  const nodes = project ? (state.nodesByProject?.[project.id] || []) : [];
  const evalNodes = nodes.filter(node => ['evaluate','goal'].includes(node.nodeType) && node.status !== 'archived');
  records = [...records].sort((a,b) => String(a.date||'').localeCompare(String(b.date||'')) || String(a.completedAt||'').localeCompare(String(b.completedAt||'')));
  const evalRecords = records.filter(r => r.validated === true && (['evaluate','goal'].includes(r.sourceSnapshot?.nodeType) ||
    evalNodes.some(node => node.id === r.nodeId) || typeof r.goalAchieved === 'boolean'));
  const goalResults = new Map();
  for (const record of evalRecords) {
    const evaluation = evalNodes.find(node => node.id === record.nodeId);
    const goalId = record.sourceSnapshot?.cardPayload?.targetGoalId ?? evaluation?.cardPayload?.targetGoalId;
    goalResults.set(goalId || record.nodeId || record.id, record);
  }
  const assessed = new Set(evalRecords.map(record=>record.nodeId));
  const linkedGoals = new Set(evalNodes.filter(node=>node.nodeType==='evaluate').map(node=>node.cardPayload?.targetGoalId).filter(Boolean));
  const pendingGoals = evalNodes.filter(node => !assessed.has(node.id) && !goalResults.has(node.id) && !linkedGoals.has(node.id));
  const currentResults = [...goalResults.values()];
  const unmet = currentResults.filter(record => mailRecordStatus(record) === '未达标').length;
  const pending = pendingGoals.length;
  const goalSummary = currentResults.length || pending
    ? (currentResults.length-unmet) + ' 项达标 · ' + unmet + ' 项未达标 · ' + pending + ' 张卡待评估'
    : '尚未提交目标评估';
  const totalMinutes = Math.floor(records.reduce((s, r) => s + (Number(r.focusSeconds) || 0), 0) / 60);
  const passedCount = records.filter(r => mailRecordStatus(r) === '已达标').length;
  const media = mailReportMedia([...evidence, ...records.flatMap(r => r.media || [])]);
  const projectEnded = !!(project && (['archived','ended','done'].includes(progress?.key) || (domainValidDate(project.endDate) && domainDate() > project.endDate)));
  return {project,progress,nodes,records,evalRecords,pendingGoals,goalSummary,totalMinutes,passedCount,media,projectEnded};
}
function bountyProjectExecutionReport(bounty) {
  return projectExecutionMailReport(bountyLinkedProject(bounty,true),bountyPeriodRecords(bounty),bounty?.evidence||[]);
}
function projectMailReportLines(report) {
  const {project,progress,records,nodes,evalRecords,pendingGoals,media} = report;
  const assessment = new Set(evalRecords);
  const recordLine = (record,index) => (index+1) + '. ' + (record.date || '日期未记录') + ' 《' +
    (record.title || record.sourceSnapshot?.title || '打卡记录') + '》（' + mailRecordStatus(record) + '）';
  return [
    ...(project ? ['- 项目：《' + project.title + '》 · ' + progress.status,
      ...(progress.planStartDate && progress.planEndDate ? ['- 规划周期：' + progress.planStartDate + ' ～ ' + progress.planEndDate + '（' + progress.planDays + ' 天）'] : []),
      '- 节点验收：' + progress.progress + '% · ' + progress.completedNodesCount + '/' + progress.totalNodesCount + '；计划实例：' + progress.completedInstances + '/' + progress.totalInstances +
        (progress.supersededInstances ? '；复评已替代 ' + progress.supersededInstances + ' 项旧评估' : '')] : []),
    '- 汇总执行记录：' + records.length + ' 条（达标 ' + report.passedCount + ' 条，累计专注 ' + report.totalMinutes + ' 分钟，关联原件 ' + media.length + ' 份）',
    '', '【目标达成情况】', report.goalSummary,
    ...evalRecords.map((record,index) => recordLine(record,index)),
    ...pendingGoals.map(node => '- 待评估：《' + node.title + '》' + (node.plannedDate ? ' · 计划 ' + node.plannedDate : '')),
    ...(records.length ? ['', '【项目执行记录明细】', ...records.flatMap((record,index) =>
      [recordLine(record,index) + (assessment.has(record) ? ' · 目标评估' : ''), ...mailExecutionRecordLines(record,nodes), ''])] : []),
    ...(media.length ? ['【记录关联的原件】', ...media.map((item,index) => (index+1) + '. ' + (item.name || '未命名原件')), ''] : [])
  ];
}
function openProjectCompletionMail(projectId) {
  const state = getDomainState();
  const project = state.projects.find(item => item.id === projectId);
  if (!project) return false;
  const report = projectExecutionMailReport(project,state.records.filter(record => record.projectId === project.id && !record.bountyId));
  closeGrowthDialog('project-archive-bridge');
  return openComposeFamilyMail({
    category:'share', dialogTitle:'📮 把项目汇总寄给爸爸妈妈',
    subject:'项目成长汇总：《' + project.title + '》',
    body:['爸爸妈妈好！','和你们分享我在这个项目里的收获。','',...projectMailReportLines(report)].join('\n'),
    media:report.media, sourceRefs:report.records.map(record=>({kind:'record',id:record.id,date:record.date}))
  });
}
function submitBountySummaryEmail() {
  return openBountySubmissionMail();
}
function openBountySubmissionMail() {
  const b = window.BOUNTY_STATE;
  if (!b || b.status!=='accepted') return false;
  const report = bountyProjectExecutionReport(b);
  const summary = String(document.getElementById('bounty-child-summary-input')?.value ?? b.childSummary ?? '').trim();
  if (!report.media.length && !summary && !report.records.length) {
    showIslandToast('请先在关联项目中完成任务打卡，或上传实测物证、写几句成果总结，再汇总发给家长哦！');
    return false;
  }
  const pavName = (PAVILION_META[b.pavilionId]?.name) || b.pavilionLabel || '修身阁';
  const existingThread = familyMailboxState().threads.find(t => t.bountyId === b.id);
  const bodyLines = [
    '爸爸妈妈好！',
    '我把这次悬赏挑战的执行记录和目标评估汇总发给你们核验。',
    '',
    '【契约与关联项目】',
    '- 悬赏主题：' + b.title,
    '- 所属场馆：' + pavName,
    ...(b.endDate ? ['- 契约日期：' + (b.acceptedDate || b.createdDate || '未记录') + ' ～ ' + b.endDate] : []),
    '- 验收标准：' + b.criteria,
    '- 约定心愿奖励：' + (b.reward || '共同约定'),
    ...(summary ? ['', '【我的成果总结】', summary] : []),
    ...projectMailReportLines(report),
    '',
    '请爸爸妈妈审阅后直接回复这封邮件（请保留主题中的 [YI-BOUNTY:...] 标识）：',
    '1. 若核验已达标：请写明“已达标”或“核验通过”，可另写一行“奖励：xxx”。我会确认核验结果，实际收到奖励后再回信签收；',
    '2. 若核验未达标：在回复中注明“未达标”及原因，本次悬赏将直接标记为「未达标」结案。'
  ];
  return openComposeFamilyMail({
    dialogTitle: '📮 汇总项目成果发送到家长邮箱 · ' + b.title,
    category: 'bounty',
    bountyId: b.id,
    threadId: existingThread?.id || '',
    action: 'submit',
    subject: '悬赏成果汇总请核验：' + b.title,
    body: bodyLines.join('\n'),
    media: report.media,
    sourceRefs: report.records.map(record=>({kind:'record',id:record.id,date:record.date}))
  });
}
function acceptBountyAndComposeMail() {
  const b = window.BOUNTY_STATE;
  if (!b) return false;
  if (b.status === 'published') {
    if (typeof acceptParentBounty === 'function') acceptParentBounty();
    else if (typeof acceptBountyDemo === 'function') acceptBountyDemo();
  }
  const pavName = (PAVILION_META[b.pavilionId]?.name) || b.pavilionLabel || '修身阁';
  const existingThread = familyMailboxState().threads.find(t => t.bountyId === b.id);
  return openComposeFamilyMail({
    dialogTitle: '📮 回信告知爸爸妈妈我已接受挑战 · ' + b.title,
    category: 'bounty',
    bountyId: b.id,
    threadId: existingThread?.id || '',
    action: 'accept',
    subject: '我已接受悬赏挑战：' + b.title,
    body: '爸爸妈妈好！\n我已经在平板上接受了这次悬赏挑战《' + b.title + '》（验收标准：' + b.criteria + '；约定心愿：' + (b.reward || '共同约定') + '；到期日：' + b.endDate + '）。\n接下来我会在「' + pavName + '」创建项目并规划具体任务，项目结束后把执行记录和目标达成情况汇总发邮件给你们核验！'
  });
}
function isPostSubmissionBountyReply(bounty, msg) {
  if (!bounty || !msg || msg.direction !== 'inbound' || msg.isNewBountyProposal || msg.bountyId!==bounty.id) return false;
  if (!isMailFromConfiguredParent(msg)) return false;
  const msgTs = Date.parse(msg.receivedAt || msg.createdAt || '');
  const subTs = Date.parse(bounty.submittedAt || '');
  if (!Number.isFinite(msgTs)||!Number.isFinite(subTs)||msgTs+999<subTs) return false;
  if (bounty.submittedMailId && msg.inReplyTo) {
    if (String(msg.inReplyTo).trim().split(/\s+/).includes(bounty.submittedMailId)) return true;
    const quoted=familyMailboxState().messages.find(m=>m.remoteMessageId===msg.inReplyTo);
    if (!quoted||quoted.direction==='outbound') return false;
  }
  if (bounty.submittedMailId && msg.references?.length) return msg.references.includes(bounty.submittedMailId);
  return true;
}
function latestBountyMailDecision(bounty, messages){
  const relevant=messages.filter(message=>isPostSubmissionBountyReply(bounty,message)).reverse()
    .sort((first,second)=>Date.parse(second.receivedAt||second.createdAt)-Date.parse(first.receivedAt||first.createdAt));
  for(const message of relevant){
    const decision=parseBountyDecisionFromMail(message,bounty.reward);
    if(decision.decision!=='undetermined')return {message,decision};
  }
  return null;
}
function markBountyAchievedFromMail(messageId) {
  const state = getDomainState(), box = familyMailboxState(), msg = box.messages.find(m => m.id === messageId);
  if (!msg) return false;
  const targetBountyId = String(msg.bountyId || '').trim();
  const bounty = targetBountyId ? state.bounties.find(b => b.id === targetBountyId) : null;
  if (!bounty) { showIslandToast('这封邮件未关联到具体的悬赏契约（缺少悬赏标识），为防误操作已拦截。'); return false; }
  if (bounty.status !== 'accepted') { showIslandToast('这条悬赏契约当前不在待家长核验状态。'); return false; }
  if (!bounty.submittedAt) {
    showIslandToast('请先点击「汇总成果发给家长」提交项目成果，待家长核验回复后再标记已达标。');
    return false;
  }
  if (!isPostSubmissionBountyReply(bounty, msg)) {
    showIslandToast('这封家长来信早于本次成果汇总提交时间，请等待家长对最新成果汇总的核验回复。');
    return false;
  }
  const parsed = parseBountyDecisionFromMail(msg, bounty.reward);
  if (latestBountyMailDecision(bounty,box.messages)?.message.id!==msg.id && parsed.decision!=='undetermined') {
    showIslandToast('家长已有更新的核验结论，请返回悬赏契约查看。');return false;
  }
  if (parsed.decision !== 'approved') {
    showIslandToast(parsed.decision==='needs_work'?'这封家长核验邮件判定为未达标，请点击「标记为未达标」。':'这封来信还没有明确的核验结论。');
    return false;
  }
  bounty.status = 'achieved';
  bounty.verifiedByEmailId = msg.remoteMessageId || msg.id;
  bounty.verifiedByEmailFrom = msg.from || msg.senderName || '';
  bounty.parentComment = parsed.comment;
  bounty.awardedReward = parsed.awardedReward;
  bounty.reward = parsed.awardedReward;
  bounty.verifiedAt = new Date().toISOString();
  bounty.verifiedDate = domainDate();
  bounty.verifiedBy = (msg.senderName || '家长') + (msg.from ? '（' + msg.from + '）' : '');
  msg.read = true;
  msg.adoptedForBountyId = bounty.id;
  const thA = (box.threads || []).find(t => t.id === msg.threadId);
  if (thA) thA.unreadCount = (box.messages || []).filter(m => m.threadId === thA.id && m.direction === 'inbound' && !m.read).length;
  updateMailboxLauncherBadge();
  domainEvent('bounty.achieved', bounty.id, '家长邮件核验通过，悬赏契约《' + bounty.title + '》标记为已达标', { bountyId: bounty.id, mailId: msg.id });
  closeGrowthDialog('family-mailbox-dialog');
  selectDomainBounty(bounty.id);
  openBountyModal();
  refreshDomainProjections();
  notifyIslandStateChanged();
  showIslandToast('✅ 已将《' + bounty.title + '》标记为「已达标」！真实收到奖励后请发信告知家长以完结契约。');
  return true;
}
function markBountyUnmetFromMail(messageId) {
  const state = getDomainState(), box = familyMailboxState(), msg = box.messages.find(m => m.id === messageId);
  if (!msg) return false;
  const targetBountyId = String(msg.bountyId || '').trim();
  const bounty = targetBountyId ? state.bounties.find(b => b.id === targetBountyId) : null;
  if (!bounty) { showIslandToast('这封邮件未关联到具体的悬赏契约（缺少悬赏标识），为防误操作已拦截。'); return false; }
  if (bounty.status !== 'accepted') { showIslandToast('这条悬赏契约当前不在待家长核验状态。'); return false; }
  const parsed = parseBountyDecisionFromMail(msg, bounty.reward);
  if (!isPostSubmissionBountyReply(bounty, msg)) {
    showIslandToast('请先提交成果汇总，再使用家长对本次提交的核验回复。');
    return false;
  }
  if (latestBountyMailDecision(bounty,box.messages)?.message.id!==msg.id && parsed.decision!=='undetermined') {
    showIslandToast('家长已有更新的核验结论，请返回悬赏契约查看。');return false;
  }
  if (parsed.decision !== 'needs_work') {
    showIslandToast('这封家长来信并非未达标核验结论。');
    return false;
  }
  bounty.status = 'unmet';
  bounty.verifiedByEmailId = msg.remoteMessageId || msg.id;
  bounty.verifiedByEmailFrom = msg.from || msg.senderName || '';
  bounty.parentComment = parsed.comment;
  bounty.verifiedAt = new Date().toISOString();
  bounty.verifiedDate = domainDate();
  bounty.verifiedBy = (msg.senderName || '家长') + (msg.from ? '（' + msg.from + '）' : '');
  msg.read = true;
  msg.adoptedForBountyId = bounty.id;
  const thU = (box.threads || []).find(t => t.id === msg.threadId);
  if (thU) thU.unreadCount = (box.messages || []).filter(m => m.threadId === thU.id && m.direction === 'inbound' && !m.read).length;
  updateMailboxLauncherBadge();
  domainEvent('bounty.unmet', bounty.id, '家长邮件核验未达标，悬赏契约《' + bounty.title + '》标记为未达标', { bountyId: bounty.id, mailId: msg.id });
  closeGrowthDialog('family-mailbox-dialog');
  selectDomainBounty(bounty.id);
  openBountyModal();
  refreshDomainProjections();
  notifyIslandStateChanged();
  showIslandToast('已将悬赏契约《' + bounty.title + '》标记为「未达标」结案，复盘经验后下次再战！');
  return true;
}
function openBountyRewardReceiptMail(bountyId = '') {
  const state = getDomainState();
  const b = bountyId ? state.bounties.find(x => x.id === bountyId) : window.BOUNTY_STATE;
  if (!b) return false;
  if (b.status !== 'achieved') { showIslandToast('只有「已达标」的悬赏契约才能发送奖励签收确认邮件。'); return false; }
  const rewardLabel = b.awardedReward || b.reward || '约定奖励';
  const existingThread = familyMailboxState().threads.find(t => t.bountyId === b.id);
  const verdict = familyMailboxState().messages.find(m => m.bountyId === b.id && m.direction === 'inbound' && (m.remoteMessageId || m.id)===b.verifiedByEmailId);
  return openComposeFamilyMail({
    dialogTitle: '🎁 确认真实收到奖励 · 发信告知爸爸妈妈',
    category: 'bounty',
    bountyId: b.id,
    threadId: existingThread?.id || '',
    inReplyTo: verdict?.remoteMessageId || '',
    action: 'reward_received',
    subject: '奖励已收到 · 谢谢爸爸妈妈：' + b.title,
    body: '爸爸妈妈好！\n\n悬赏契约《' + b.title + '》核验达标后，我已经真实收到了奖励「' + rewardLabel + '」，非常开心，谢谢爸爸妈妈！\n本次悬赏契约到此圆满完成啦！'
  });
}
function finalizeBountyRewardReceived(bountyId, sentMsg = null) {
  const state = getDomainState();
  const bounty = (state.bounties || []).find(b => b.id === bountyId);
  if (!bounty || !['achieved', 'redeemed'].includes(bounty.status)) return false;
  if (bounty.status === 'redeemed' && bounty.rewardReceivedAt) return true;
  const now = sentMsg?.sentAt || new Date().toISOString();
  const redeemedDate = domainDate(new Date(now));
  const rewardLabel = bounty.awardedReward || bounty.reward || '约定奖励';
  const report = bountyProjectExecutionReport(bounty);
  bounty.status = 'redeemed';
  bounty.rewardReceivedAt = now;
  bounty.rewardReceiptMailId = sentMsg?.remoteMessageId || sentMsg?.id || '';
  bounty.verifiedAt = bounty.verifiedAt || now;
  bounty.verifiedDate = bounty.verifiedDate || domainDate(new Date(bounty.verifiedAt));
  const existingRec = (state.records || []).find(r => r.bountyId === bounty.id && r.validated === true);
  let recId = existingRec?.id || '';
  if (!existingRec) {
    recId = domainId('record');
    state.records.push({
      id: recId,
      taskInstanceId: 'bounty-' + bounty.id + '@' + (bounty.acceptedDate || bounty.createdDate || domainDate()),
      taskId: bounty.id,
      nodeId: null,
      projectId: null,
      linkedProjectId: bounty.linkedProjectId || '',
      pavilionId: bounty.pavilionId || 'cultivation',
      bountyId: bounty.id,
      scheduledDate: bounty.endDate,
      completedAt: now,
      date: redeemedDate,
      title: bounty.title,
      media: report.media,
      focusSeconds: 0,
      validated: true,
      kind: 'bounty',
      reflection: bounty.parentComment || ('已收到奖励：' + rewardLabel)
    });
  }
  const existingAward = (window.ACHIEVEMENT_STATE?.cultivationItems || []).find(a => a.bountyId === bounty.id || a.id === bounty.achievementId);
  if (!existingAward) {
    const award = {
      id: domainId('achievement'),
      bountyId: bounty.id,
      sourceRecordId: recId,
      sourceProjectId: bounty.linkedProjectId || '',
      title: '🎁 ' + rewardLabel + ' · ' + bounty.title,
      reward: rewardLabel,
      date: redeemedDate,
      projectType: bounty.pavilionId || 'cultivation',
      projectName: bounty.linkedProjectTitle || bounty.title,
      projectTypeLabel: (PAVILION_META[bounty.pavilionId]?.name) || bounty.pavilionLabel || '修身阁',
      metrics: [{ name: '悬赏验收与收奖闭环', target: bounty.criteria, actual: '家长核验达标 · 已确认收到奖励：' + rewardLabel }],
      media: report.media,
      proof: report.media.map(m => m.path).join('\n'),
      verifiedByEmailId: bounty.verifiedByEmailId || '',
      verifiedByEmailFrom: bounty.verifiedByEmailFrom || '',
      rewardReceiptMailId: bounty.rewardReceiptMailId,
      issuer: bounty.verifiedBy || '家长邮件核验发奖',
      desc: '【悬赏契约完结·奖励已收到】' + rewardLabel + (bounty.parentComment ? '\n【家长核验寄语】' + bounty.parentComment : '')
    };
    window.ACHIEVEMENT_STATE.cultivationItems.push(award);
    bounty.achievementId = award.id;
  }
  if (typeof syncDomainMilestones === 'function') syncDomainMilestones();
  domainEvent('bounty.redeemed', bounty.id, '孩子已发信确认收到奖励，悬赏契约《' + bounty.title + '》圆满完结', { bountyId: bounty.id, achievementId: bounty.achievementId || null });
  refreshDomainProjections();
  if (typeof recalcAndRenderGlobalHUD === 'function') recalcAndRenderGlobalHUD();
  renderBountyModalAndBillboard();
  notifyIslandStateChanged();
  showIslandToast('🏆 已向家长发送「奖励已收到」回信，《' + bounty.title + '》圆满完结并沉淀到成就馆！');
  return true;
}
function claimBountyRewardFromMail(messageId) {
  return markBountyAchievedFromMail(messageId);
}
function adoptParentReplyForBounty(messageId) {
  const box = familyMailboxState(), msg = box.messages.find(m => m.id === messageId);
  if (!msg) return false;
  const bounty = getDomainState().bounties.find(b => b.id === msg.bountyId) || window.BOUNTY_STATE;
  const parsed = parseBountyDecisionFromMail(msg, bounty?.reward || '');
  if (parsed.decision === 'needs_work') return markBountyUnmetFromMail(messageId);
  return markBountyAchievedFromMail(messageId);
}
function adoptBountyProposalFromMail(messageId) {
  const state = getDomainState(), box = familyMailboxState(), msg = box.messages.find(m => m.id === messageId);
  if (!msg) return false;
  if (msg.adoptedForBountyId) {
    const existing = (state.bounties || []).find(b => b.id === msg.adoptedForBountyId);
    if (existing) {
      selectDomainBounty(existing.id);
      closeGrowthDialog('family-mailbox-dialog');
      openBountyModal();
      return existing;
    }
  }
  if (!msg.isNewBountyProposal || !isMailFromConfiguredParent(msg)) return false;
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
  if (thread) { thread.bountyId = bounty.id; thread.category = 'bounty'; thread.unreadCount = (box.messages || []).filter(m => m.threadId === thread.id && m.direction === 'inbound' && !m.read).length; }
  updateMailboxLauncherBadge();
  domainEvent('bounty.received-by-mail', bounty.id, '从家长邮件收到新的亲子悬赏《' + bounty.title + '》', { bountyId: bounty.id, mailId: msg.id });
  selectDomainBounty(bounty.id);
  closeGrowthDialog('family-mailbox-dialog');
  openBountyModal();
  showIslandToast('📩 已拆开爸爸妈妈的悬赏来信！点下方按钮即可接受挑战。');
  return bounty;
}
function isMailFromConfiguredParent(message) {
  const parent=familyMailConfig().parentEmail;
  return message?.direction==='inbound'&&(!parent||String(message.from||'').trim().toLowerCase()===parent.toLowerCase());
}
function renderBountyMailPanel() {
  const modal = document.getElementById('bounty-modal-backdrop');
  if (!modal) return;
  const body = document.getElementById('bounty-modal-body') || modal.querySelector('.bounty-dialog-body');
  if (!body) return;
  const box = familyMailboxState(), cfg = familyMailConfig();

  // 1. Incoming parent bounty proposal emails waiting to be unpacked
  const proposalsBox = document.getElementById('bounty-incoming-proposals');
  const proposals = (box.messages || []).filter(m => isMailFromConfiguredParent(m) && m.isNewBountyProposal && !m.adoptedForBountyId);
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

  // 2b. Linked Pavilion Project Guide & Progress Card
  const projGuide = document.getElementById('bounty-project-guide');
  const report = b ? bountyProjectExecutionReport(b) : null;
  if (b && projGuide && b.status !== 'published') {
    projGuide.hidden = false;
    const pavId = b.pavilionId || 'cultivation';
    const pavName = (PAVILION_META[pavId]?.name) || b.pavilionLabel || '修身阁';
    if (report.project) {
      const p = report.project, prog = report.progress;
      const evalBadge = escapeIslandText('🏁 ' + report.goalSummary);
      const pStateLabel = p.moduleRemoved ? '所属模块已删除' : prog.status;
      const pSpanText = prog.planStartDate && prog.planEndDate ? (prog.planStartDate + ' ～ ' + prog.planEndDate) : '待脑图排期';
      projGuide.innerHTML = '<h3>🧭 关联场馆项目与执行情况</h3>'
        + '<p><strong>' + escapeIslandText((PAVILION_META[p.pavilion]?.icon || '🧭') + ' ' + pavName + ' · 《' + p.title + '》') + '</strong>（' + escapeIslandText(pSpanText + ' · ' + pStateLabel) + '）</p>'
        + '<p class="growth-muted">节点验收进度：<strong>' + (prog?.progress ?? 0) + '%</strong>（' + (prog?.completedNodesCount ?? 0) + '/' + (prog?.totalNodesCount ?? 0) + ' 节点） · 执行记录 <strong>' + report.records.length + '</strong> 条（累计专注 ' + report.totalMinutes + ' 分钟，物证 ' + report.media.length + ' 份） · ' + evalBadge + '</p>'
        + '<div class="mailbox-toolbar">'
        + growthAction('🗺️ 打开项目脑图继续规划/查看', 'closeBountyModal();enterTertiaryWorkspace(' + JSON.stringify(p.id) + ')', b.status !== 'accepted')
        + (b.status === 'accepted' ? growthAction('🔗 解除项目关联', 'unlinkProjectFromBounty(' + JSON.stringify(b.id) + ')', true) : '')
        + '</div>';
    } else if (b.status === 'accepted') {
      const boundProjectIds = new Set((getDomainState().bounties || []).filter(x => x && x.id !== b.id && x.linkedProjectId).map(x => x.linkedProjectId));
      const candidates = (getDomainState().projects || []).filter(p => !p.moduleRemoved && !p.isArchived && !['paused', 'ended', 'cancelled'].includes(p.status) && p.pavilion === pavId && (!p.sourceBountyId || p.sourceBountyId === b.id) && !boundProjectIds.has(p.id));
      projGuide.innerHTML = '<h3>🧭 下一步：在「' + escapeIslandText(pavName) + '」创建项目并规划任务</h3>'
        + '<p class="growth-muted">接受悬赏后，请先在对应的成长场馆建立项目并规划目标、日常任务与目标评估；项目结束后回到这里即可一键把执行记录与目标达成情况汇总发给家长！</p>'
        + '<div class="mailbox-toolbar">'
        + growthAction('🚀 在「' + pavName + '」一键创建悬赏项目并规划', 'createProjectForBounty(' + JSON.stringify(b.id) + ')')
        + growthAction('🧭 前往「' + pavName + '」手动新建项目', 'closeBountyModal();enterSecondaryWorkspace(' + JSON.stringify(pavId) + ',\'gantt\')', true)
        + '</div>'
        + (candidates.length
          ? '<div class="bounty-project-link-row"><select id="bounty-link-project-select">' + candidates.map(p => '<option value="' + escapeIslandText(p.id) + '">' + escapeIslandText(p.title + '（' + (p.startDate && p.endDate ? p.startDate + ' ～ ' + p.endDate : '待脑图排期') + '）') + '</option>').join('') + '</select>' + growthAction('🔗 关联此项目', 'linkProjectToBounty(' + JSON.stringify(b.id) + ')', true) + '</div>'
          : '');
    } else {
      projGuide.hidden = true;
    }
  } else if (projGuide) {
    projGuide.hidden = true;
    projGuide.innerHTML = '';
  }

  // 3. Deadline banner & period check-in records preview
  const deadlineEl = document.getElementById('bounty-deadline-banner');
  const periodEl = document.getElementById('bounty-period-records-preview');
  if (b && deadlineEl) {
    const today = domainDate(), leftDays = diffGanttDays(today, b.endDate || today);
    if (b.status === 'redeemed') {
      deadlineEl.innerHTML = '<div class="mail-relay-pill is-ready">🏆 悬赏契约已圆满完结 · 已确认收到奖励：<strong>' + escapeIslandText(b.awardedReward || b.reward) + '</strong>（已沉淀到成就馆）</div>';
    } else if (b.status === 'achieved') {
      deadlineEl.innerHTML = '<div class="mail-relay-pill is-ready">✅ 家长核验已达标！约定奖励：<strong>' + escapeIslandText(b.awardedReward || b.reward) + '</strong> · 真实收到奖励后请点击下方按钮回信告知家长以完结契约。</div>';
    } else if (b.status === 'unmet') {
      deadlineEl.innerHTML = '<div class="mail-relay-pill is-warn">❌ 本次悬赏经家长核验标记为「未达标」已结案。</div>';
    } else if (b.status === 'accepted' && b.submittedAt) {
      deadlineEl.innerHTML = '<div class="mail-relay-pill is-ready">📨 项目执行记录与目标达成汇总邮件已发出（' + escapeIslandText(b.submittedAt.slice(0, 16).replace('T', ' ')) + '），等待爸爸妈妈回信核验！</div>';
    } else if (b.status === 'accepted' && (leftDays <= 0 || report?.projectEnded)) {
      deadlineEl.innerHTML = '<div class="mail-relay-pill is-due">⏰ 关联项目已结束或契约到期啦！点击下方「📮 汇总成果发给家长」即可把执行记录与目标达成情况发给家长核验。</div>';
    } else if (b.status === 'accepted') {
      deadlineEl.innerHTML = '<div class="mail-relay-pill is-warn">⏳ 挑战进行中 · 距离契约到期（' + escapeIslandText(b.endDate) + '）还有 ' + leftDays + ' 天（项目完成后即可汇总成果发给家长）</div>';
    } else {
      deadlineEl.innerHTML = '<div class="mail-relay-pill is-warn">📩 这是爸爸妈妈发来的悬赏契约，点下方「接受挑战并回信」后即可在对应场馆建项目规划！</div>';
    }
  } else if (deadlineEl) { deadlineEl.innerHTML = ''; }

  if (b && periodEl && b.status === 'accepted' && report) {
    const goalText = escapeIslandText(report.goalSummary);
    periodEl.innerHTML = '<p class="growth-muted">📊 将自动汇总发送：' + (report.project ? '项目《' + escapeIslandText(report.project.title) + '》执行记录 ' : '契约期间相关打卡 ') + '<strong>' + report.records.length + ' 条</strong>（累计专注 ' + report.totalMinutes + ' 分钟，物证 ' + report.media.length + ' 份，' + goalText + '）。</p>';
  } else if (periodEl) { periodEl.innerHTML = ''; }

  // 4. Parent-Child Email Thread & Parent Verification Decision Panel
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
  const verdict = latestBountyMailDecision(b,msgs);
  const latestReply = verdict?.message;
  const latestDecision = verdict?.decision;

  let decisionCardHtml = '';
  if (b.status === 'redeemed') {
    decisionCardHtml = '<div class="bounty-award-box is-claimed"><h4>🏆 悬赏契约已圆满完结 · 奖励已签收并沉淀到成就馆</h4><p>真实收到奖励：<strong>' + escapeIslandText(b.awardedReward || b.reward) + '</strong></p><p>家长核验寄语：' + escapeIslandText(b.parentComment || '已核验达标') + '</p>' + (b.rewardReceiptMailId ? '<small class="growth-muted">收奖回信凭证：' + escapeIslandText(b.rewardReceiptMailId) + '</small>' : '') + '<div class="mailbox-toolbar" style="margin-top:8px;">' + growthAction('🏆 去成就馆看看这份荣誉', 'closeBountyModal();enterSecondaryWorkspace(\'achieve\',\'specialized\')') + '</div></div>';
  } else if (b.status === 'achieved') {
    decisionCardHtml = '<div class="bounty-award-box is-ready"><h4>✅ 家长核验已达标 · 等待真实发放奖励后回信签收</h4><p>约定/核准奖励：<strong>' + escapeIslandText(b.awardedReward || b.reward) + '</strong></p><p>家长核验寄语：' + escapeIslandText(b.parentComment || '核验已达标') + '</p><p class="growth-muted">请等爸爸妈妈在现实中把奖励真实兑现给你后，点击下方按钮发邮件告知家长「奖励已收到」，本次悬赏流程即圆满完结。</p><div class="mailbox-toolbar" style="margin-top:8px;">' + growthAction('🎁 奖励已收到 · 发邮件告知家长并完结', 'openBountyRewardReceiptMail(' + JSON.stringify(b.id) + ')') + '</div></div>';
  } else if (b.status === 'unmet') {
    decisionCardHtml = '<div class="bounty-award-box is-unmet"><h4>❌ 悬赏契约已标记为「未达标」结案</h4><p>家长核验意见：' + escapeIslandText(b.parentComment || '本次核验未达标') + '</p><p class="growth-muted">诚实记录未达标也是成长的一部分，复盘总结经验后，欢迎下次重新向家长挑战！</p></div>';
  } else if (b.status === 'accepted' && b.submittedAt && latestReply && latestDecision?.decision === 'approved') {
    decisionCardHtml = '<div class="bounty-award-box is-ready"><h4>🎉 收到爸爸妈妈的核验邮件：已达标！</h4><p>核准奖励：<strong>' + escapeIslandText(latestDecision.awardedReward) + '</strong></p><p>家长回信：' + escapeIslandText(latestDecision.comment) + '</p><small class="growth-muted">发件家长：' + escapeIslandText(latestReply.senderName || '家长') + (latestReply.from ? '（' + escapeIslandText(latestReply.from) + '）' : '') + ' · ' + escapeIslandText(latestReply.date) + '</small><div class="mailbox-toolbar" style="margin-top:8px;">' + growthAction('✅ 确认核验结果 · 标记为已达标', 'markBountyAchievedFromMail(' + JSON.stringify(latestReply.id) + ')') + '</div></div>';
  } else if (b.status === 'accepted' && latestReply && latestDecision?.decision === 'needs_work') {
    decisionCardHtml = '<div class="bounty-award-box is-unmet"><h4>📋 收到爸爸妈妈的核验邮件：未达标</h4><p>家长回信：' + escapeIslandText(latestDecision.comment) + '</p><p class="growth-muted">确认后将把本次悬赏契约标记为「未达标」结案。</p><div class="mailbox-toolbar" style="margin-top:8px;">' + growthAction('❌ 确认核验结果 · 标记为未达标', 'markBountyUnmetFromMail(' + JSON.stringify(latestReply.id) + ')') + '</div></div>';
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
        + growthAction('查看完整邮件','closeBountyModal();openFamilyMailbox("bounty",'+JSON.stringify(m.threadId)+')',true)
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
