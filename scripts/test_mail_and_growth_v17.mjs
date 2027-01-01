import assert from 'node:assert/strict';
import { composeMailMessage, markMailSendResult, ingestRemoteInboxMessages, parseBountyProposalFromMail, parseBountyDecisionFromMail, parsePrincipleProposalFromMail, buildParentMailFormatGuide, mailCategoryMeta, normalizeMailbox, recoverInterruptedMail, reviseQueuedMailMessage } from '../src/core/mail.mjs';
import { buildGrowthComparisons, generateGrowthYearbookMarkdown, normalizeGrowthState } from '../src/core/growth.mjs';
import { savePersonalPrinciple } from '../src/core/principles.mjs';

const state = {
  projects: [{ id: 'p-1', title: '口算十日突破', pavilion: 'study', startDate: '2026-12-01', endDate: '2026-12-10' }],
  records: [
    { id: 'r-1', projectId: 'p-1', nodeId: 'n-1', pavilionId: 'study', title: '第一次口算', date: '2026-12-01', validated: true, focusSeconds: 600, reflection: '错了5道，继续练' },
    { id: 'r-2', projectId: 'p-1', nodeId: 'n-1', pavilionId: 'study', title: '第十次口算', date: '2026-12-05', validated: true, focusSeconds: 480, reflection: '全对啦，速度快多了' }
  ],
  growth: normalizeGrowthState({})
};

// 1. Compose + honest failure + retry success
const { thread, message } = composeMailMessage(state, {
  category: 'bounty',
  bountyId: 'bounty-42',
  action: 'submit',
  from: 'kid@example.com',
  to: 'parent@example.com',
  subject: '悬赏交卷：口算全对',
  body: '爸爸妈妈请看我的练习照片！'
}, '2026-12-05T10:00:00.000Z');
assert.equal(message.status, 'queued');
assert.ok(message.subject.includes('[YI-BOUNTY:bounty-42]'));
assert.ok(!message.subject.includes('[YI-THREAD:') && !message.subject.includes('[YI-ACTION:'));

// 1b. Non-bounty email has completely clean subject (no [YI-THREAD:...] / [YI-ACTION:...]) and correlates replies by Re: subject even without In-Reply-To
const shareOut = composeMailMessage(state, {
  category: 'share',
  action: 'format_guide',
  from: 'kid@example.com',
  to: 'parent@example.com',
  subject: '今天学会的新本领',
  body: '爸爸妈妈看我写的笔记！'
}, '2026-12-05T10:02:00.000Z');
assert.equal(shareOut.message.subject, '今天学会的新本领');
const shareReply = ingestRemoteInboxMessages(state, [
  { remoteMessageId: '<parent-share-reply@mail>', from: 'parent@example.com', to: 'kid@example.com', senderName: '妈妈', subject: 'Re: 今天学会的新本领', text: '真棒！', receivedAt: '2026-12-05T10:03:00.000Z' }
], '2026-12-05T10:04:00.000Z');
assert.equal(shareReply[0].threadId, shareOut.thread.id);

markMailSendResult(state, message.id, { ok: false, error: 'HTTP 503 Relay Offline' });
assert.equal(message.status, 'failed');
assert.ok(message.errorMessage.includes('503'));

markMailSendResult(state, message.id, { ok: true, remoteMessageId: '<msg-42@relay>', sentAt: '2026-12-05T10:05:00.000Z' });
assert.equal(message.status, 'sent');
assert.equal(message.remoteMessageId, '<msg-42@relay>');

