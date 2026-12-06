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

// Probation gate: requires complete 4-node long-term verification mindmap (goal -> practice >= requiredCount -> achieved evaluate -> review)
assert.throws(()=>promotePrincipleToFormal(state,fromModule.id),/长期实践验证/);
const pAction=createPrinciplePractice(state,fromModule.id,fromModule.revisionId,{id:'verify-req-1',title:'画图重推三道难题',date,days:7,frequency:'daily',requiredCount:3},date);
assert.equal(pAction.nodes.length,4);
assert.deepEqual(pAction.nodes.map(n=>n.nodeType),['goal','habit','evaluate','review']);
assert.equal(pAction.edges.length,3);
assert.equal(pAction.goalNode.isCheckinNode,false);
assert.equal(pAction.evalNode.cardPayload.targetGoalId,pAction.goalNode.id);
assert.deepEqual(pAction.evalNode.dependencies,[pAction.practiceNode.id]);
assert.deepEqual(pAction.reviewNode.dependencies,[pAction.evalNode.id]);
// 1 check-in alone is NOT enough!
state.records.push({id:'rec-verify-1',projectId:pAction.project.id,nodeId:pAction.node.id,date,validated:true,outcome:'passed'});
assert.throws(()=>promotePrincipleToFormal(state,fromModule.id),/尚未完成长期规范实践验证/);
// Complete required 3 check-ins, but unmet evaluation is STILL blocked!
state.records.push(
  {id:'rec-verify-2',projectId:pAction.project.id,nodeId:pAction.node.id,date:'2026-12-03',validated:true,outcome:'passed'},
  {id:'rec-verify-3',projectId:pAction.project.id,nodeId:pAction.node.id,date:'2026-12-04',validated:true,outcome:'passed'},
  {id:'rec-eval-unmet',projectId:pAction.project.id,nodeId:pAction.evalNode.id,date:'2026-12-08',validated:true,outcome:'unmet',goalAchieved:false}
);
assert.throws(()=>promotePrincipleToFormal(state,fromModule.id),/未达标/);
// Achieved evaluation without review is STILL blocked!
state.records.push({id:'rec-eval-met',projectId:pAction.project.id,nodeId:pAction.evalNode.id,date:'2026-12-08',validated:true,outcome:'passed',goalAchieved:true});
assert.throws(()=>promotePrincipleToFormal(state,fromModule.id),/复盘/);
// Completing review unlocks promotion to formal!
state.records.push({id:'rec-review-1',projectId:pAction.project.id,nodeId:pAction.reviewNode.id,date:'2026-12-08',validated:true,outcome:'passed'});
const promoted=promotePrincipleToFormal(state,fromModule.id,'已完成长期规范验证闭环',date+'T16:00:00');
assert.equal(promoted.promoted,true);assert.equal(principleStage(fromModule),'formal');assert.ok(fromModule.verifiedRecordIds.includes('rec-verify-1'));assert.ok(fromModule.verifiedRecordIds.includes('rec-eval-met'));assert.ok(fromModule.verifiedRecordIds.includes('rec-review-1'));

// Source 2: Parent email agreement + 家风传承 category
const fromParent=savePersonalPrinciple(state,{title:'诚实守信、答应就做到',statement:'答应家人和同学的事要做到，做不到提前沟通',step:'jiafeng',formationOrigin:'parent_email',sourceMailMessageId:'<parent-jiafeng-1@mail>',sourceMailFrom:'dad@example.com'},[],null,date+'T17:00:00');
assert.equal(fromParent.step,'jiafeng');assert.equal(fromParent.formationOrigin,'parent_email');assert.equal(principleStage(fromParent),'probation');
// Reject impossible requiredCount > actual occurrences (e.g. 7-day weekly plan has only 1 occurrence)
assert.throws(()=>createPrinciplePractice(state,fromParent.id,fromParent.revisionId,{id:'impossible-weekly',title:'每周一次核对',date,days:7,frequency:'weekly',requiredCount:3},date),/1～1/);
console.log('PASS: personal source identities, atomic validation, immutable understanding versions, stale guards, explicit action idempotency, 4-node long-term probation verification gate, family heritage category and shared history/week sources');
