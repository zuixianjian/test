import { domainId, domainDate, domainRecordPlanDate, domainValidDate } from './domain.mjs';

export function mailRecordStatus(record) {
  if (record.validated === true) return record.goalAchieved === false || record.outcome === 'unmet' ? '未达标' : '已达标';
  return record.outcome === 'attempted' ? '真实尝试' : '历史未核验';
}

export function mailExecutionRecordLines(record, nodes = []) {
  const snapshot = record.sourceSnapshot?.cardPayload;
  const plan = snapshot || nodes.find(node => node.id === record.nodeId)?.cardPayload || {};
  const fieldValue = value => typeof value === 'boolean' ? (value ? '是' : '否') : String(value ?? '');
  const measurement = record.measurementDate;
  const planned = domainRecordPlanDate(record);
  const focus = Number(record.focusSeconds) || 0;
  const minutes = Math.floor(focus / 60);
  const seconds = focus % 60;
  return [
    ...(domainValidDate(planned) && planned !== record.date ? ['  计划日：' + planned] : []),
    ...(domainValidDate(measurement) && measurement !== record.date ? ['  实际测量日：' + measurement] : []),
    ...(focus > 0 ? ['  专注：' + minutes + ' 分钟' + (seconds ? ' ' + seconds + ' 秒' : '')] : []),
    ...(record.metrics || []).map(metric => {
      const actual = metric.measurement?.value ?? metric.actual;
      const unit = metric.unit || '';
      const target = String(metric.targetValue ?? metric.target ?? '');
      const score = Number.isFinite(metric.measurement?.maxScore) ? '（原始得分 ' + metric.measurement.rawScore + '/' + metric.measurement.maxScore + '）' : '';
      return '  指标 ' + metric.name + '：实测 ' + (actual === '' || actual == null ? '未填' : actual + (metric.measurement ? unit : '')) +
        score + (target ? '，目标 ' + target + (target.endsWith(unit) ? '' : unit) : '') +
        (typeof metric.passed === 'boolean' ? (metric.passed ? '（达标）' : '（未达标）') : '');
    }),
    ...Object.entries(record.checklistResults || {}).map(([id, value]) => '  清单 ' + (plan.checklist?.find(item => item.id === id)?.title || id) + '：' + (value ? '已完成' : '未完成')),
    ...Object.entries(record.customFieldValues || {}).map(([key, value]) => '  ' + (plan.customFieldsSchema?.find(field => field.key === key)?.label || key) + '：' + fieldValue(value)),
    ...(record.improvementList || []).map(item => '  下一步：' + item.actionItem),
    ...(record.assessmentErrors || []).map(message => '  尚待完善：' + message),
    ...(record.reflection ? ['  心得：' + String(record.reflection).replace(/\r?\n/g, '\n  ')] : []),
    ...((record.media || []).length ? ['  附件：' + record.media.map(item => item.name || '未命名原件').join('、')] : [])
  ];
}

export function mailReportMedia(media) {
  return [...new Map(media.filter(item => item?.path).map(item => [item.path, item])).values()];
}

export const mailCategoryMeta = {
  bounty: { icon: '⚔️', label: '悬赏契约往来' },
  principle: { icon: '📜', label: '行为规范与家风' },
  share: { icon: '💌', label: '成长家书' }
};

export function normalizeMailCategory(value = '') {
  const key = String(value || '').trim();
  return key === 'bounty' || key === 'principle' ? key : 'share';
}

export const mailStatusMeta = {
  queued: { icon: '⏳', label: '待发送（本地暂存）' },
  sending: { icon: '📤', label: '正在经中继发送…' },
  sent: { icon: '✅', label: '已真实发出' },
  failed: { icon: '⚠️', label: '发送失败（可重试）' },
  received: { icon: '📩', label: '家长来信' }
};