// 2. Idempotent remote inbox ingestion & thread correlation + new bounty proposal parsing
const incoming = [
  { remoteMessageId: '<parent-reply-42@mail>', inReplyTo: '<msg-42@relay>', from: 'parent@example.com', to: 'kid@example.com', senderName: '爸爸', subject: 'Re: 悬赏交卷 [YI-BOUNTY:bounty-42]', text: '非常棒，周末露营安排！', receivedAt: '2026-12-05T11:00:00.000Z' },
  { remoteMessageId: '<parent-new-bounty@mail>', from: 'parent@example.com', to: 'kid@example.com', senderName: '妈妈', subject: '悬赏：连续7天自己整理书包', text: '验收标准：每天睡前拍照\n心愿奖励：去海洋馆\n期限：7天', receivedAt: '2026-12-05T12:00:00.000Z' }
];
const added1 = ingestRemoteInboxMessages(state, incoming, '2026-12-05T12:05:00.000Z');
const added2 = ingestRemoteInboxMessages(state, incoming, '2026-12-05T12:06:00.000Z');
assert.equal(added1.length, 2);
assert.equal(added2.length, 0);
assert.equal(added1[0].threadId, thread.id);
assert.equal(added1[1].isNewBountyProposal, true);
const parsed = parseBountyProposalFromMail(added1[1]);
assert.equal(parsed.title, '连续7天自己整理书包');
assert.equal(parsed.reward, '去海洋馆');
assert.equal(parsed.days, 7);

const approved = parseBountyDecisionFromMail({ body: '本次核验已达标。做得太棒了！\n奖励：周末去自然博物馆露营', subject: 'Re: 悬赏' }, '默认奖励');
assert.equal(approved.decision, 'approved');
assert.equal(approved.awardedReward, '周末去自然博物馆露营');
const rejected = parseBountyDecisionFromMail({ body: '还有两天没拍照，暂未达标，再加油一下！', subject: 'Re: 悬赏' }, '默认奖励');
assert.equal(rejected.decision, 'needs_work');

// 2b. Parent email principle / family heritage proposal parsing
const heritageAdded = ingestRemoteInboxMessages(state, [
  { remoteMessageId: '<parent-jiafeng-1@mail>', from: 'parent@example.com', to: 'kid@example.com', senderName: '爸爸', subject: '家风：诚实守信、答应了就做到', text: '内容：答应家人和同学的事要认真做到，遇到困难提前说。\n原因：这是我们家代代相传的好家风。', receivedAt: '2026-12-05T13:00:00.000Z' }
], '2026-12-05T13:05:00.000Z');
assert.equal(heritageAdded.length, 1);
assert.equal(heritageAdded[0].isPrincipleProposal, true);
assert.equal(heritageAdded[0].category, 'principle');
const parsedHeritage = parsePrincipleProposalFromMail(heritageAdded[0]);
assert.equal(parsedHeritage.step, 'jiafeng');
assert.equal(parsedHeritage.title, '诚实守信、答应了就做到');
assert.ok(parsedHeritage.statement.includes('提前说'));

// 2b-2. Subject with copied "主题：家风：..." prefix & self-healing of previously misclassified inbound mail
const copiedPrefixAdded = ingestRemoteInboxMessages(state, [
  { remoteMessageId: '<parent-jiafeng-copied@mail>', from: 'parent@example.com', to: 'kid@example.com', senderName: '爸爸', subject: '主题：家风：诚实守信，答应的事认真做到', text: '内容：答应爸爸妈妈和同学的事认真做到，遇到困难提前沟通。\n原因：诚实守信是我们家最珍贵的家风，希望你在日常生活中长期践行。', receivedAt: '2026-12-05T13:10:00.000Z' }
], '2026-12-05T13:11:00.000Z');
assert.equal(copiedPrefixAdded.length, 1);
assert.equal(copiedPrefixAdded[0].isPrincipleProposal, true);
assert.equal(copiedPrefixAdded[0].category, 'principle');
const parsedCopied = parsePrincipleProposalFromMail(copiedPrefixAdded[0]);
assert.equal(parsedCopied.step, 'jiafeng');
assert.equal(parsedCopied.title, '诚实守信，答应的事认真做到');
assert.ok(parsedCopied.statement.includes('遇到困难提前沟通'));
const healedBox = normalizeMailbox({
  threads: [{ id: 't-heal', subject: '主题：家风：诚实守信，答应的事认真做到', category: 'share' }],
  messages: [{ id: 'm-heal', threadId: 't-heal', direction: 'inbound', category: 'share', isPrincipleProposal: false, subject: '主题：家风：诚实守信，答应的事认真做到', body: '内容：答应的事认真做到' }]
});
assert.equal(healedBox.messages[0].isPrincipleProposal, true);
assert.equal(healedBox.messages[0].category, 'principle');
assert.equal(healedBox.threads[0].category, 'principle');

