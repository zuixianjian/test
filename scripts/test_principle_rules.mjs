import assert from 'node:assert/strict';
import {normalizeGrowthState,growthWeekSources} from '../src/core/growth.mjs';
import {savePersonalPrinciple,createPrinciplePractice,promotePrincipleToFormal,principleStage} from '../src/core/principles.mjs';
import {historyEntries} from '../src/core/batch.mjs';

const date='2026-12-02',state={growth:normalizeGrowthState(),projects:[],nodesByProject:{},records:[]},source={key:'observation:source',kind:'observation',id:'source',date,title:'真实经历',status:'recorded'},input={title:'了解之后再判断',statement:'我愿意先看看依据',step:'gewu',sourceKeys:[source.key]};
const first=savePersonalPrinciple(state,input,[source],null,date+'T12:00:00');
assert.equal(first.sourceRefs[0].id,'source');assert.equal(state.records.length,0);assert.equal(state.projects.length,0);
const before=JSON.stringify(state),fingerprint=JSON.stringify(first);
assert.throws(()=>savePersonalPrinciple(state,{...input,id:first.id,sourceKeys:[source.key,'record:missing']},[source],fingerprint),/来源/);assert.equal(JSON.stringify(state),before);
assert.throws(()=>savePersonalPrinciple(state,{...input,id:first.id,statement:'覆盖'},[source],'stale'),/变化/);assert.equal(JSON.stringify(state),before);
assert.throws(()=>savePersonalPrinciple(state,{...input,step:'moral-score'},[source]),/填写/);assert.equal(JSON.stringify(state),before);
assert.throws(()=>savePersonalPrinciple(state,{...input,step:'toString'},[source]),/填写/);assert.equal(JSON.stringify(state),before);
const next=savePersonalPrinciple(state,{...input,id:first.id,statement:'我也会表达自己的边界'},[],fingerprint,date+'T13:00:00');
assert.equal(next.sourceRefs[0].title,source.title);assert.equal(next.versions[0].statement,first.statement);assert.notEqual(next.revisionId,first.revisionId);
assert.throws(()=>createPrinciplePractice(state,next.id,first.revisionId,{id:'old',title:'旧想法',date},date),/变化/);
const action=createPrinciplePractice(state,next.id,next.revisionId,{id:'same-request',title:'先听完再表达',date},date);
assert.equal(action.node.cardPayload.principleOrigin.revisionId,next.revisionId);assert.equal(action.node.isCheckinNode,true);
assert.equal(createPrinciplePractice(state,next.id,next.revisionId,{id:'same-request',title:'先听完再表达',date},date).created,false);assert.equal(state.projects.length,1);
assert.throws(()=>createPrinciplePractice(state,next.id,next.revisionId,{id:'bad-date',title:'新的行动',date:'2026-12-01'},date),/日期/);assert.equal(state.projects.length,1);
next.archived=true;assert.throws(()=>createPrinciplePractice(state,next.id,next.revisionId,{id:'archived',title:'不能静默派发',date},date),/收起/);
assert.ok(growthWeekSources(state,{historyEntries:[]},date).some(e=>e.kind==='principle'&&e.id===next.id));assert.ok(historyEntries(state,{historyEntries:[]},{}).some(e=>e.kind==='principle'&&e.id===next.id));
const modSrc={key:'record:rec-1',kind:'record',id:'rec-1',date,title:'数学错题重推',topic:'study',status:'passed'};
const fromModule=savePersonalPrinciple(state,{title:'难题先自己想透',statement:'做题卡住先画图重推，不急着翻答案',step:'gewu',sourceKeys:[modSrc.key]},[modSrc],null,date+'T15:00:00');
assert.equal(fromModule.formationOrigin,'module_summary');assert.equal(fromModule.sourcePavilion,'study');assert.equal(fromModule.sourceRefs[0].pavilionId,'study');
assert.equal(principleStage(fromModule),'probation');

// Probation gate: cannot promote to formal without real validated practice record
assert.throws(()=>promotePrincipleToFormal(state,fromModule.id),/实践打卡/);
const pAction=createPrinciplePractice(state,fromModule.id,fromModule.revisionId,{id:'verify-req-1',title:'画图重推三道难题',date},date);
assert.throws(()=>promotePrincipleToFormal(state,fromModule.id),/实践打卡/);
state.records.push({id:'rec-verify-1',projectId:pAction.project.id,nodeId:pAction.node.id,date,validated:true,outcome:'passed'});
const promoted=promotePrincipleToFormal(state,fromModule.id,'已完成画图重推实践',date+'T16:00:00');
assert.equal(promoted.promoted,true);assert.equal(principleStage(fromModule),'formal');assert.ok(fromModule.verifiedRecordIds.includes('rec-verify-1'));

// Source 2: Parent email agreement + 家风传递 category
const fromParent=savePersonalPrinciple(state,{title:'诚实守信、答应就做到',statement:'答应家人和同学的事要做到，做不到提前沟通',step:'jiafeng',formationOrigin:'parent_email',sourceMailMessageId:'<parent-jiafeng-1@mail>',sourceMailFrom:'dad@example.com'},[],null,date+'T17:00:00');
assert.equal(fromParent.step,'jiafeng');assert.equal(fromParent.formationOrigin,'parent_email');assert.equal(principleStage(fromParent),'probation');
console.log('PASS: personal source identities, atomic validation, immutable understanding versions, stale guards, explicit action idempotency, probation verification gate, family heritage category and shared history/week sources');
