import assert from 'node:assert/strict';
import {domainNode,domainShift,domainValidDate,domainDefaultNodeDate,domainExecutionQueue,domainTaskExpired,occurrenceDates,scheduleDomain,taskInstanceId,projectProgress,evaluateMetric,validateDomainExecution,projectNodeDeletionProtection} from '../src/core/domain.mjs';

const project={id:'project',pavilion:'study',startDate:'2026-11-13',endDate:'2026-11-19'};
const node=config=>domainNode({id:'node',title:'实际规划',...config},project);
assert.equal(domainShift('2026-12-31',1),'2027-01-01');
assert.equal(domainValidDate('2026-02-30'),false);
assert.equal(domainDefaultNodeDate(project,'2026-11-14'),'2026-11-14');
assert.equal(domainDefaultNodeDate(project,'2026-11-12'),'2026-11-13');
assert.equal(domainDefaultNodeDate(project,'2026-11-20'),'2026-11-19');
const queueTasks=[['done-old','2026-11-13','completed'],['future','2026-11-15','scheduled'],['blocked-future','2026-11-15','blocked'],['blocked-old','2026-11-13','blocked'],['overdue','2026-11-13','overdue'],['done','2026-11-14','completed'],['ready','2026-11-14','ready']].map(([id,date,status])=>({id,date,status}));
assert.deepEqual(domainExecutionQueue(queueTasks,'2026-11-14').map(t=>t.id),['ready','done']);
assert.equal(domainExecutionQueue([...queueTasks,{id:'bounty',date:'2026-11-20',status:'ready',bountyId:'bounty'}],'2026-11-14').some(t=>t.id==='bounty'),false);
assert.equal(domainExecutionQueue([...queueTasks,{id:'bounty-today',date:'2026-11-14',status:'ready',bountyId:'bounty-today'}],'2026-11-14').some(t=>t.id==='bounty-today'),true);
assert.equal(queueTasks[0].id,'done-old'); // Selection does not reorder the scheduler output.
assert.deepEqual(occurrenceDates(node({frequency:'daily'}),project),['2026-11-13','2026-11-14','2026-11-15','2026-11-16','2026-11-17','2026-11-18','2026-11-19']);
assert.deepEqual(occurrenceDates(node({frequency:'weekdays'}),project),['2026-11-13','2026-11-16','2026-11-17','2026-11-18','2026-11-19']);
assert.deepEqual(occurrenceDates(node({frequency:'weekly'}),{...project,endDate:'2026-11-27'}),['2026-11-13','2026-11-20','2026-11-27']);

const daily=node({frequency:'daily',weight:3}),once=node({id:'once',weight:1}),text=node({archetype:'text',isCheckinNode:true});
assert.equal(text.isCheckinNode,false);
const record=(nodeId,date,actual=date)=>({id:nodeId+'-'+date,nodeId,projectId:project.id,taskInstanceId:taskInstanceId(nodeId,date),scheduledDate:date,date:actual,validated:true});
const deletionNode=(id,day,config={})=>node({id,plannedDate:'2026-11-'+day,...config});
const deletionNodes=[
  deletionNode('repeat',13,{frequency:'daily',dependencies:['prerequisite']}),
  deletionNode('before',15,{nodeType:'text'}),deletionNode('same-day',16),
  deletionNode('prerequisite',16),deletionNode('ancestor',17),deletionNode('ordinary-link',16),
  deletionNode('after',17),deletionNode('historic',18),deletionNode('goal',16)
];
const deletionEdges=[
  {sourceId:'ancestor',targetId:'prerequisite',type:'包含'},
  {sourceId:'prerequisite',targetId:'ancestor',type:'前置'},
  {sourceId:'ordinary-link',targetId:'repeat',type:'关联'}
];
const lastAttempt={...record('repeat','2026-11-16','2026-11-18'),validated:false,outcome:'attempted',
  protectedPredecessorIds:['historic'],sourceSnapshot:{cardPayload:{targetGoalId:'goal'}}};
