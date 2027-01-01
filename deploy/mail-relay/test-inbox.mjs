import assert from 'node:assert/strict';
import { describeInboxAttachment, inboxCandidateUids, inboxWindow, nextInboxCursor, MAX_INBOUND_ATTACHMENT_BYTES } from './inbox.mjs';

const now = Date.parse('2026-11-30T13:00:00Z');
const first = inboxWindow({}, 56n, 126, 14, now);
assert.equal(first.since, Date.parse('2026-11-16T13:00:00Z'));
const all = Array.from({length:125}, (_, i)=>i+1);
const seen = [];
let page=first;
for (;;) {
  const candidates = inboxCandidateUids([...all,126,127].reverse(),page,50);
  const batch = candidates.slice(0,50);
  seen.push(...batch);
  if (candidates.length<=50) break;
  page=inboxWindow({cursor:nextInboxCursor(page,batch.at(-1))},56n,128,14,now+500);
}
assert.deepEqual(seen,all);
assert.equal(page.fetchedAt,first.fetchedAt);
assert.throws(()=>inboxWindow({cursor:nextInboxCursor(first,50)},57n,128,14,now),{status:409});
assert.throws(()=>inboxWindow({cursor:'invalid'},56n,128,14,now),{status:409});
assert.equal(inboxWindow({since:'2026-10-02T13:00:00Z'},56n,126,14,now).since,Date.parse('2026-10-01T13:00:00Z'));
assert.deepEqual(describeInboxAttachment({filename:'实验.png',contentType:'image/png',content:Buffer.of(42)},0),
  {index:0,name:'实验.png',mime:'image/png',size:1,available:true,reason:''});
assert.equal(describeInboxAttachment({contentType:'image/svg+xml',content:Buffer.of(42)},1).available,false);
assert.equal(describeInboxAttachment({contentType:'image/png',content:{length:MAX_INBOUND_ATTACHMENT_BYTES+1}},2).available,false);
console.log('PASS: IMAP cursor snapshots cover all pages, catch mailbox resets and expose supported attachment metadata');