export function stripQuotedEmailReply(rawText = '') {
  const lines = String(rawText || '').replace(/\r\n/g, '\n').split('\n');
  const kept = [];
  for (const line of lines) {
    const trimmed = line.trim();
    // Cut off at standard reply/quote delimiters across QQ, 163, Gmail, Apple Mail, Outlook
    if (/^-{3,}\s*(?:原始邮件|Original Message)/i.test(trimmed)) break;
    if (/^在\s*\d{4}[-年/].*写道\s*[:：]?$/.test(trimmed)) break;
    if (/^On\s+.+wrote\s*[:：]?$/i.test(trimmed)) break;
    if (/^(?:发件人|From|发送时间|Sent)\s*[:：]/i.test(trimmed)) break;
    if (/^【(?:契约与关联项目|契约信息|目标达成情况|项目执行记录明细)】/.test(trimmed)) break;
    if (/^[>》]/.test(trimmed)) continue;
    kept.push(line);
  }
  return kept.join('\n').trim();
}

export function normalizeMailbox(value = {}) {
  const raw = value && typeof value === 'object' ? value : {};
  const threads = Array.isArray(raw.threads) ? raw.threads : [];
  const messages = Array.isArray(raw.messages) ? raw.messages : [];
  for (const t of threads) { if (t && typeof t === 'object') t.category = normalizeMailCategory(t.category); }
  const adoptedPrincipleThreads = new Set(messages.filter(m => m && m.adoptedForPrincipleId && m.threadId).map(m => m.threadId));
  for (const m of messages) {
    if (!m || typeof m !== 'object') continue;
    m.category = normalizeMailCategory(m.category);
    if (m.direction === 'inbound' && !m.adoptedForPrincipleId && !m.adoptedForBountyId) {
      const th = threads.find(t => t && t.id === m.threadId);
      const tags = extractMailTags(m.subject || m.displaySubject || '', m.metadata || {}, m.body || '');
      const isReply = tags.isReply || Boolean(m.inReplyTo || m.references?.length);
      const hasLinkedBounty = Boolean(tags.bountyId || m.bountyId || th?.bountyId);
      const inAdoptedPrincipleThread = Boolean(m.threadId && adoptedPrincipleThreads.has(m.threadId));
      if (tags.isNewBountyProposal && !hasLinkedBounty && !isReply) {
        m.isNewBountyProposal = true;
        m.category = 'bounty';
        if (th) th.category = 'bounty';
      } else if (hasLinkedBounty || isReply) {
        m.isNewBountyProposal = false;
        if (!m.bountyId && !m.replyLinked && (tags.bountyId || th?.bountyId)) m.bountyId = tags.bountyId || th.bountyId;
      }
      if (tags.isPrincipleProposal && !tags.principleId && !hasLinkedBounty && !isReply && !inAdoptedPrincipleThread) {
        m.isPrincipleProposal = true;
        m.category = 'principle';
        if (th) th.category = 'principle';
      } else if (isReply || inAdoptedPrincipleThread) {
        m.isPrincipleProposal = false;
      }
    }
  }
  return {
    schemaVersion: 1,
    threads,
    messages,
    lastFetchedAt: String(raw.lastFetchedAt || ''),
    lastSyncAccount: String(raw.lastSyncAccount || ''),
    lastSyncError: String(raw.lastSyncError || ''),
    ...(raw.localConfig ? { localConfig: raw.localConfig } : {})
  };
}

