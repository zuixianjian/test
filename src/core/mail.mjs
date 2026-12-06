import { domainId, domainDate } from './domain.mjs';

export const mailCategoryMeta = {
  bounty: { icon: '⚔️', label: '悬赏契约往来' },
  share: { icon: '💌', label: '成长分享家书' },
  family: { icon: '🤝', label: '家庭约定协商' },
  inquiry: { icon: '❓', label: '问题求助与讨论' },
  principle: { icon: '📜', label: '行为规范见证' }
};

export const mailStatusMeta = {
  queued: { icon: '⏳', label: '待发送（本地暂存）' },
  sending: { icon: '📤', label: '正在经中继发送…' },
  sent: { icon: '✅', label: '已真实发出' },
  failed: { icon: '⚠️', label: '发送失败（可重试）' },
  received: { icon: '📩', label: '家长来信' }
};

export function normalizeMailbox(value = {}) {
  const raw = value && typeof value === 'object' ? value : {};
  return {
    schemaVersion: 1,
    threads: Array.isArray(raw.threads) ? raw.threads : [],
    messages: Array.isArray(raw.messages) ? raw.messages : [],
    lastFetchedAt: String(raw.lastFetchedAt || ''),
    lastSyncError: String(raw.lastSyncError || '')
  };
}

export function extractMailTags(subject = '', metadata = {}) {
  const text = String(subject || '');
  const bountyMatch = text.match(/\[YI-BOUNTY:([A-Za-z0-9_-]+)\]/i);
  const principleMatch = text.match(/\[YI-PRINCIPLE:([A-Za-z0-9_-]+)\]/i);
  const threadMatch = text.match(/\[YI-THREAD:([A-Za-z0-9_-]+)\]/i);
  const actionMatch = text.match(/\[YI-ACTION:([a-z_-]+)\]/i);
  const bountyId = String(metadata?.bountyId || (bountyMatch ? bountyMatch[1] : '')).trim();
  const principleId = String(metadata?.principleId || (principleMatch ? principleMatch[1] : '')).trim();
  const threadId = String(metadata?.threadId || (threadMatch ? threadMatch[1] : '')).trim();
  const action = String(metadata?.action || (actionMatch ? actionMatch[1] : '')).trim().toLowerCase();
  const isNewBountyProposal = bountyId.toUpperCase() === 'NEW' || action === 'publish' || /^\s*(?:悬赏|亲子挑战)[:：]/.test(text);
  const isPrincipleProposal = !isNewBountyProposal && !bountyId && (
    principleId.toUpperCase() === 'NEW' ||
    action === 'principle_propose' ||
    /^\s*(?:家风传承|家风传递|家风|家庭约定|约定|行为规范|规范)[:：]/.test(text)
  );
  return {
    bountyId: bountyId.toUpperCase() === 'NEW' ? '' : bountyId,
    principleId: principleId.toUpperCase() === 'NEW' ? '' : principleId,
    threadId,
    action,
    isNewBountyProposal,
    isPrincipleProposal
  };
}

export function buildTaggedMailSubject(subject, { bountyId = '', threadId = '', action = '' } = {}) {
  const clean = String(subject || '').trim();
  const tags = [];
  if (bountyId && !clean.includes('[YI-BOUNTY:')) tags.push(`[YI-BOUNTY:${bountyId}]`);
  if (threadId && !clean.includes('[YI-THREAD:')) tags.push(`[YI-THREAD:${threadId}]`);
  if (action && !clean.includes('[YI-ACTION:')) tags.push(`[YI-ACTION:${action}]`);
  return tags.length ? `${clean} ${tags.join(' ')}` : clean;
}

export function ensureMailboxOnState(state) {
  state.growth = state.growth || {};
  state.growth.mailbox = normalizeMailbox(state.growth.mailbox);
  return state.growth.mailbox;
}