const deletionState={nodesByProject:{[project.id]:deletionNodes,other:[deletionNode('before',13)]},records:[
  record('repeat','2026-11-13'),lastAttempt,{...record('after','2026-11-19'),projectId:'other'}
]};
const protection=projectNodeDeletionProtection(deletionState,project.id,deletionEdges);
assert.deepEqual(Object.fromEntries(protection),{
  repeat:'recorded',prerequisite:'preceding',goal:'preceding',ancestor:'preceding',before:'preceding',historic:'preceding'
});
assert.equal(projectNodeDeletionProtection(deletionState,'other').size,0);
const early={...record('repeat','2026-11-17','2026-11-13'),earlySourceNodeId:'after'};
assert.deepEqual([...projectNodeDeletionProtection(deletionState,project.id,[],early).keys()],
  ['repeat','prerequisite','after','before','same-day','ordinary-link','goal']);
assert.equal(projectNodeDeletionProtection({nodesByProject:{[project.id]:[
  deletionNode('before',15),deletionNode('legacy',16,{executionRecords:['legacy-ref']})
]}},project.id).get('before'),'preceding');
const records=[...occurrenceDates(daily,project).slice(0,4).map(date=>record(daily.id,date)),record(once.id,project.startDate)];
assert.equal(projectProgress(project,[daily,once,text],records).progress,68);
assert.equal(projectProgress(project,[daily,once],records).complete,false);
assert.equal(projectProgress(project,[],[]).complete,false);
assert.equal(projectProgress(project,[once],[{...record(once.id,project.startDate),validated:false}]).progress,0);

const review=node({id:'review',archetype:'review',dependencies:[once.id]});
let state={projects:[project],nodesByProject:{[project.id]:[once,review,text]},records:[],bounties:[]};
assert.equal(scheduleDomain(state,'2026-11-14').find(t=>t.nodeId===review.id).status,'overdue');
state.records=[record(once.id,'2026-11-13','2026-11-14')];
assert.equal(scheduleDomain(state,'2026-11-14').find(t=>t.nodeId===once.id).status,'completed');
assert.equal(scheduleDomain(state,'2026-11-14').find(t=>t.nodeId===review.id).status,'overdue');
assert.equal(projectProgress(project,[once],state.records).progress,100);
assert.ok(!scheduleDomain(state).some(t=>t.nodeId===text.id));
assert.equal(scheduleDomain({...state,projects:[{...project,isArchived:true}]}).length,0);
const dailyReview=node({id:'daily-review',archetype:'review',frequency:'daily',dependencies:[daily.id]});
const recurring=scheduleDomain({...state,nodesByProject:{[project.id]:[daily,dailyReview]},records:[record(daily.id,'2026-11-13','2026-11-14')]},'2026-11-14');
assert.equal(recurring.find(t=>t.nodeId===daily.id&&t.date==='2026-11-14').status,'ready');
assert.equal(projectProgress(project,[daily],[record(daily.id,'2026-11-13','2026-11-14')]).completedInstances,1);
assert.equal(scheduleDomain({...state,nodesByProject:{[project.id]:[daily]},records:[{nodeId:daily.id,projectId:project.id,date:'2026-11-14',scheduledDate:'2026-11-13',validated:true}]},'2026-11-14').find(t=>t.date==='2026-11-14').status,'ready');
assert.equal(recurring.find(t=>t.nodeId===dailyReview.id&&t.date==='2026-11-13').status,'overdue');
assert.equal(recurring.find(t=>t.nodeId===dailyReview.id&&t.date==='2026-11-14').status,'blocked');

// Non-scheduled-day one-shot goal depending on weekdays drill & review unlocking after honest unmet goal attempt
const wkDrill=node({id:'wk-drill',frequency:'weekdays',plannedDate:'2026-11-13'}); // 2026-11-13 is Friday, 2026-11-14 is Saturday
const satGoal=node({id:'sat-goal',archetype:'goal',isCheckinNode:true,frequency:'once',plannedDate:'2026-11-14',dependencies:[wkDrill.id]});
const sunReview=node({id:'sun-review',archetype:'review',isCheckinNode:true,frequency:'once',plannedDate:'2026-11-15',dependencies:[satGoal.id]});
const lcState={projects:[project],nodesByProject:{[project.id]:[wkDrill,satGoal,sunReview]},records:[],bounties:[]};
assert.equal(scheduleDomain(lcState,'2026-11-14').find(t=>t.nodeId===satGoal.id).status,'blocked');
lcState.records.push(record(wkDrill.id,'2026-11-13','2026-11-13'));
assert.equal(scheduleDomain(lcState,'2026-11-14').find(t=>t.nodeId===satGoal.id).status,'ready');
assert.equal(scheduleDomain(lcState,'2026-11-15').find(t=>t.nodeId===sunReview.id).status,'blocked');
lcState.records.push({id:'goal-att-1',nodeId:satGoal.id,projectId:project.id,taskInstanceId:taskInstanceId(satGoal.id,'2026-11-14'),scheduledDate:'2026-11-14',date:'2026-11-14',validated:false,outcome:'attempted'});
assert.equal(scheduleDomain(lcState,'2026-11-15').find(t=>t.nodeId===sunReview.id).status,'ready');