export function extractMailTags(subject = '', metadata = {}, body = '') {
  const text = String(subject || '').trim();
  const isReply = /^(?:\s*(?:Re|Fwd|Fw|回复|答复|转发)\s*[:：]\s*)+/i.test(text);
  // Strip optional leading prefixes like "主题：", "标题：", "Subject:", "Re:", "回复：", emoji/brackets
  const normalizedSubject = text
    .replace(/^(?:\s*(?:Re|Fwd|Fw|Subject|主题|标题|回复|答复|转发)\s*[:：]\s*)+/i, '')
    .replace(/^[\s🏮⚔️📜📌✨🌟]+/u, '')
    .trim();
  const firstBodyLine = String(body || '').split(/\r?\n/).map(s => s.trim()).find(Boolean) || '';
  const normalizedBodyHead = firstBodyLine
    .replace(/^(?:\s*(?:Subject|主题|标题)\s*[:：]\s*)+/i, '')
    .replace(/^[\s🏮⚔️📜📌✨🌟]+/u, '')
    .trim();
  const bountyMatch = text.match(/\[YI-BOUNTY:([A-Za-z0-9_-]+)\]/i);
  const principleMatch = text.match(/\[YI-PRINCIPLE:([A-Za-z0-9_-]+)\]/i);
  const threadMatch = text.match(/\[YI-THREAD:([A-Za-z0-9_-]+)\]/i);
  const actionMatch = text.match(/\[YI-ACTION:([a-z_-]+)\]/i);
  const bountyId = String(metadata?.bountyId || (bountyMatch ? bountyMatch[1] : '')).trim();
  const principleId = String(metadata?.principleId || (principleMatch ? principleMatch[1] : '')).trim();
  const threadId = String(metadata?.threadId || (threadMatch ? threadMatch[1] : '')).trim();
  const action = String(metadata?.action || (actionMatch ? actionMatch[1] : '')).trim().toLowerCase();
  const bountyPrefixRe = /^(?:[【\[]\s*(?:悬赏|亲子挑战)\s*[】\]]|(?:悬赏|亲子挑战)\s*[:：])/;
  const principlePrefixRe = /^(?:[【\[]\s*(?:家风传承|家风传递|家风|家庭约定|约定|行为规范|规范)\s*[】\]]|(?:家风传承|家风传递|家风|家庭约定|约定|行为规范|规范)\s*[:：])/;
  const isNewBountyProposal = bountyId.toUpperCase() === 'NEW' || action === 'publish' || (!isReply && (bountyPrefixRe.test(normalizedSubject) || (!bountyId && bountyPrefixRe.test(normalizedBodyHead))));
  const isPrincipleProposal = !isNewBountyProposal && !bountyId && (
    principleId.toUpperCase() === 'NEW' ||
    action === 'principle_propose' ||
    (!isReply && (principlePrefixRe.test(normalizedSubject) || principlePrefixRe.test(normalizedBodyHead)))
  );
  return {
    bountyId: bountyId.toUpperCase() === 'NEW' ? '' : bountyId,
    principleId: principleId.toUpperCase() === 'NEW' ? '' : principleId,
    threadId,
    action,
    isReply,
    isNewBountyProposal,
    isPrincipleProposal
  };
}

export function buildTaggedMailSubject(subject, { bountyId = '' } = {}) {
  const clean = String(subject || '').replace(/\s*\[YI-[A-Z]+:[^\]]+\]/gi, '').trim();
  return bountyId ? `${clean} [YI-BOUNTY:${bountyId}]` : clean;
}

export function ensureMailboxOnState(state) {
  state.growth = state.growth || {};
  state.growth.mailbox = normalizeMailbox(state.growth.mailbox);
  return state.growth.mailbox;
}

export function recoverInterruptedMail(state) {
  for (const message of ensureMailboxOnState(state).messages) {
    if (message.direction !== 'outbound' || message.status !== 'sending') continue;
    message.status = 'failed';
    message.errorMessage = '上次发信中断，尚未收到中继回执。可在信箱重试同一封邮件。';
  }
}

function mailDraftContent(input) {
  const subject = String(input.subject || '').trim();
  const body = String(input.body || '').trim();
  const media = Array.isArray(input.media) ? mailReportMedia(input.media) : [];
  const displaySubject = subject.replace(/\s*\[YI-[A-Z]+:[^\]]+\]/gi, '').trim();
  if (!displaySubject || displaySubject.length > 120) throw Error('请填写 1～120 字的邮件主题。');
  if (!body && !media.length) throw Error('请写几句话，或附带照片、视频或录音后再发信。');
  return {subject,displaySubject,body,media};
}

export function reviseQueuedMailMessage(state, id, input, at = new Date().toISOString()) {
  const box = ensureMailboxOnState(state);
  const message = box.messages.find(item => item.id === id);
  if (!message || message.direction !== 'outbound' || !['queued', 'failed'].includes(message.status)) throw Error('邮件状态已变化，请重新打开。');
  const {subject,displaySubject,body,media} = mailDraftContent(input);
  const thread = box.threads.find(item => item.id === message.threadId);
  if (!thread) throw Error('找不到邮件会话，请重新打开亲子信箱。');
  Object.assign(message,{subject:buildTaggedMailSubject(subject,{bountyId:message.bountyId}),displaySubject,body,media,status:'queued',errorMessage:''});
  if (input.from) message.from = input.from;
  if (input.to) message.to = input.to;
  thread.updatedAt = at;
  return {thread,message};
}