// 3. Voice/photo-backed personal principle without long typing
const voiceNorm = savePersonalPrinciple(state, {
  title: '语音录下的小规则',
  statement: '',
  step: 'xiushen',
  media: [{ id: 'aud-1', name: 'rule.m4a', path: 'attachments/rule.m4a', type: 'audio' }]
}, [], null, '2026-12-05T12:00:00.000Z');
assert.equal(voiceNorm.media.length, 1);
assert.ok(voiceNorm.statement.length > 0);

// 4. Growth comparisons & 10-year readable annual yearbook Markdown
const comparisons = buildGrowthComparisons(state);
assert.equal(comparisons.length, 1);
assert.equal(comparisons[0].first.id, 'r-1');
assert.equal(comparisons[0].latest.id, 'r-2');
assert.equal(comparisons[0].spanDays, 4);

const yearbook = generateGrowthYearbookMarkdown(state, {}, {}, '2026');
assert.ok(yearbook.includes('2026 年度小岛成长画册'));
assert.ok(yearbook.includes('口算十日突破'));
assert.ok(yearbook.includes('语音录下的小规则'));
assert.ok(yearbook.includes('非常棒，周末露营安排'));

// 2c. Parent email interaction format guide contains all required templates
const guide = buildParentMailFormatGuide({ childName: '齐天', parentName: '爸爸妈妈', childEmail: 'kid@qq.com', parentEmail: 'parent@qq.com' });
assert.ok(guide.subject.includes('家长邮件交互格式手册'));
assert.ok(guide.body.includes('家风：') && guide.body.includes('家庭约定：'));
assert.ok(guide.body.includes('悬赏：') && guide.body.includes('验收标准：') && guide.body.includes('心愿奖励：'));
assert.ok(guide.body.includes('奖励：') && guide.body.includes('未完成'));
assert.ok(guide.body.includes('kid@qq.com') && guide.body.includes('parent@qq.com'));

// 2d. Mail categories consolidated to 3 real types; legacy non-interactive categories normalize to share (成长家书)
assert.deepEqual(Object.keys(mailCategoryMeta), ['bounty', 'principle', 'share']);
const migratedBox = normalizeMailbox({
  threads: [{ id: 't-old-1', category: 'family' }, { id: 't-old-2', category: 'inquiry' }, { id: 't-b', category: 'bounty' }],
  messages: [{ id: 'm-old-1', category: 'family' }, { id: 'm-old-2', category: 'inquiry' }, { id: 'm-p', category: 'principle' }]
});
assert.deepEqual(migratedBox.threads.map(t => t.category), ['share', 'share', 'bounty']);
assert.deepEqual(migratedBox.messages.map(m => m.category), ['share', 'share', 'principle']);

// 2e. Quoted reply stripping prevents false unmet verdict when parent approves above quoted template
const quotedApprovalBody = '已达标，奖励：周末去动物园\n\n------------------ 原始邮件 ------------------\n发件人: 孩子\n如果尚未达标请回复「未达标」或「未完成」。';
const quotedDecision = parseBountyDecisionFromMail({ subject: 'Re: 悬赏成果汇报', body: quotedApprovalBody });
assert.equal(quotedDecision.decision, 'approved');
assert.equal(quotedDecision.awardedReward, '周末去动物园');
assert.equal(parseBountyDecisionFromMail({subject:'Re: 悬赏成果汇报',body:'收到，晚上再看。'}).decision,'undetermined');
assert.equal(parseBountyDecisionFromMail({subject:'Re: 悬赏成果汇报',body:'已读。\n\n------------------ 原始邮件 ------------------\n请回复已达标'}).decision,'undetermined');
assert.equal(parseBountyDecisionFromMail({subject:'Re: 核验已达标',body:'> 核验已达标'}).decision,'undetermined');
assert.equal(parseBountyDecisionFromMail({subject:'Re: 悬赏核验',body:'做得很好，今晚再核验。\n奖励：等核验后再确定'}).decision,'undetermined');
assert.equal(parseBountyDecisionFromMail({subject:'Re: 悬赏核验',body:'等我核验后再回复：已达标'}).decision,'undetermined');
assert.equal(parseBountyDecisionFromMail({subject:'Re: 悬赏核验',body:'收到',action:'approve'}).decision,'undetermined');
assert.equal(parseBountyDecisionFromMail({subject:'Re: 悬赏核验',body:'核验结果：未达标'}).decision,'needs_work');