for(const [target,actual,passed] of [['≥98%',99,true],['≥98%',95,false],['<=5',6,false],['>2',2,false],['<2',1,true],['3',3,true],['=3',4,false],['≥98%','',false]])assert.equal(evaluateMetric(target,actual).passed,passed);
assert.equal(evaluateMetric('熟练演奏','已当面核验',false).passed,false);
assert.equal(evaluateMetric('熟练演奏','已当面核验',true).passed,true);
assert.equal(evaluateMetric('熟练演奏','',true).passed,false);
const drill=node({duration:20,evidenceType:'photo'});
assert.equal(validateDomainExecution(drill,{focusSeconds:1199,media:[{path:'actual.jpg',type:'image'}]}).valid,false);
assert.equal(validateDomainExecution(drill,{focusSeconds:1200,reflection:'足够的文字也不能替代指定原件的验收规则'}).valid,false);
assert.equal(validateDomainExecution(drill,{focusSeconds:Infinity,media:[{path:'actual.jpg',type:'image'}]}).valid,false);
assert.equal(validateDomainExecution(drill,{focusSeconds:1200,media:[{path:'actual.jpg',type:'image'}]}).valid,true);
assert.equal(validateDomainExecution(node({archetype:'goal',evidenceType:'text'}),{reflection:'即使有足够文字，也必须先维护目标的可核验指标。'}).valid,false);
const habit=node({archetype:'habit',evidenceType:'none',checklistItems:[{id:'required',title:'必需',required:true}]});
assert.equal(validateDomainExecution(habit,{checklistResults:{required:false}}).valid,false);
assert.equal(validateDomainExecution(habit,{checklistResults:{required:true}}).valid,true);
const custom=node({archetype:'custom',evidenceType:'none',fields:[{key:'actual',label:'实际量',type:'number',required:true},{key:'confirmed',type:'boolean',required:true}]});
assert.equal(validateDomainExecution(custom,{customFieldValues:{actual:'abc',confirmed:false}}).valid,false);
assert.equal(validateDomainExecution(custom,{customFieldValues:{actual:0,confirmed:false}}).valid,true);
assert.equal(validateDomainExecution(node({archetype:'review',evidenceType:'none'}),{reflection:'分析了真实错因，并给出具体改善方向和下一步做法',improvementList:[]}).valid,false);