export function composeMailMessage(state, input, at = new Date().toISOString()) {
  const {subject,displaySubject,body,media} = mailDraftContent(input);
  const box = ensureMailboxOnState(state);
  const category = normalizeMailCategory(input.category);
  const bountyId = String(input.bountyId || '').trim();
  const sourceRefs = Array.isArray(input.sourceRefs) ? [...input.sourceRefs] : [];
  let thread = input.threadId ? box.threads.find(t => t.id === input.threadId) : null;
  if (thread?.bountyId && bountyId && thread.bountyId !== bountyId) throw Error('邮件会话与悬赏契约不一致，请重新打开。');
  if (!thread && bountyId) thread = box.threads.find(t => t.bountyId === bountyId);
  const messageCategory = bountyId || thread?.bountyId ? 'bounty' : thread?.category || category;
  if (!thread) {
    thread = {
      id: domainId('mail-thread'),
      subject: displaySubject,
      category: messageCategory,
      bountyId: bountyId || '',
      createdAt: at,
      updatedAt: at,
      unreadCount: 0
    };
    box.threads.unshift(thread);
  } else {
    thread.updatedAt = at;
    if (bountyId && !thread.bountyId) thread.bountyId = bountyId;
  }
  const taggedSubject = buildTaggedMailSubject(subject, {
    bountyId: bountyId || thread.bountyId,
    threadId: thread.id,
    action: input.action || ''
  });
  const message = {
    id: domainId('mail-msg'),
    remoteMessageId: '',
    threadId: thread.id,
    inReplyTo: String(input.inReplyTo || ''),
    direction: 'outbound',
    status: 'queued',
    category: messageCategory,
    bountyId: bountyId || thread.bountyId || '',
    action: String(input.action || ''),
    from: String(input.from || '').trim(),
    to: String(input.to || '').trim(),
    senderName: String(input.senderName || '小岛民').trim(),
    recipientName: String(input.recipientName || '爸爸妈妈').trim(),
    subject: taggedSubject,
    displaySubject,
    body,
    date: domainDate(new Date(at)),
    createdAt: at,
    sentAt: '',
    receivedAt: '',
    errorMessage: '',
    read: true,
    media,
    sourceRefs,
    metadata: {
      ...(input.metadata || {}),
      bountyId: bountyId || thread.bountyId || '',
      threadId: thread.id,
      action: String(input.action || '')
    }
  };
  box.messages.push(message);
  return { thread, message };
}

export function markMailSendResult(state, localMessageId, result, at = new Date().toISOString()) {
  const box = ensureMailboxOnState(state);
  const msg = box.messages.find(m => m.id === localMessageId);
  if (!msg) return null;
  if (result && result.ok) {
    msg.status = 'sent';
    msg.remoteMessageId = String(result.remoteMessageId || msg.remoteMessageId || msg.id);
    msg.sentAt = String(result.sentAt || at);
    msg.errorMessage = '';
  } else {
    msg.status = 'failed';
    msg.errorMessage = String(result?.error || '中继服务未响应，邮件已安全留在本地，可稍后重试。');
  }
  const thread = box.threads.find(t => t.id === msg.threadId);
  if (thread) thread.updatedAt = at;
  return msg;
}

