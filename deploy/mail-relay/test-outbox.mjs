import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRelayOutbox } from './outbox.mjs';

const directory = await mkdtemp(join(tmpdir(), 'island-relay-test-'));
try {
  const sendOnce = createRelayOutbox(directory);
  const mail = {to:'parent@example.test',subject:'成长家书',text:'今天的收获'};
  let sent = 0;
  const deliver = async () => ({ok:true,remoteMessageId:`<receipt-${++sent}@example.test>`,sentAt:'2026-12-05T12:00:00.000Z'});
  const receipts = await Promise.all([sendOnce('same',mail,deliver),sendOnce('same',mail,deliver)]);
  assert.deepEqual(receipts[0],receipts[1]);
  assert.equal(sent,1);
  const reopened = createRelayOutbox(directory);
  assert.deepEqual(await reopened('same',mail,deliver),receipts[0]);
  assert.equal(sent,1);
  await assert.rejects(reopened('same',{...mail,text:'正文不同'},deliver),{status:409});
  await assert.rejects(sendOnce('again',mail,async()=>{throw Object.assign(new Error('SMTP rejected'),{responseCode:451});}));
  assert.equal((await reopened('again',mail,deliver)).ok,true);
  await assert.rejects(sendOnce('uncertain',mail,async()=>{throw Object.assign(new Error('timeout'),{code:'ETIMEDOUT'});}));
  await assert.rejects(reopened('uncertain',mail,deliver),{status:409});
  assert.equal(sent,2);
  await assert.rejects(reopened('../outside',mail,deliver),{status:400});
  console.log('PASS: relay duplicate requests, restart receipts, SMTP rejection retry and uncertain delivery');
} finally {
  await rm(directory,{recursive:true,force:true});
}