const accepted={id:'bounty',title:'挑战',status:'accepted',acceptedDate:'2026-11-13',endDate:'2026-11-19'};
const pending=scheduleDomain({...state,bounties:[accepted]},'2026-11-14').find(t=>t.bountyId);
const redeemed=scheduleDomain({...state,records:[{id:'bounty-record',bountyId:accepted.id,validated:true,date:'2026-11-15'}],bounties:[{...accepted,status:'redeemed',verifiedDate:'2026-11-15'}]},'2026-11-15').find(t=>t.bountyId);
assert.equal(pending.id,redeemed.id);
assert.equal(pending.date,'2026-11-19');
assert.equal(redeemed.date,'2026-11-15');
assert.equal(scheduleDomain({...state,bounties:[{...accepted,status:'redeemed'}]}).some(t=>t.bountyId),false);
const evalNode=node({id:'eval-1',archetype:'evaluate',evidenceType:'none',metrics:[{id:'m1',name:'跳绳',targetValue:'>=100次'}]});
assert.equal(validateDomainExecution(evalNode,{metricValues:{m1:''}}).valid,false);
const unmetEval=validateDomainExecution(evalNode,{metricValues:{m1:'95'}});
assert.equal(unmetEval.valid,true);
assert.equal(unmetEval.goalAchieved,false);
assert.equal(unmetEval.metrics[0].passed,false);
const metEval=validateDomainExecution(evalNode,{metricValues:{m1:'105'}});
assert.equal(metEval.valid,true);
assert.equal(metEval.goalAchieved,true);
assert.equal(metEval.metrics[0].passed,true);
const textEvalNode=node({id:'eval-2',archetype:'evaluate',evidenceType:'none',metrics:[{id:'m2',name:'独立背诵',targetValue:'流利完整背诵'}]});
const unmetTextEval=validateDomainExecution(textEvalNode,{metricValues:{m2:'第三段卡壳'},metricConfirmations:{m2:false}});
assert.equal(unmetTextEval.valid,true);
assert.equal(unmetTextEval.goalAchieved,false);
const metTextEval=validateDomainExecution(textEvalNode,{metricValues:{m2:'完整背出'},metricConfirmations:{m2:true}});
assert.equal(metTextEval.valid,true);
assert.equal(metTextEval.goalAchieved,true);
// Evaluate node unlocks after partial recurring practice without requiring Day N check-in; unmet evaluate does not fake 100% progress
const partialEval=node({id:'eval-partial',archetype:'evaluate',isCheckinNode:true,frequency:'once',plannedDate:project.endDate,dependencies:[daily.id]});
const partialState={projects:[project],nodesByProject:{[project.id]:[daily,partialEval]},records:[record(daily.id,project.startDate)],bounties:[]};
assert.equal(scheduleDomain(partialState,project.endDate).find(t=>t.nodeId===partialEval.id).status,'ready');
const unmetEvalRec={id:'eval-unmet-1',nodeId:partialEval.id,projectId:project.id,taskInstanceId:taskInstanceId(partialEval.id,project.endDate),scheduledDate:project.endDate,date:project.endDate,validated:true,outcome:'unmet',goalAchieved:false};
assert.equal(projectProgress(project,[partialEval],[unmetEvalRec]).progress,0);
assert.equal(projectProgress(project,[partialEval],[unmetEvalRec]).complete,false);
// Accepted bounty linked to an active project does not emit a duplicate standalone bounty task
const linkedBounty={id:'bounty-linked',title:'关联项目挑战',status:'accepted',acceptedDate:'2026-11-13',endDate:'2026-11-19',linkedProjectId:project.id};
assert.equal(scheduleDomain({...state,bounties:[linkedBounty]},'2026-11-14').some(t=>t.bountyId===linkedBounty.id),false);
// Recurring node uses its own card-level endDate even if project.endDate is blank or earlier
const freeProj={id:'free-proj',pavilion:'study',startDate:'',endDate:''};
const cardDaily=domainNode({id:'card-daily',nodeType:'habit',plannedDate:'2026-11-13',endDate:'2026-11-16',frequency:'daily'},freeProj);
assert.deepEqual(occurrenceDates(cardDaily,freeProj),['2026-11-13','2026-11-14','2026-11-15','2026-11-16']);
const cardOnceFar=domainNode({id:'card-once-far',nodeType:'drill',plannedDate:'2026-12-25',frequency:'once'},project);
assert.deepEqual(occurrenceDates(cardOnceFar,project),['2026-12-25']);
for(const nodeType of ['drill','habit','review','custom','goal','evaluate']){
  assert.equal(domainTaskExpired({nodeId:'node',nodeType,date:'2026-12-14'},'2026-12-15'),true);
  assert.equal(domainTaskExpired({nodeId:'node',nodeType,date:'2026-12-15'},'2026-12-15'),false);
  assert.equal(domainTaskExpired({nodeId:'node',nodeType,date:'2026-12-16'},'2026-12-15'),false);
}
assert.equal(domainTaskExpired({bountyId:'bounty',date:'2026-12-14'},'2026-12-15'),false);
assert.equal(domainTaskExpired({nodeId:'node',date:'2026-12-31'},'2027-01-01'),true);
console.log('PASS: recurrence, weighted nodes, preserved historical facts, expired occurrence policy, per-day dependencies, evidence validation, evaluate node (met & unmet), actual metrics and independent bounty dates');