export function ingestRemoteInboxMessages(state, remoteMessages = [], at = new Date().toISOString()) {
  const box = ensureMailboxOnState(state);
  const added = [];
  const byId = new Map();
  for (const message of box.messages) {
    if (message.id) byId.set(message.id,message);
    if (message.remoteMessageId) byId.set(message.remoteMessageId,message);
  }
  for (const raw of Array.isArray(remoteMessages) ? remoteMessages : []) {
    if (!raw || typeof raw !== 'object') continue;
    const remoteId = String(raw.remoteMessageId || raw.messageId || raw.id || '').trim();
    if (!remoteId) continue;
    if (byId.has(remoteId)) continue;
    const rawSubject = String(raw.subject || '来自家长的来信').trim();
    const rawBody = String(raw.text || raw.body || '').trim();
    const tags = extractMailTags(rawSubject, raw.metadata || {}, rawBody);
    const referenceIds = [raw.inReplyTo, ...(Array.isArray(raw.references) ? raw.references.slice().reverse() : [raw.references])]
      .flatMap(value => String(value || '').trim().split(/\s+/)).filter(Boolean);
    const parentMsg = referenceIds.map(id => byId.get(id)).find(Boolean);
    let thread = parentMsg ? box.threads.find(t => t.id === parentMsg.threadId) : null;
    if (!parentMsg && tags.threadId) {
      thread = box.threads.find(t => t.id === tags.threadId && (!tags.bountyId || t.bountyId === tags.bountyId));
    }
    if (!parentMsg && !thread && tags.bountyId) thread = box.threads.find(t => t.bountyId === tags.bountyId);
    const displaySubject = rawSubject.replace(/\s*\[YI-[A-Z]+:[^\]]+\]/gi, '').trim() || rawSubject;
    if (!parentMsg && !thread && !tags.bountyId && /^\s*(?:Re|回复|答复)\s*[:：]/i.test(displaySubject)) {
      const normalizedBase = displaySubject.replace(/^(?:\s*(?:Re|Fwd|回复|答复)\s*[:：]\s*)+/i, '').trim();
      if (normalizedBase) {
        const matches = box.threads.filter(t => String(t.subject || '').replace(/^(?:\s*(?:Re|回复|答复)\s*[:：]\s*)+/i, '').trim() === normalizedBase);
        if (matches.length === 1) thread = matches[0];
      }
    }
    const bountyId = parentMsg ? parentMsg.bountyId || thread?.bountyId || '' : tags.bountyId || thread?.bountyId || '';
    const isReply = tags.isReply || referenceIds.length > 0;
    const category = bountyId || (tags.isNewBountyProposal && !isReply)
      ? 'bounty'
      : (thread?.category || (tags.principleId || (tags.isPrincipleProposal && !isReply)
        ? 'principle'
        : normalizeMailCategory(raw.category)));
    const receivedAt = String(raw.receivedAt || raw.date || at);
    const arrived = Date.parse(receivedAt);
    const validDate = domainDate(new Date(Number.isFinite(arrived) ? arrived : at));
    if (!thread) {
      thread = {
        id: domainId('mail-thread'),
        subject: displaySubject,
        category,
        bountyId,
        createdAt: receivedAt,
        updatedAt: receivedAt,
        unreadCount: 0
      };
      box.threads.unshift(thread);
    } else {
      thread.updatedAt = receivedAt > String(thread.updatedAt || '') ? receivedAt : thread.updatedAt;
      if (bountyId && !thread.bountyId) thread.bountyId = bountyId;
    }
    const msg = {
      id: domainId('mail-in'),
      remoteMessageId: remoteId,
      threadId: thread.id,
      inReplyTo: String(raw.inReplyTo || ''),
      replyLinked: Boolean(parentMsg),
      references: referenceIds,
      direction: 'inbound',
      status: 'received',
      category,
      bountyId,
      action: tags.action || (!isReply && tags.isNewBountyProposal && !bountyId ? 'publish' : (!isReply && tags.isPrincipleProposal ? 'principle_propose' : '')),
      isNewBountyProposal: Boolean(tags.isNewBountyProposal && !bountyId && !isReply),
      isPrincipleProposal: Boolean(tags.isPrincipleProposal && !tags.principleId && !bountyId && !isReply),
      principleId: tags.principleId || '',
      adoptedForPrincipleId: '',
      from: String(raw.from || '').trim(),
      to: String(raw.to || '').trim(),
      senderName: String(raw.senderName || '爸爸妈妈').trim(),
      recipientName: String(raw.recipientName || '小岛民').trim(),
      subject: rawSubject,
      displaySubject,
      body: String(raw.text || raw.body || '').trim(),
      date: validDate,
      createdAt: receivedAt,
      sentAt: '',
      receivedAt,
      errorMessage: '',
      read: false,
      adoptedForBountyId: '',
      media: Array.isArray(raw.media) ? raw.media : [],
      inboundAttachments: Array.isArray(raw.inboundAttachments) ? raw.inboundAttachments : [],
      sourceRefs: [],
      metadata: {...raw.metadata, bountyId, threadId:thread.id}
    };
    box.messages.push(msg);
    byId.set(remoteId,msg);
    byId.set(msg.id,msg);
    thread.unreadCount = box.messages.filter(m => m.threadId === thread.id && m.direction === 'inbound' && !m.read).length;
    added.push(msg);
  }
  box.lastFetchedAt = at;
  box.lastSyncError = '';
  box.threads.sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')));
  return added;
}

