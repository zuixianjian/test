import {domainDate,domainValidDate,domainShift,domainNodeEndDate,occurrenceDates,projectProgress,taskInstanceId} from './domain.mjs';

export const projectStateLabels={planned:'待规划',pending:'待执行',exec:'进行中',adjustment:'待调整',paused:'已暂停',ended:'已结束探索',done:'已完成',archived:'已归档'};
export function projectRecordPlanDate(record){const date=String(record.taskInstanceId||'').split('@').pop();return domainValidDate(date)?date:record.scheduledDate||record.date;}
export function projectStateKey(value){return Object.keys(projectStateLabels).find(key=>key===value||projectStateLabels[key]===value)||'all';}
export function projectBelongsToModule(project,moduleId,metadata={}){
  if(project.pavilion)return project.pavilion===moduleId;
  const matches=Object.keys(metadata).filter(id=>metadata[id].hasGantt&&!metadata[id].isDeleted&&metadata[id].cat===project.category);
  return matches.length===1&&matches[0]===moduleId;
}
export function projectMindmapPlanSpan(project,nodes=[]){
  const active=(nodes||[]).filter(n=>n&&n.status!=='archived'&&n.nodeType!=='text');
  const dates=[];
  for(const node of active){
    if(node.isCheckinNode){
      const occ=occurrenceDates(node,project);
      if(occ.length){dates.push(occ[0],occ[occ.length-1]);continue;}
    }
    if(domainValidDate(node.plannedDate)){
      dates.push(node.plannedDate);
      const end=domainNodeEndDate(node,project);
      if(domainValidDate(end)&&end>=node.plannedDate)dates.push(end);
    }
  }
  const validDates=dates.filter(domainValidDate).sort();
  if(validDates.length){
    const startDate=validDates[0],endDate=validDates[validDates.length-1];
    const days=Math.max(1,Math.round((Date.parse(endDate+'T12:00:00Z')-Date.parse(startDate+'T12:00:00Z'))/86400000)+1);
    return {startDate,endDate,days,fromMindmap:true};
  }
  const startDate=domainValidDate(project?.startDate)?project.startDate:'';
  const endDate=domainValidDate(project?.endDate)?project.endDate:'';
  const days=startDate&&endDate&&endDate>=startDate?Math.round((Date.parse(endDate+'T12:00:00Z')-Date.parse(startDate+'T12:00:00Z'))/86400000)+1:0;
  return {startDate,endDate,days,fromMindmap:false};
}
export function syncProjectDerivedDates(project,nodes=[]){
  if(!project)return project;
  const list=nodes||[];
  for(const n of list){
    if(n&&n.status!=='archived'&&n.nodeType!=='text'&&n.frequency&&n.frequency!=='once'&&!domainValidDate(n.endDate)&&domainValidDate(n.plannedDate)){
      n.endDate=domainValidDate(project.endDate)&&project.endDate>=n.plannedDate?project.endDate:domainShift(n.plannedDate,6);
    }
  }
  const span=projectMindmapPlanSpan({...project,endDate:''},list);
  if(span.fromMindmap){
    project.startDate=span.startDate;
    project.endDate=span.endDate;
  }else{
    project.startDate='';
    project.endDate='';
  }
  return project;
}
export function projectState(project,nodes=[],records=[],today=domainDate()){
  const result=projectProgress(project,nodes,records),span=projectMindmapPlanSpan(project,nodes),required=nodes.filter(n=>n.isCheckinNode&&n.status!=='archived');
  const facts=records.filter(r=>r.projectId===project.id&&(r.validated===true||r.outcome==='attempted'));
  const effStart=span.startDate||project.startDate,effEnd=span.endDate||project.endDate;
  let key,reason;
  if(project.isArchived||project.status==='archived'){key='archived';reason='规划已收起，原始记录仍可回看。';}
  else if(['ended','cancelled'].includes(project.status)){key='ended';reason='已停止派发后续任务；可以继续探索。';}
  else if(project.status==='paused'){key='paused';reason='暂时停止派发，已有经历保持。';}
  else if(result.complete){key='done';reason='全部执行节点的计划实例均已通过验收，可归档。';}
  else if(!required.length){key='planned';reason='还没有执行节点；进入脑图添加卡片后自动确定项目周期。';}
  else if(required.some(node=>!occurrenceDates(node,project).length)){key='planned';reason='有执行节点未能排入有效日期，请完善卡片的开始/结束日期与频次。';}
  else if(domainValidDate(effEnd)&&today>effEnd){
    const hasLockedUnmetEval=required.some(n=>n.nodeType==='evaluate'&&records.some(r=>r.projectId===project.id&&r.nodeId===n.id&&r.validated===true&&(r.goalAchieved===false||r.outcome==='unmet')));
    key='adjustment';
    reason=hasLockedUnmetEval?'目标评估结论为未达成且已锁定；请完成项目复盘派生新一轮计划，或结束这次探索。':'卡片计划周期已结束且尚未完成，请进入脑图调整卡片日期，或结束这次探索。';
  }
  else if((domainValidDate(effStart)&&today<effStart)||!facts.length){key='pending';reason=domainValidDate(effStart)&&today<effStart?'已安排脑图计划，等待开始。':'已有执行计划，还没有保存真实执行或尝试。';}
  else {key='exec';reason='已有真实执行或尝试，还有计划实例尚未完成。';}
  return {...result,planStartDate:span.startDate,planEndDate:span.endDate,planDays:span.days,planFromMindmap:span.fromMindmap,key,status:projectStateLabels[key],reason,hasStarted:!!facts.length};
}
export function projectLifecycleError(project,next,summary){
  if(!project||!['active','paused','ended'].includes(next))return '项目或操作无效。';
  if(project.moduleRemoved)return '所属模块已删除，请先恢复模块。';
  if(project.isArchived||project.status==='archived')return '请先解除归档，再调整探索状态。';
  if(summary.complete&&next!=='active')return '项目已完成，可归档，无需暂停或结束。';
  const current=project.status==='cancelled'?'ended':project.status||'active';
  if(current===next)return '项目已经处于这个状态。';
  if(current==='ended'&&next==='paused')return '请先继续探索，再决定是否暂停。';
  return '';
}
/** Cover the whole period; long ranges change scale instead of truncating dates. */
export function projectTimelineRange(projects,records=[],today=domainDate(),nodesByProject=null){
  let start=today,end=today;
  const ids=new Set(projects.map(p=>p.id));
  const projectDates=projects.flatMap(p=>{
    if(nodesByProject){
      const span=projectMindmapPlanSpan(p,nodesByProject[p.id]||[]);
      if(span.startDate&&span.endDate)return [span.startDate,span.endDate];
    }
    return [p.startDate,p.endDate];
  });
  for(const date of [...projectDates,...records.filter(r=>ids.has(r.projectId)).flatMap(r=>[r.date,projectRecordPlanDate(r)])])if(domainValidDate(date)){if(date<start)start=date;if(date>end)end=date;}
  const days=Math.round((Date.parse(end+'T12:00:00Z')-Date.parse(start+'T12:00:00Z'))/86400000)+1;
  const unit=days<=180?'day':days<=732?'week':days<=3660?'month':'year',buckets=[];
  let cursor=start;
  while(cursor<=end){
    const [year,month]=cursor.split('-').map(Number);
    let next=unit==='day'?domainShift(cursor,1):unit==='week'?domainShift(cursor,7):unit==='month'?domainDate(new Date(year,month,1,12)):String(year+1).padStart(4,'0')+'-01-01';
    const last=domainShift(next,-1),bucketEnd=last<end?last:end;
    buckets.push({start:cursor,end:bucketEnd,label:unit==='year'?cursor.slice(0,4):unit==='month'?cursor.slice(0,7):cursor.slice(5).replace('-','/'),today:cursor<=today&&bucketEnd>=today});if(bucketEnd===end)break;cursor=next;
  }
  return {start,end,unit,unitLabel:{day:'天',week:'周',month:'月',year:'年'}[unit],buckets};
}
export function projectTimelineCells(project,nodes,records,range){
  const facts=records.filter(r=>r.projectId===project.id),valid=new Set(facts.filter(r=>r.validated===true&&r.goalAchieved!==false&&r.outcome!=='unmet').map(r=>r.nodeId+'|'+(r.taskInstanceId||taskInstanceId(r.nodeId,r.scheduledDate||r.date))));
  const span=projectMindmapPlanSpan(project,nodes),spanStart=span.startDate||project.startDate,spanEnd=span.endDate||project.endDate;
  const cells=range.buckets.map(bucket=>({...bucket,planned:0,completed:0,recordIds:[],actual:0,inside:Boolean(spanStart&&spanEnd&&bucket.end>=spanStart&&bucket.start<=spanEnd)}));
  const index=date=>{let left=0,right=cells.length-1;while(left<=right){const middle=(left+right)>>1,c=cells[middle];if(date<c.start)right=middle-1;else if(date>c.end)left=middle+1;else return middle;}return -1;};
  for(const node of nodes.filter(n=>n.isCheckinNode&&n.status!=='archived'))for(const date of occurrenceDates(node,project)){const i=index(date);if(i>=0){cells[i].planned++;if(valid.has(node.id+'|'+taskInstanceId(node.id,date)))cells[i].completed++;}}
  for(const record of facts){
    const actual=index(record.date),scheduled=index(projectRecordPlanDate(record));
    for(const i of new Set([actual,scheduled]))if(i>=0)cells[i].recordIds.push(record.id);
    if(actual>=0)cells[actual].actual++;
  }
  return cells;
}