export function composeMailMessage(state, input, at = new Date().toISOString()) {
  const box = ensureMailboxOnState(state);
  const subject = String(input.subject || '').trim();
  const body = String(input.body || '').trim();
  const media = Array.isArray(input.media) ? input.media.filter(m => m && m.path) : [];
  if (!subject || subject.length > 120) throw Error('请填写 1～120 字的邮件主题。');
  if (!body && !media.length) throw Error('请写几句话，或附带照片、视频或录音后再发信。');
  const category = Object.prototype.hasOwnProperty.call(mailCategoryMeta, input.category) ? input.category : 'share';
  const bountyId = String(input.bountyId || '').trim();
  const sourceRefs = Array.isArray(input.sourceRefs) ? input.sourceRefs.slice(0, 20) : [];
  let thread = input.threadId ? box.threads.find(t => t.id === input.threadId) : null;
  if (!thread && bountyId) thread = box.threads.find(t => t.bountyId === bountyId);
  if (!thread) {
    thread = {
      id: domainId('mail-thread'),
      subject: subject.replace(/\s*\[YI-[A-Z]+:[^\]]+\]/gi, '').trim() || subject,
      category,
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
    category,
    bountyId: bountyId || thread.bountyId || '',
    action: String(input.action || ''),
    from: String(input.from || '').trim(),
    to: String(input.to || '').trim(),
    senderName: String(input.senderName || '小岛民').trim(),
    recipientName: String(input.recipientName || '爸爸妈妈').trim(),
    subject: taggedSubject,
    displaySubject: subject.replace(/\s*\[YI-[A-Z]+:[^\]]+\]/gi, '').trim() || subject,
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
  for (const raw of Array.isArray(remoteMessages) ? remoteMessages : []) {
    if (!raw || typeof raw !== 'object') continue;
    const remoteId = String(raw.remoteMessageId || raw.messageId || raw.id || '').trim();
    if (!remoteId) continue;
    if (box.messages.some(m => m.remoteMessageId === remoteId || m.id === remoteId)) continue;
    const rawSubject = String(raw.subject || '来自家长的来信').trim();
    const tags = extractMailTags(rawSubject, raw.metadata || {});
    let thread = null;
    if (tags.threadId) thread = box.threads.find(t => t.id === tags.threadId);
    if (!thread && tags.bountyId) thread = box.threads.find(t => t.bountyId === tags.bountyId);
    if (!thread && raw.inReplyTo) {
      const parentMsg = box.messages.find(m => m.remoteMessageId === raw.inReplyTo || m.id === raw.inReplyTo);
      if (parentMsg) thread = box.threads.find(t => t.id === parentMsg.threadId);
    }
    const displaySubject = rawSubject.replace(/\s*\[YI-[A-Z]+:[^\]]+\]/gi, '').trim() || rawSubject;
    const category = Object.prototype.hasOwnProperty.call(mailCategoryMeta, raw.category)
      ? raw.category
      : (tags.bountyId || tags.isNewBountyProposal ? 'bounty' : (tags.principleId || tags.isPrincipleProposal ? 'principle' : 'share'));
    const receivedAt = String(raw.receivedAt || raw.date || at);
    const validDate = /^\d{4}-\d{2}-\d{2}/.test(receivedAt) ? receivedAt.slice(0, 10) : domainDate(new Date(at));
    if (!thread) {
      thread = {
        id: tags.threadId || domainId('mail-thread'),
        subject: displaySubject,
        category,
        bountyId: tags.bountyId || '',
        createdAt: receivedAt,
        updatedAt: receivedAt,
        unreadCount: 0
      };
      box.threads.unshift(thread);
    } else {
      thread.updatedAt = receivedAt > String(thread.updatedAt || '') ? receivedAt : thread.updatedAt;
      if (tags.bountyId && !thread.bountyId) thread.bountyId = tags.bountyId;
    }
    const msg = {
      id: domainId('mail-in'),
      remoteMessageId: remoteId,
      threadId: thread.id,
      inReplyTo: String(raw.inReplyTo || ''),
      direction: 'inbound',
      status: 'received',
      category,
      bountyId: tags.bountyId || thread.bountyId || '',
      action: tags.action || (tags.isNewBountyProposal ? 'publish' : (tags.isPrincipleProposal ? 'principle_propose' : '')),
      isNewBountyProposal: Boolean(tags.isNewBountyProposal && !tags.bountyId),
      isPrincipleProposal: Boolean(tags.isPrincipleProposal && !tags.principleId),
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
      sourceRefs: [],
      metadata: raw.metadata || {}
    };
    box.messages.push(msg);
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
  const titleLine = String(message?.displaySubject || '').replace(/^\s*(?:Re:|回复[:：]|悬赏[:：]|亲子挑战[:：])+/gi, '').trim();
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
  const action = String(message?.action || message?.metadata?.action || '').toLowerCase();
  const text = String(message?.body || '').trim();
  const subject = String(message?.displaySubject || message?.subject || '').trim();
  const combined = subject + '\n' + text;
  const rejected = action === 'reject' || /(?:未完成|未通过|暂未达标|还没达标|需要补做|继续加油再试)/.test(combined);
  const rewardMatch = text.match(/(?:^|\n)\s*(?:发放奖励|奖励|心愿奖励|心愿)\s*[:：]\s*(.+)/);
  const awardedReward = (rewardMatch && rewardMatch[1].trim()) || fallbackReward || '家长邮件确认的荣誉与陪伴奖励';
  return {
    decision: rejected ? 'needs_work' : 'approved',
    awardedReward: awardedReward.slice(0, 120),
    comment: text || subject || '家长已通过邮件确认完成并发放奖励'
  };
}

export function parsePrincipleProposalFromMail(message) {
  const text = String(message?.body || '').trim();
  const rawSubj = String(message?.displaySubject || message?.subject || '').trim();
  const titleLine = rawSubj.replace(/^\s*(?:Re:|回复[:：]|家风传承[:：]|家风传递[:：]|家风[:：]|家庭约定[:：]|约定[:：]|行为规范[:：]|规范[:：])+/gi, '').trim();
  const grab = (labels) => {
    for (const label of labels) {
      const m = text.match(new RegExp(`(?:^|\\n)\\s*${label}\\s*[:：]\\s*(.+)`));
      if (m && m[1].trim()) return m[1].trim();
    }
    return '';
  };
  const stepText = grab(['分类', '条目', '归类', '维度']) + ' ' + rawSubj;
  const stepMap = [
    ['家风', 'jiafeng'], ['家庭约定', 'jiafeng'], ['约定', 'jiafeng'], ['格物', 'gewu'], ['致知', 'zhizhi'], ['诚意', 'chengyi'],
    ['正心', 'zhengxin'], ['修身', 'xiushen'], ['齐家', 'qijia'], ['治国', 'zhiguo'], ['平天下', 'pingtianxia']
  ];
  let step = 'xiushen';
  for (const [kw, key] of stepMap) {
    if (stepText.includes(kw)) { step = key; break; }
  }
  const title = (grab(['名称', '标题', '规范', '家风']) || titleLine || '家长邮件约定的行为规范').slice(0, 40);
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