export function markThreadRead(state, threadId) {
  const box = ensureMailboxOnState(state);
  for (const m of box.messages) {
    if (m.threadId === threadId && m.direction === 'inbound') m.read = true;
  }
  const thread = box.threads.find(t => t.id === threadId);
  if (thread) thread.unreadCount = 0;
  return true;
}

export function parseBountyProposalFromMail(message) {
  const text = String(message?.body || '');
  const titleLine = String(message?.displaySubject || '')
    .replace(/^(?:\s*(?:Re|Fwd|Subject|主题|标题|回复)\s*[:：]\s*)+/gi, '')
    .replace(/^(?:\s*(?:[【\[]\s*(?:悬赏|亲子挑战)\s*[】\]]|(?:悬赏|亲子挑战)\s*[:：])\s*)+/gi, '')
    .trim();
  const grab = (labels) => {
    for (const label of labels) {
      const m = text.match(new RegExp(`(?:^|\\n)\\s*${label}\\s*[:：]\\s*(.+)`));
      if (m && m[1].trim()) return m[1].trim();
    }
    return '';
  };
  const daysRaw = grab(['天数', '期限', '周期']);
  const daysNum = Number((daysRaw.match(/\d+/) || [])[0]) || 7;
  const pavRaw = grab(['场馆', '模块', '分类']);
  const pavilionId = pavRaw.includes('校史') || pavRaw.includes('学业') ? 'study'
    : pavRaw.includes('武道') || pavRaw.includes('兴趣') ? 'dojo'
    : pavRaw.includes('思辨') || pavRaw.includes('思考') ? 'cognition'
    : 'cultivation';
  const pavilionLabel = { study: '校史馆', dojo: '武道馆', cognition: '思辨馆', cultivation: '修身阁' }[pavilionId];
  return {
    title: (grab(['挑战', '标题', '任务']) || titleLine || '家长来信亲子挑战').slice(0, 40),
    criteria: grab(['验收标准', '要求', '标准']) || text.slice(0, 240) || '按邮件约定完成并汇总成果发给家长验收',
    reward: grab(['心愿奖励', '奖励', '心愿']) || '一起兑现邮件中约定的陪伴心愿',
    days: Math.max(1, Math.min(366, daysNum)),
    pavilionId,
    pavilionLabel
  };
}

export function parseBountyDecisionFromMail(message, fallbackReward = '') {
  const fullText = String(message?.body || '').trim();
  const replyText = stripQuotedEmailReply(fullText);
  const subject = String(message?.displaySubject || message?.subject || '').trim();
  const isReply = /^\s*(?:Re|Fwd|Fw|回复|答复|转发)\s*[:：]/i.test(subject) || message?.inReplyTo || message?.references?.length;
  const action = (replyText.match(/^\s*\[YI-ACTION:(approve|reject)\]\s*$/im)?.[1]
    || (!isReply && (message?.action || message?.metadata?.action)) || '').toLowerCase();
  const combined = isReply ? replyText : subject + '\n' + replyText;
  const rejected = action === 'reject' || /(?:^|[\n，,；;。！!])[ \t]*(?:(?:本次|这次|目前|暂时|还|尚)[ \t]*)?(?:(?:核验|验收|评估)(?:结果[ \t]*[:：])?)?[ \t]*(?:暂未|没|未|未能|没有)(?:达标|完成|通过)(?=$|[\s，,；;。！!])/m.test(combined);
  const rewardMatch = replyText.match(/(?:^|[\n，,。；;])\s*(?:发放奖励|奖励|心愿奖励|心愿)\s*[:：]\s*([^\n]+)/);
  const approved = action === 'approve' ||
    /(?:^|[\n，,；;。！!])[ \t]*(?:(?:本次|这次)[ \t]*)?(?:(?:核验|验收|评估)(?:结果[ \t]*[:：])?[ \t]*已?通过|(?:(?:核验|验收|评估)(?:结果[ \t]*[:：])?)?[ \t]*已达标|符合验收标准)(?=$|[\s，,；;。！!])/m.test(combined);
  const awardedReward = (rewardMatch && rewardMatch[1].trim()) || fallbackReward || '家长邮件确认的荣誉与陪伴奖励';
  return {
    decision: rejected ? 'needs_work' : approved ? 'approved' : 'undetermined',
    awardedReward: awardedReward.slice(0, 120),
    comment: replyText || subject || ''
  };
}