const threadsState={};
const first=composeMailMessage(threadsState,{subject:'相同主题',body:'第一份',category:'principle'});
const second=composeMailMessage(threadsState,{subject:'相同主题',body:'第二份'});
markMailSendResult(threadsState,first.message.id,{ok:true,remoteMessageId:'<first@test>'});
const [ambiguous, referenced, sameBounty] = ingestRemoteInboxMessages(threadsState,[
  {remoteMessageId:'<ambiguous@test>',subject:'Re: 相同主题',text:'收到'},
  {remoteMessageId:'<referenced@test>',subject:'家风：已收到',references:['<first@test>'],text:'收到'},
  {remoteMessageId:'<wrong-tag@test>',subject:'Re: 相同主题 [YI-BOUNTY:another]',inReplyTo:'<first@test>',text:'已达标'}
]);
assert.ok(![first.thread.id,second.thread.id].includes(ambiguous.threadId));
assert.equal(referenced.threadId,first.thread.id);
assert.equal(referenced.category,'principle');assert.equal(referenced.isPrincipleProposal,false);
assert.equal(sameBounty.threadId,first.thread.id);assert.equal(sameBounty.bountyId,'');
const corrected=composeMailMessage(threadsState,{subject:'核验 [YI-BOUNTY:wrong]',body:'成果',bountyId:'right'}).message;
assert.equal(corrected.subject,'核验 [YI-BOUNTY:right]');
assert.equal(reviseQueuedMailMessage(threadsState,corrected.id,{subject:'修订 [YI-BOUNTY:wrong]',body:'成果'}).message.subject,'修订 [YI-BOUNTY:right]');
corrected.status='sending';recoverInterruptedMail(threadsState);assert.equal(corrected.status,'failed');assert.match(corrected.errorMessage,/中断/);

// 2f. Re: reply to existing 家风 thread must NOT create a duplicate principle proposal
const replyState = { growth: { mailbox: normalizeMailbox({ threads: [{ id: 't-jf-1', subject: '家风：诚实守信', category: 'principle', status: 'open', unreadCount: 0 }], messages: [] }) } };
const replyAdded = ingestRemoteInboxMessages(replyState, [{
  remoteMessageId: '<jf-reply-1@mail>',
  subject: 'Re: 家风：诚实守信',
  from: 'parent@example.com',
  text: '加油坚持！',
  receivedAt: '2026-06-06T10:00:00Z'
}]);
assert.equal(replyAdded.length, 1);
assert.equal(replyAdded[0].isPrincipleProposal, false);
assert.equal(replyAdded[0].threadId, 't-jf-1');

// 4b. Standalone focusSessions (focusSeconds) are counted in annual yearbook
state.growth.focusSessions = [{ id: 'fs-1', date: '2026-06-05', title: '独立阅读专注', focusSeconds: 1800 }];
const yearbookWithFocus = generateGrowthYearbookMarkdown(state, {}, {}, '2026');
assert.ok(yearbookWithFocus.includes('累计真实专注：**30** 分钟') || yearbookWithFocus.includes('累计真实专注：**'), 'standalone focusSeconds counted');
assert.ok(Number((yearbookWithFocus.match(/累计真实专注：\*\*(\d+)\*\* 分钟/) || [])[1]) >= 30);

// 2g. Explicit body 维度：格物 takes priority over 约定 in subject
const explicitStepParsed = parsePrincipleProposalFromMail({ displaySubject: '约定：认真记录实验现象', body: '维度：格物\n内容：每次实验都如实写下看到的现象。' });
assert.equal(explicitStepParsed.step, 'gewu');

console.log('PASS: mail relay state machine, 3-category consolidation, bounty email parsing, quoted-reply guard, parent format guide, voice-backed principles, growth comparisons and annual yearbook');
