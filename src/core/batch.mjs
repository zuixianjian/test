import {domainId,domainDate,domainShift,domainValidDate,domainDefaultNodeDate,domainNodeEndDate,domainScheduleAt,occurrenceDates,domainRecordPlanDate,domainRecordMatchesOccurrence} from './domain.mjs';
import {portfolioEntries,portfolioExportEntry} from './portfolio.mjs';
import {personalPrincipleBody} from './principles.mjs';

export function normalizeManagement(value={}){
  value=value||{};return {...value,schemaVersion:1,templates:Array.isArray(value.templates)?value.templates:[],projectUndo:Array.isArray(value.projectUndo)?value.projectUndo:[]};
}
export function reusableNodePlan(nodeType,draft){
  if(!['goal','drill','habit','evaluate','review','custom','text'].includes(nodeType))throw Error('卡片类型无效');
  const p=draft.cardPayload||draft,minutes=Number(p.plannedMinutes??20),frequency=draft.frequency==='workday'?'weekdays':draft.frequency||'once';
  if(!['once','daily','weekly','weekdays'].includes(frequency))throw Error('频次无效');
  if(nodeType==='drill'&&(!Number.isFinite(minutes)||minutes<0||minutes>120))throw Error('时长须为0～120分钟');
  return {nodeType,frequency,isCheckinNode:nodeType!=='text'&&!!draft.isCheckinNode,
    description:String(p.description||''),plannedMinutes:minutes,evidenceType:p.evidenceType||'none',acceptanceCriteria:String(p.acceptanceCriteria||''),textContent:String(p.textContent||''),
    metrics:(p.metrics||[]).map(m=>({name:String(m.name||''),targetValue:String(m.targetValue??''),unit:m.unit||'',...(m.indicatorId?{indicatorId:m.indicatorId,indicatorKind:m.indicatorKind}:{})})),
    checklist:(p.checklist||[]).map(c=>({title:String(c.title||''),required:c.required!==false})),
    improvementList:(p.improvementList||[]).map(a=>({actionItem:String(a.actionItem||''),isChecked:a.isChecked!==false})),
    customFieldsSchema:(p.customFieldsSchema||[]).map(f=>({label:String(f.label||''),type:f.type||'text',required:f.required!==false}))};
}
export function instantiateNodePlan(plan,project,source=null){
  const p=reusableNodePlan(plan.nodeType,plan),date=source?.plannedDate;
  const plannedDate=domainValidDate(date)?date:domainDefaultNodeDate(project);
  const endDate=p.frequency==='once'?'':(domainValidDate(source?.endDate)&&source.endDate>=plannedDate?source.endDate:domainShift(plannedDate,6));
  return {...p,id:domainId('node'),title:'',settingsOpen:!!source?.settingsOpen,plannedDate,endDate,targetDeadline:source?.targetDeadline||'',dependencies:source?[...(source.dependencies||[])]:[],
    metrics:p.metrics.map(m=>({...m,id:domainId('metric')})),checklist:p.checklist.map(c=>({...c,id:domainId('item')})),improvementList:p.improvementList.map(a=>({...a,id:domainId('improvement')})),customFieldsSchema:p.customFieldsSchema.map(f=>({...f,key:domainId('field')}))};
}
export function scheduleBatchFingerprint(state,projectId,ids){
  const p=state.projects.find(p=>p.id===projectId);
  return JSON.stringify({ids:[...ids].sort(),project:p&&{id:p.id,startDate:p.startDate,endDate:p.endDate,isArchived:p.isArchived,status:p.status},nodes:(state.nodesByProject[projectId]||[]).map(n=>({id:n.id,title:n.title,plannedDate:n.plannedDate,endDate:n.endDate||'',frequency:n.frequency,scheduleVersions:n.scheduleVersions,dependencies:n.dependencies,isCheckinNode:n.isCheckinNode,status:n.status,updatedAt:n.updatedAt})),records:(state.records||[]).filter(r=>r.projectId===projectId).map(r=>({id:r.id,nodeId:r.nodeId,scheduledDate:r.scheduledDate,date:r.date,validated:r.validated,outcome:r.outcome}))});
}
export function previewScheduleBatch(state,projectId,ids,request,today=domainDate()){
  const project=state.projects.find(p=>p.id===projectId),changes=[],skipped=[],errors=[];
  if(!project||project.isArchived||project.moduleRemoved||['paused','ended','cancelled'].includes(project.status))errors.push('请在可执行、未归档的项目内排期');
  if(!domainValidDate(request.fromDate)||request.fromDate<today)errors.push('生效日期必须是今天或以后');
  if(!['shift','fixed'].includes(request.mode)||request.mode==='shift'&&!Number.isInteger(Number(request.days)))errors.push('请选择有效的排期方式和整数天数');
  if(request.mode==='fixed'&&!domainValidDate(request.date))errors.push('请选择有效的新计划日期');
  if(request.endDate&&!domainValidDate(request.endDate))errors.push('请选择有效的循环结束日期');
  if(request.frequency&&!['once','daily','weekly','weekdays'].includes(request.frequency))errors.push('频次无效');
  if(!ids.length)errors.push('请先选择节点');
  if(errors.length)return {changes,skipped,errors,fingerprint:scheduleBatchFingerprint(state,projectId,ids)};
  const nodes=state.nodesByProject[projectId]||[];
  for(const id of new Set(ids)){
    const node=nodes.find(n=>n.id===id),skip=reason=>skipped.push({nodeId:id,title:node?.title||id,reason});
    if(!node){errors.push('节点已不存在：'+id);continue;}
    if(!node.isCheckinNode||node.status==='archived'){skip('资料节点或已移出执行');continue;}
    let effectiveFrom=request.fromDate;
    const protectedDates=(state.records||[]).filter(r=>r.projectId===projectId&&r.nodeId===id)
      .map(r=>[r,domainRecordPlanDate(r)]).filter(([r,date])=>domainValidDate(date)&&date>=effectiveFrom&&domainRecordMatchesOccurrence(r,id,date))
      .map(([,date])=>date).sort();
    if(protectedDates.length){if(domainScheduleAt(node,effectiveFrom).frequency==='once'){skip('单次任务已有真实记录，不批量改写');continue;}effectiveFrom=domainShift(protectedDates.at(-1),1);}
    const first=occurrenceDates(node,project,effectiveFrom,null)[0];
    const hasExplicitTarget=request.mode==='fixed'&&domainValidDate(request.date);
    const hasExplicitEnd=domainValidDate(request.endDate);
    if(!first&&!hasExplicitTarget&&!hasExplicitEnd){skip('生效日期之后没有待调整的计划');continue;}
    const curSched=domainScheduleAt(node,effectiveFrom);
    const anchorDate=first||(hasExplicitTarget?request.date:effectiveFrom);
    const target=request.mode==='fixed'?request.date:domainShift(anchorDate,Number(request.days)),frequency=node.nodeType==='evaluate'?'once':(request.frequency||curSched.frequency);
    const currentEnd=domainNodeEndDate({...node,...curSched},project);
    let nextEnd='';
    if(frequency!=='once'){
      if(hasExplicitEnd)nextEnd=request.endDate;
      else if(curSched.frequency==='once')nextEnd=domainShift(target,6);
      else if(request.mode==='shift')nextEnd=domainValidDate(currentEnd)?domainShift(currentEnd,Number(request.days)):domainShift(target,6);
      else nextEnd=domainValidDate(currentEnd)?currentEnd:domainShift(target,6);
    }
    if(!domainValidDate(target)||target<effectiveFrom){errors.push(node.title+'：新日期必须有效，且不能早于生效日');continue;}
    if(frequency!=='once'&&(!domainValidDate(nextEnd)||nextEnd<target)){errors.push(node.title+'：循环结束日期必须有效，且不能早于新开始日期');continue;}
    const baseEffective=domainValidDate(project.startDate)?project.startDate:(node.plannedDate||effectiveFrom);
    const base=node.scheduleVersions?.length?node.scheduleVersions:[{effectiveFrom:baseEffective,plannedDate:node.plannedDate,endDate:node.endDate||'',frequency:node.frequency}];
    const scheduleVersions=[...base.filter(v=>v.effectiveFrom<effectiveFrom),{effectiveFrom,plannedDate:target,endDate:nextEnd,frequency}].map(v=>({...v}));
    const after={plannedDate:target,endDate:nextEnd,frequency,scheduleVersions};
    changes.push({nodeId:id,title:node.title,effectiveFrom,beforeDate:first||node.plannedDate||effectiveFrom,afterDate:target,frequency,beforeCount:occurrenceDates(node,project,effectiveFrom,null).length,afterCount:occurrenceDates({...node,...after},project,effectiveFrom,null).length,after});
  }
  const changed=new Map(changes.map(c=>[c.nodeId,c])),proposed=nodes.map(n=>changed.has(n.id)?{...n,...changed.get(n.id).after}:n),dates=new Map(proposed.map(n=>[n.id,occurrenceDates(n,project,request.fromDate,null)]));
  for(const node of proposed.filter(n=>n.isCheckinNode&&(changed.has(n.id)||(n.dependencies||[]).some(id=>changed.has(id))))){
    for(const dependencyId of node.dependencies||[]){
      const dep=proposed.find(n=>n.id===dependencyId);if(!dep||!dep.isCheckinNode){errors.push(node.title+'：前置节点缺失或不可执行');continue;}
      const depDates=new Set(dates.get(dep.id));
      const conflict=(dates.get(node.id)||[]).find(date=>{
        const depIsOnce=domainScheduleAt(dep,date).frequency==='once';
        const nodeIsEvalOrOnce=node.nodeType==='evaluate'||domainScheduleAt(node,date).frequency==='once';
        if(!depIsOnce){
          if(nodeIsEvalOrOnce){
            return !state.records?.some(r=>r.nodeId===dep.id&&r.projectId===projectId&&r.validated&&(r.scheduledDate||r.date)<=date)&&!occurrenceDates(dep,project,null,date).length;
          }
          return !depDates.has(date);
        }
        return !state.records?.some(r=>r.nodeId===dep.id&&r.projectId===projectId&&r.validated)&&!occurrenceDates(dep,project,null,date).length;
      });
      if(conflict)errors.push(node.title+'：'+conflict+' 没有可满足的前置计划“'+dep.title+'”，请一起调整相关节点');
    }
  }
  return {changes,skipped,errors,fingerprint:scheduleBatchFingerprint(state,projectId,ids)};
}
export function historyEntries(state,note,achievements={}){
  const item=(kind,data,title,topic,body,status)=>({key:kind+':'+data.id,kind,id:data.id,date:data.date||data.weekStart,title:String(title||'未命名记录'),topic:topic||'',body:String(body||''),status:status||'',data});
  return [
    ...(state.growth?.focusSessions||[]).map(r=>item('focus',r,r.title,'','专注时长：'+r.focusSeconds+'秒','recorded')),
    ...(state.growth?.principles||[]).map(p=>item('principle',p,p.title,'self',personalPrincipleBody(p),'recorded')),
    ...(state.growth?.observations||[]).map(o=>item('observation',o,o.event||'影像或录音记录',o.kind,[o.event,o.feeling,o.interpretation,o.evidence,o.alternative,o.choice,o.action,...(o.followups||[]).flatMap(f=>[f.result,f.understanding,f.nextAction])].filter(Boolean).join('\n'),'recorded')),
    ...(state.records||[]).map(r=>item('record',r,r.title,r.pavilionId,r.reflection,r.validated?((r.outcome==='unmet'||r.goalAchieved===false)?'unmet':'passed'):r.outcome==='attempted'?'attempted':'legacy')),
    ...(note.historyEntries||[]).filter(e=>e.text||e.media?.length||e.mood!=null||e.energy!=null).map(e=>item('journal',{...e,id:e.id||'entry-'+e.date},e.text?.slice(0,90)||'影像或感受随记','',e.text,e.draft?'draft':'recorded')),
    ...(state.growth?.weeklyReviews||[]).map(w=>item('week',w,'这一周的发现','',[w.noticed,w.changed,w.next].filter(Boolean).join('\n'),'recorded')),
    ...(state.inquiries||[]).map(q=>item('inquiry',{...q,id:q.id||q.question,date:domainValidDate(q.date)?q.date:(typeof q.createdAt==='string'?q.createdAt.slice(0,10):'')},q.question||'古籍寻答','cultivation',[q.classicFull||q.classic,q.guide].filter(Boolean).join('\n'),q.resolutionStatus==='resolved'?'passed':'recorded')),
    ...portfolioEntries(achievements,state).map(portfolioExportEntry)
  ].filter(e=>domainValidDate(e.date)).sort((a,b)=>b.date.localeCompare(a.date)||a.key.localeCompare(b.key));
}
export function filterHistoryEntries(entries,filter={}){
  const query=String(filter.query||'').trim().toLocaleLowerCase();
  return entries.filter(e=>(!filter.kind||filter.kind==='all'||e.kind===filter.kind)&&(!filter.topic||filter.topic==='all'||e.topic===filter.topic)&&(!filter.status||filter.status==='all'||e.status===filter.status)&&(!filter.from||e.date>=filter.from)&&(!filter.to||e.date<=filter.to)&&(!query||(e.title+'\n'+e.body).toLocaleLowerCase().includes(query)));
}
export function collectionMedia(entries){
  const result=new Map();
  for(const entry of entries){const data=entry.data;for(const media of [...(data.media||[]),...(data.versions||[]).flatMap(v=>v.media||[]),...(data.followups||[]).flatMap(f=>f.media||[]),...(data.reflections||[]).flatMap(r=>r.media||[])])if(media?.path&&!result.has(media.path))result.set(media.path,media);}
  return [...result.values()];
}