export function parsePrincipleProposalFromMail(message) {
  const text = String(message?.body || '').trim();
  const rawSubj = String(message?.displaySubject || message?.subject || '').trim();
  const titleLine = rawSubj
    .replace(/^(?:\s*(?:Re|Fwd|Fw|Subject|主题|标题|回复|答复|转发)\s*[:：]\s*)+/gi, '')
    .replace(/^[\s🏮📜📌✨🌟]+/u, '')
    .replace(/^(?:\s*(?:[【\[]\s*(?:家风传承|家风传递|家风|家庭约定|约定|行为规范|规范)\s*[】\]]|(?:家风传承|家风传递|家风|家庭约定|约定|行为规范|规范)\s*[:：])\s*)+/gi, '')
    .trim();
  const grab = (labels) => {
    for (const label of labels) {
      const m = text.match(new RegExp(`(?:^|\\n)\\s*${label}\\s*[:：]\\s*(.+)`));
      if (m && m[1].trim()) return m[1].trim();
    }
    return '';
  };
  const firstBodyLine = text.split(/\r?\n/).map(s => s.trim()).find(Boolean) || '';
  const explicitStepText = grab(['分类', '条目', '归类', '维度']);
  const fallbackStepText = rawSubj + ' ' + firstBodyLine;
  const stepMap = [
    ['家风', 'jiafeng'], ['家庭约定', 'jiafeng'], ['约定', 'jiafeng'], ['格物', 'gewu'], ['致知', 'zhizhi'], ['诚意', 'chengyi'],
    ['正心', 'zhengxin'], ['修身', 'xiushen'], ['齐家', 'qijia'], ['治国', 'zhiguo'], ['平天下', 'pingtianxia']
  ];
  let step = '';
  for (const [kw, key] of stepMap) {
    if (explicitStepText && explicitStepText.includes(kw)) { step = key; break; }
  }
  if (!step) {
    for (const [kw, key] of stepMap) {
      if (fallbackStepText.includes(kw)) { step = key; break; }
    }
  }
  if (!step) step = 'xiushen';
  const bodyTitleFallback = firstBodyLine
    .replace(/^(?:\s*(?:Subject|主题|标题)\s*[:：]\s*)+/gi, '')
    .replace(/^(?:\s*(?:[【\[]\s*(?:家风传承|家风传递|家风|家庭约定|约定|行为规范|规范)\s*[】\]]|(?:家风传承|家风传递|家风|家庭约定|约定|行为规范|规范)\s*[:：])\s*)+/gi, '')
    .trim();
  const title = (grab(['名称', '标题', '规范', '家风']) || titleLine || bodyTitleFallback || '家长邮件约定的行为规范').slice(0, 40);
  const statement = (grab(['内容', '约定', '要求', '做法']) || text || title).slice(0, 800);
  const reason = grab(['原因', '寄语', '说明', '意义']).slice(0, 500);
  return {
    title,
    statement,
    step,
    reason,
    senderName: String(message?.senderName || '爸爸妈妈').trim(),
    from: String(message?.from || '').trim()
  };
}

export function buildParentMailFormatGuide(cfg = {}) {
  const childName = String(cfg?.childName || '小岛民').trim() || '小岛民';
  const parentName = String(cfg?.parentName || '爸爸妈妈').trim() || '爸爸妈妈';
  const childEmail = String(cfg?.childEmail || '（孩子邮箱）').trim() || '（孩子邮箱）';
  const parentEmail = String(cfg?.parentEmail || '（家长邮箱）').trim() || '（家长邮箱）';
  const subject = '📘 终身岛民 · 家长邮件交互格式手册（建议星标收藏）';
  const body = [
    `${parentName}您好！`,
    '',
    `这是一份《终身岛民》亲子邮件交互格式手册，建议您在邮箱中星标置顶。平时只需用您的绑定邮箱（${parentEmail}）给${childName}的邮箱（${childEmail}）发信或直接回复，系统就会自动识别并进入对应成长流程。`,
    '',
    '========================================',
    '一、🏮 发送「家风传承 / 家庭约定」',
    '========================================',
    '【用途】发给孩子后进入「个人行为规范 → 第9目 家风传承」考察期，由孩子在修身阁安排长期规范验证（目标 → 长期践行 → 达标评估 → 复盘），达标后沉淀为正式行为规范。',
    '【主题前缀】以「家风：」「家风传承：」「家庭约定：」或「约定：」开头',
    '（若希望归入《大学》八目其他维度，主题可用「规范：」，并在正文写一行「维度：格物 / 致知 / 诚意 / 正心 / 修身 / 齐家 / 治国 / 平天下」）',
    '',
    '【直接复制模板】',
    '主题：家风：诚实守信，答应的事认真做到',
    '',
    '内容：答应爸爸妈妈和同学的事认真做到，遇到困难提前沟通。',
    '原因：诚实守信是我们家最珍贵的家风，希望你在日常生活中长期践行。',
    '',
    '========================================',
    '二、⚔️ 发布「亲子悬赏挑战」与验收发奖',
    '========================================',
    '【1. 家长发榜】主题以「悬赏：」或「亲子挑战：」开头',
    '',
    '【直接复制模板】',
    '主题：悬赏：连续7天独立整理书桌和书包',
    '',
    '验收标准：每天睡前自己整理书桌和书包，并拍照留痕',
    '心愿奖励：周末全家去自然博物馆研学',
    '期限：7天',
    '场馆：修身阁',
    '',
    '（说明：场馆可填 校史馆 / 武道馆 / 思辨馆 / 修身阁，不填默认 修身阁；期限不填默认 7天）',
    '',
    '【2. 孩子项目结束后汇总发给您，请直接「回复」核验】',
    '孩子会在对应场馆完成项目规划与执行，结束后将项目执行记录与目标达成情况汇总发给您，请在原邮件上直接点「回复」（请保留原主题中的 [YI-BOUNTY:...] 标识）：',
    '',
    '- 核验已达标：请明确写「已达标」或「核验通过」，可以附上鼓励寄语。如需调整奖励，另起一行写「奖励：xxx」。真实发放奖励后，孩子会回信确认收到：',
    '  宝贝做得太棒啦！项目执行非常扎实，核验已达标！',
    '  奖励：周末全家去自然博物馆研学',
    '',
    '- 核验未达标：正文中包含「未达标」「未完成」或「未通过」并写明原因，孩子端将把本次悬赏契约标记为「❌ 未达标」结案：',
    '  本次目标未达标，再总结一下原因，下次我们重新立约挑战！',
    '',
    '========================================',
    '三、💌 日常亲子家书与回复孩子的分享',
    '========================================',
    '- 写日常家书：直接给孩子邮箱发信，不加上述特殊前缀即可，孩子在「📮 亲子信箱」查收阅读。',
    '- 回复孩子分享：孩子把成长记录、行为规范进展或项目结业喜讯发给您时，直接点「回复」即可自动归入同一对话。',
    '',
    '========================================',
    '📌 使用小贴士',
    '========================================',
    `1. 请务必使用绑定家长邮箱（${parentEmail}）发信至（${childEmail}），中继服务才能准确识别收取。`,
    '2. 回复悬赏交卷邮件时，请不要删掉主题末尾的 [YI-BOUNTY:...] 标签；普通家书直接回复即可。',
    '3. 家长来信中的文字鼓励、核验结论和家风建议，孩子均可在平板端直接查看（孩子发出的照片、语音与视频附件家长可在邮箱内查收）。'
  ].join('\n');
  return { subject, body, category: 'share' };
}
