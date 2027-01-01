/** Shared by the standalone design and the Obsidian runtime. No DOM dependencies. */
export function domainId(prefix='id') { return prefix+'-'+(globalThis.crypto?.randomUUID?.() || Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)); }
export function attachmentMarkdown(media){
  if(!media?.path)return '';
  return media.type==='board'?'\n```island-board\n'+media.path+'\n```\n':'![['+media.path+']]';
}
export function domainDate(date=new Date()) { return date.getFullYear()+'-'+String(date.getMonth()+1).padStart(2,'0')+'-'+String(date.getDate()).padStart(2,'0'); }
export function domainShift(key,days) { const [y,m,d]=key.split('-').map(Number);return domainDate(new Date(y,m-1,d+days,12)); }
export function domainValidDate(key) { return /^\d{4}-\d{2}-\d{2}$/.test(key||'') && domainDate(new Date(key+'T12:00:00'))===key; }
export function domainDefaultNodeDate(project,today=domainDate()) {
  if(!project||!domainValidDate(project.startDate)||!domainValidDate(project.endDate)||project.endDate<project.startDate)return today;
  return today<project.startDate?project.startDate:today>project.endDate?project.endDate:today;
}
export function domainExecutionQueue(tasks,today=domainDate()) {
  const rank={ready:0,blocked:1,completed:2};
  return tasks.filter(t=>t.date===today)
    .sort((a,b)=>(rank[a.status]??4)-(rank[b.status]??4)||a.date.localeCompare(b.date)||a.id.localeCompare(b.id));
}
/** Planned check-ins expire at the end of their local calendar day. Historical facts remain readable. */
export function domainTaskExpired(task,today=domainDate()) {
  return Boolean(task?.nodeId&&!task.bountyId&&domainValidDate(task.date)&&task.date<today);
}

export function domainRecordPlanDate(record) {
  const date = String(record.taskInstanceId || '').split('@').pop();
  return domainValidDate(date) ? date : record.scheduledDate || record.date;
}

export function projectNodeDeletionProtection(state, projectId, edges = [], newRecord) {
  const nodes = state.nodesByProject[projectId] || [];
  const predecessors = new Map(nodes.map(node => [node.id, [
    ...(node.dependencies || []), node.groupRoot, node.cardPayload?.targetGoalId, node.cardPayload?.derivedFrom?.nodeId
  ].filter(id => id && id !== node.id)]));
  for (const edge of edges) {
    if (['前置', '依赖', '阻塞', '包含', '派生'].includes(edge.type)) {
      predecessors.get(edge.targetId)?.push(edge.sourceId);
    }
  }

  const protection = new Map(), protectedPredecessors = new Set();
  const datedRecords = new Set();
  let latest = '';
  for (const record of newRecord ? [newRecord] : state.records || []) {
    if (!predecessors.has(record.nodeId) || (record.projectId && record.projectId !== projectId)) continue;
    protection.set(record.nodeId, 'recorded');
    const date = domainRecordPlanDate(record);
    if (domainValidDate(date)) {
      datedRecords.add(record.nodeId);
      if (date > latest) latest = date;
    }
    const earlier = predecessors.get(record.nodeId);
    const payload = record.sourceSnapshot?.cardPayload;
    for (const id of [record.earlySourceNodeId, payload?.targetGoalId, payload?.derivedFrom?.nodeId]) {
      if (id) earlier.push(id);
    }
    for (const id of record.protectedPredecessorIds || []) protectedPredecessors.add(id);
  }
  for (const node of nodes) {
    if (!newRecord && node.executionRecords?.length) protection.set(node.id, 'recorded');
    if (protection.has(node.id) && !datedRecords.has(node.id) && domainValidDate(node.plannedDate) && node.plannedDate > latest) {
      latest = node.plannedDate;
    }
  }

  // Walk upstream from recorded nodes. Hierarchy and dependency links can intersect.
  const pending = [...protection.keys()];
  while (pending.length) {
    for (const id of predecessors.get(pending.pop())) {
      if (!predecessors.has(id) || protection.has(id)) continue;
      protection.set(id, 'preceding');
      pending.push(id);
    }
  }
  for (const node of nodes) {
    if (!protection.has(node.id) && (protectedPredecessors.has(node.id) ||
        (domainValidDate(node.plannedDate) && node.plannedDate < latest))) {
      protection.set(node.id, 'preceding');
    }
  }
  return protection;
}

export function domainType(value) { return String(value||'drill').replace(/^card-/,'').replace('reflection','review'); }
export function domainNode(config, project) {
  const type=domainType(config.nodeType||config.cardType||config.archetype);
  const payload=config.cardPayload || {};
  const evidence=config.evidenceType||payload.evidenceType||config.checkinType||config.evidence||config.deliverableType|| (type==='drill'?'photo':type==='goal'?'text':'none');
  const map={image:'photo',timer:'none',composite:'photo'};
  const now=new Date().toISOString();
  const plannedDate=domainValidDate(config.plannedDate)?config.plannedDate:(domainValidDate(project?.startDate)?project.startDate:domainDate());
  const rawFreq=config.frequency||payload.frequency;
  const frequency=type==='evaluate'?'once':(['once','daily','weekdays','weekly','workday'].includes(rawFreq)?rawFreq:'once');
  const rawEndDate=config.endDate||payload.endDate||'';
  const endDate=frequency==='once'?'':(domainValidDate(rawEndDate)&&rawEndDate>=plannedDate?rawEndDate:'');
  return { id:config.id||config.nodeId||domainId('node'), projectId:project.id,pavilionId:project.pavilion,title:String(config.title||'新节点').trim(),nodeType:type,
    isCheckinNode:type!=='text'&&(config.isCheckinNode ?? config.needsCheckin ?? config.isActionable ?? (type!=='goal')),
    status:config.status||'pending',weight:Number.isFinite(Number(config.weight))&&Number(config.weight)>0?Number(config.weight):1,plannedDate,endDate,
    frequency,dependencies:[...new Set(config.dependencies||[])],
    canvasPosition:config.canvasPosition||{x:80,y:90},groupId:config.groupId||null,groupRoot:config.groupRoot||null,
    createdAt:config.createdAt||now,updatedAt:config.updatedAt||now,
    cardPayload:{...payload,description:payload.description||config.description||config.formula||config.quote||config.cause||config.content||'',
      plannedMinutes:Number(payload.plannedMinutes??config.plannedMinutes??config.duration??(type==='drill'?20:0)),
      evidenceType:map[evidence]||evidence,
      metrics:(payload.metrics||config.metrics||[]).map(m=>({id:m.id||domainId('metric'),name:m.name||String(m),targetValue:m.targetValue??m.val??m.target??'',unit:m.unit||'',...(m.indicatorId?{indicatorId:m.indicatorId,indicatorKind:m.indicatorKind}:{})})),
      checklist:(payload.checklist||config.checklistItems||[]).map(c=>typeof c==='string'?{id:domainId('item'),title:c,required:true}:c),
      improvementList:(payload.improvementList||config.improvements||[]).map(c=>typeof c==='string'?{id:domainId('improvement'),actionItem:c,isChecked:true,derivedNodeId:null}:c),
      customFieldsSchema:(payload.customFieldsSchema||config.customFieldsSchema||config.fields||[]).map((f,i)=>({key:f.key||'field-'+i,label:f.label||f.key||'字段',type:f.type||'text',required:f.required!==false,placeholder:f.placeholder||'',defaultValue:f.defaultValue??f.value??''})),
      textContent:payload.textContent||config.content||'',acceptanceCriteria:payload.acceptanceCriteria||config.acceptance||'',targetDeadline:payload.targetDeadline||config.deadline||null,targetGoalId:payload.targetGoalId||config.targetGoalId||''},
    scheduleVersions:Array.isArray(config.scheduleVersions)?JSON.parse(JSON.stringify(config.scheduleVersions)):[],
    executionRecords:(config.executionRecords||[]).map(r=>typeof r==='string'?r:r?.id).filter(Boolean),readCount:config.readCount||0,lastReadTime:config.lastReadTime||null,achievementId:config.achievementId||null };
}
export function domainNodeEndDate(node,project) {
  const start=node?.plannedDate||project?.startDate||'';
  if(!domainValidDate(start))return '';
  const freq=node?.frequency||'once';
  if(freq==='once')return start;
  if(domainValidDate(node?.endDate)&&node.endDate>=start)return node.endDate;
  if(domainValidDate(project?.endDate)&&project.endDate>=start)return project.endDate;
  return domainShift(start,6);
}
function domainBaseOccurrenceDates(node,project,from,to) {
  const start=node.plannedDate||project?.startDate;
  if(!domainValidDate(start))return [];
  const freq=node.frequency||'once';
  if(freq==='once'){
    if(domainValidDate(from)&&start<from)return [];
    if(domainValidDate(to)&&start>to)return [];
    return [start];
  }
  const nodeEnd=domainNodeEndDate(node,project);
  if(!domainValidDate(nodeEnd)||nodeEnd<start)return [];
  const upper=domainValidDate(to)&&to<nodeEnd?to:nodeEnd;
  const result=[];let cursor=domainValidDate(from)&&from>start?from:start;
  for(let limit=0;cursor<=upper&&limit<36600;limit++,cursor=domainShift(cursor,1)){
    const weekday=new Date(cursor+'T12:00:00').getDay();
    if((freq==='weekdays'||freq==='workday')&&(weekday===0||weekday===6))continue;
    if(freq==='weekly'&&weekday!==new Date(start+'T12:00:00').getDay())continue;
    result.push(cursor);
  }return result;
}
export function domainScheduleVersions(node){
  return (node.scheduleVersions||[]).filter(v=>domainValidDate(v.effectiveFrom)&&domainValidDate(v.plannedDate)).sort((a,b)=>a.effectiveFrom.localeCompare(b.effectiveFrom));
}
export function domainScheduleAt(node,date){
  const versions=domainScheduleVersions(node);
  return [...versions].reverse().find(v=>v.effectiveFrom<=date)||node;
}
export function occurrenceDates(node,project,from=null,to=null) {
  const versions=domainScheduleVersions(node);
  if(!versions.length)return domainBaseOccurrenceDates(node,project,from,to);
  const dates=[];
  for(let i=0;i<versions.length;i++){
    const v=versions[i];
    const start=domainValidDate(from)&&from>v.effectiveFrom?from:v.effectiveFrom;
    const nextEnd=versions[i+1]?domainShift(versions[i+1].effectiveFrom,-1):null;
    const limit=domainValidDate(to)&&nextEnd?(nextEnd<to?nextEnd:to):(nextEnd||to);
    if(!domainValidDate(limit)||start<=limit)dates.push(...domainBaseOccurrenceDates({...node,...v},project,start,limit));
  }
  return [...new Set(dates)].sort();
}
export function taskInstanceId(nodeId,date) { return nodeId+'@'+date; }
export function domainRecordMatchesOccurrence(record,nodeId,date) {
  return record.nodeId===nodeId&&(record.taskInstanceId?record.taskInstanceId===taskInstanceId(nodeId,date):(record.scheduledDate||record.date)===date);
}
export function projectAcceptance(project,nodes,records) {
  const evaluations=new Map(nodes.filter(n=>n.nodeType==='evaluate').map(n=>[n.id,n]));
  const byNode=new Map();
  const passedGoals=new Map();
  for(const [index,record] of records.entries()){
    if(record.projectId!==project.id||record.validated!==true||!record.nodeId)continue;
    const date=domainRecordPlanDate(record);
    if(!domainValidDate(date)||!domainRecordMatchesOccurrence(record,record.nodeId,date))continue;
    const evaluation=evaluations.get(record.nodeId);
    const isEvaluation=record.sourceSnapshot?.nodeType==='evaluate'||Boolean(evaluation);
    const passed=!isEvaluation||(record.goalAchieved!==false&&record.outcome!=='unmet');
    // A saved association belongs to this assessment even if the current planning changes.
    const goalId=isEvaluation&&(record.sourceSnapshot?.cardPayload?.targetGoalId??evaluation?.cardPayload?.targetGoalId);
    const order=domainValidDate(record.date)?record.date:date;
    const time=Date.parse(record.completedAt);
    const fact={date,nodeId:record.nodeId,goalId,passed,order,time,index};
    if(!byNode.has(record.nodeId))byNode.set(record.nodeId,new Map());
    const nodeRecords=byNode.get(record.nodeId);
    if(!nodeRecords.has(date)||passed)nodeRecords.set(date,fact);
    if(goalId&&passed){
      if(!passedGoals.has(goalId))passedGoals.set(goalId,[]);
      passedGoals.get(goalId).push(fact);
    }
  }
  const follows=(later,earlier)=>{
    if(later.order!==earlier.order)return later.order>earlier.order;
    if(Number.isFinite(later.time)&&Number.isFinite(earlier.time)&&later.time!==earlier.time)return later.time>earlier.time;
    return later.index>earlier.index;
  };
  const required=nodes.filter(node=>node.status!=='archived'&&node.isCheckinNode);
  const requiredIds=new Set(required.map(node=>node.id));
  const replacingFacts=new Map();
  const acceptance=required.map(node=>{
    const schedule=occurrenceDates(node,project);
    const saved=byNode.get(node.id)||new Map();
    // Keep verified dates that older edits removed from the live schedule.
    const dates=[...new Set([...schedule,...saved.keys()])].sort();
    const instances=dates.map(date=>{
      const fact=saved.get(date);
      const eligible=fact&&!fact.passed&&fact.goalId?passedGoals.get(fact.goalId)||[]:[];
      const replacement=eligible.find(later=>later.nodeId!==node.id&&requiredIds.has(later.nodeId)&&follows(later,fact))||
        eligible.find(later=>later.nodeId!==node.id&&follows(later,fact));
      if(replacement&&!requiredIds.has(replacement.nodeId))replacingFacts.set(replacement.nodeId,replacement);
      return {date,passed:fact?.passed===true,superseded:Boolean(replacement),unmet:Boolean(fact&&!fact.passed)};
    });
    return {node,instances};
  });
  for(const [id,fact] of replacingFacts){
    acceptance.push({node:evaluations.get(id)||{id,weight:1},instances:[{date:fact.date,passed:true}]});
  }
  return acceptance;
}
export function projectProgress(project,nodes,records,acceptance=projectAcceptance(project,nodes,records)) {
  let weight=0,fulfilled=0,completedNodesCount=0,totalInstances=0,completedInstances=0;
  let totalNodesCount=0,supersededInstances=0;
  for(const {node,instances} of acceptance){
    const relevant=instances.filter(instance=>!instance.superseded);
    supersededInstances+=instances.length-relevant.length;
    if(!relevant.length&&instances.length)continue;
    const done=relevant.filter(instance=>instance.passed).length;
    const w=node.weight||1;weight+=w;fulfilled+=w*(relevant.length?done/relevant.length:0);
    totalNodesCount++;totalInstances+=relevant.length;completedInstances+=done;
    if(relevant.length&&done===relevant.length)completedNodesCount++;
  }
  const complete=totalNodesCount>0&&totalNodesCount===completedNodesCount;
  const progress=complete?100:weight?Math.min(99,Math.round(100*fulfilled/weight)):0;
  return {progress,completedNodesCount,totalNodesCount,completedInstances,totalInstances,supersededInstances,complete};
}
export function scheduleDomain(state,today=domainDate(),manualNodeId=null) {
  const result=[];const records=state.records||[];
  for(const project of state.projects||[]){if(project.isArchived||project.moduleRemoved||['archived','cancelled','paused','ended'].includes(project.status))continue;
    const nodes=state.nodesByProject?.[project.id]||[];
    for(const node of nodes){if((!node.isCheckinNode&&node.id!==manualNodeId)||node.status==='archived')continue;
      for(const date of occurrenceDates(node,project)){
        const record=records.find(r=>r.projectId===project.id&&domainRecordMatchesOccurrence(r,node.id,date)&&r.validated===true);
        const blocked=node.dependencies.some(id=>{const dep=nodes.find(n=>n.id===id);if(!dep)return true;
          const depIsOnce=domainScheduleAt(dep,date).frequency==='once';
          if(depIsOnce){
            return !records.some(r=>r.nodeId===id&&r.projectId===project.id&&(r.validated===true||(node.nodeType==='review'&&['goal','evaluate'].includes(dep.nodeType)&&r.outcome==='attempted')));
          }
          if(node.nodeType==='evaluate'){
            return !records.some(r=>r.nodeId===id&&r.projectId===project.id&&r.validated===true&&domainRecordPlanDate(r)<=date);
          }
          const depOccursOnDate=occurrenceDates(dep,project,date,date).length>0;
          if(depOccursOnDate)return !records.some(r=>r.projectId===project.id&&r.validated===true&&domainRecordMatchesOccurrence(r,id,date));
          if(domainScheduleAt(node,date).frequency==='once'){
            return !records.some(r=>r.nodeId===id&&r.projectId===project.id&&r.validated===true&&domainRecordPlanDate(r)<=date);
          }
          return !records.some(r=>r.projectId===project.id&&r.validated===true&&domainRecordMatchesOccurrence(r,id,date));
        });
        result.push({id:taskInstanceId(node.id,date),nodeId:node.id,projectId:project.id,pavilionId:project.pavilion,title:node.title,date,nodeType:node.nodeType,
          status:record?'completed':date<today?'overdue':blocked?'blocked':date===today?'ready':'scheduled',recordId:record?.id||null,contract:project.pavilion==='cultivation'});
      }
    }
  }
  for(const bounty of state.bounties||[]){if(!['accepted','redeemed'].includes(bounty.status))continue;
    if(bounty.status==='accepted'&&bounty.linkedProjectId&&(state.projects||[]).some(p=>p.id===bounty.linkedProjectId&&!p.isArchived&&!p.moduleRemoved&&!['archived','cancelled','paused','ended'].includes(p.status)))continue;
    const record=records.find(r=>r.bountyId===bounty.id&&r.validated===true);
    if(bounty.status==='redeemed'&&!record)continue;
    const occurrence=bounty.acceptedDate||bounty.createdDate||today;
    const date=bounty.status==='redeemed'?(record?.date||bounty.verifiedDate||occurrence):(bounty.endDate||occurrence);
    result.push({id:'bounty-'+bounty.id+'@'+occurrence,nodeId:null,projectId:null,bountyId:bounty.id,pavilionId:bounty.pavilionId||'study',title:bounty.title,date,nodeType:'bounty',contract:true,recordId:record?.id||null,status:bounty.status==='redeemed'?'completed':bounty.endDate<today?'overdue':'ready'});
  }
  return result;
}
/** Past facts stay addressable when their plan, node or project changes. */
export function domainRecordTask(record) {
  return {id:record.taskInstanceId||record.taskId||record.id,nodeId:record.nodeId||null,
    projectId:record.projectId||null,bountyId:record.bountyId,pavilionId:record.pavilionId||'study',
    title:record.title||record.sourceSnapshot?.title||'历史记录',date:record.bountyId?record.date:domainRecordPlanDate(record),
    nodeType:record.sourceSnapshot?.nodeType||(record.bountyId?'bounty':'custom'),
    status:record.validated===true?'completed':'attempted',recordId:record.id,historical:true,
    contract:!!record.bountyId||record.pavilionId==='cultivation'};
}
export function domainCalendarTasks(state,date,today=domainDate()) {
  const tasks=scheduleDomain(state,today).filter(t=>t.date===date),byId=new Map(tasks.map(t=>[t.id,t]));
  for(const record of state.records||[]){
    const history=domainRecordTask(record);if(history.date!==date)continue;
    const current=byId.get(history.id);
    if(!current||record.validated===true)byId.set(history.id,{...history,historical:!current||current.historical===true});
  }
  return [...byId.values()];
}
export function indicatorTarget(value, kind) {
  const match = String(value ?? '').trim().match(/^(>=|<=|≥|≤|>|<|=|等于)?\s*(-?\d+(?:\.\d+)?)\s*(%)?$/);
  if (!match || (match[3] && kind !== 'score' && kind !== 'percent')) return null;
  const number = Number(match[2]);
  if (!Number.isFinite(number) || (kind !== 'number' && (number < 0 || number > 100))) return null;
  return {number, operator: match[1] || '≥'};
}

export function indicatorMeasurement(value, maximum, kind) {
  const parse = raw => {
    const text = String(raw ?? '').trim();
    return /^-?\d+(?:\.\d+)?$/.test(text) ? Number(text) : NaN;
  };
  const actual = parse(value);
  if (!Number.isFinite(actual)) return null;
  if (kind === 'score') {
    const max = parse(maximum);
    return Number.isFinite(max) && max > 0 && actual >= 0 && actual <= max
      ? {value: Number((actual / max * 100).toFixed(10)), rawScore: actual, maxScore: max} : null;
  }
  return kind === 'percent' && (actual < 0 || actual > 100) ? null : {value: actual};
}

export function evaluateMetric(target,actual,confirmed=false) {
  const text=String(target||'').trim();const match=text.match(/^(>=|<=|≥|≤|>|<|=|等于)?\s*(-?\d+(?:\.\d+)?)\s*(%|分|次|秒|分钟|道|个)?$/);
  if(!match)return {passed:confirmed&&String(actual??'').trim().length>0,actual:String(actual??''),manual:true};
  const numeric=String(actual??'').trim().replace(/[%分次秒分钟道个\s]/g,'');const value=Number(numeric);
  if(!numeric||!Number.isFinite(value))return {passed:false,actual:String(actual??''),manual:false};
  const baseline=Number(match[2]);const op=match[1]||'=';
  const passed=op==='>='||op==='≥'?value>=baseline:op==='<='||op==='≤'?value<=baseline:op==='>'?value>baseline:op==='<'?value<baseline:value===baseline;
  return {passed,actual:String(actual),manual:false};
}
export function validateDomainExecution(node,input) {
  const errors=[];const p=node.cardPayload;const text=String(input.reflection||'').trim();const media=(input.media||[]).filter(m=>m.path);
  if(!Number.isFinite(Number(input.focusSeconds||0))||Number(input.focusSeconds||0)<0)errors.push('专注时长必须为有效的非负秒数');
  const type=p.evidenceType;
  if(!['none','text','photo','video','audio','drawing'].includes(type))errors.push('规划打卡方式无效，请先返回规划修正');
  if(node.nodeType==='drill'&&(!Number.isFinite(Number(p.plannedMinutes))||Number(p.plannedMinutes)<0||Number(p.plannedMinutes)>120))errors.push('规划专注时长须为0～120分钟，请先返回规划修正');
  if(['photo','video','audio'].includes(type)&&!media.some(m=>m.source!=='drawing'&&m.type===(type==='photo'?'image':type)))errors.push('请提交规划要求的'+({photo:'照片',video:'视频',audio:'音频'}[type])+'物证');
  if(type==='drawing'&&!media.some(m=>m.type==='board'&&m.source==='drawing'&&m.path.endsWith('.board')))errors.push('请使用「画图」保存一份画板后再提交打卡');
  if(type==='text'&&text.length<15)errors.push('文字交付至少15字');
  if(node.nodeType==='drill'&&(input.focusSeconds||0)<p.plannedMinutes*60)errors.push('实际专注时长尚未达到规划的'+p.plannedMinutes+'分钟');
  if(node.nodeType==='review'&&text.length<15)errors.push('复盘说明至少15字');
  if(node.nodeType==='review'&&!(input.improvementList||[]).some(x=>String(x.actionItem||'').trim()))errors.push('请填写至少一项提升行动');
  if(node.nodeType==='habit'&&p.checklist.some(c=>c.required!==false&&!input.checklistResults?.[c.id]))errors.push('请逐项核验全部必需的践行清单');
  const metrics=p.metrics.map(m=>{
    if(!m.indicatorId)return {...m,...evaluateMetric(m.targetValue,input.metricValues?.[m.id],input.metricConfirmations?.[m.id])};
    const measurement=indicatorMeasurement(input.metricValues?.[m.id],input.metricMaximums?.[m.id],m.indicatorKind);
    const target=indicatorTarget(m.targetValue,m.indicatorKind);
    if(!target)errors.push('请在规划中检查「'+m.name+'」的数字目标值。');
    if(!measurement)errors.push(m.indicatorKind==='score'?'请填写「'+m.name+'」的得分和满分，得分须在 0 和满分之间。':'请填写「'+m.name+'」的有效实测值。');
    const result=measurement&&target?evaluateMetric(target.operator+target.number,measurement.value):{passed:false,actual:'',manual:false};
    return {...m,...result,measurement};
  });
  const isGoalEval=node.nodeType==='goal'||node.nodeType==='evaluate';
  const goalAchieved=metrics.length>0&&metrics.every(m=>m.passed);
  if(isGoalEval&&!metrics.length)errors.push('请先在目标规划中维护至少一项验收指标');
  if(isGoalEval&&metrics.some(m=>!String(m.name).trim()||!String(m.targetValue??'').trim()))errors.push('目标验收指标须包含名称和明确的目标标准');
  if(node.nodeType==='evaluate'){
    for(const m of metrics){
      if(m.indicatorId)continue;
      const raw=String(input.metricValues?.[m.id]??'').trim();
      if(!raw)errors.push('请填写「'+m.name+'」的实测结果');
      else if(!m.manual){
        const numeric=raw.replace(/[%分次秒分钟道个\s]/g,'');
        if(!numeric||!Number.isFinite(Number(numeric)))errors.push('「'+m.name+'」需要填写数字实测值（如 95，目标 '+m.targetValue+'）');
      }
    }
  }else if(node.nodeType==='goal'&&metrics.some(m=>!m.passed))errors.push('目标实测指标尚未全部达标或未确认文字验收');
  if(node.nodeType==='custom')for(const f of p.customFieldsSchema){const value=input.customFieldValues?.[f.key];
    const blank=value===undefined||value===null||typeof value==='string'&&!value.trim();
    if(f.required&&blank)errors.push('请填写 '+f.label);
    if(!blank&&f.type==='number'&&!Number.isFinite(Number(value)))errors.push(f.label+' 必须是数字');
    if(!blank&&f.type==='boolean'&&typeof value!=='boolean')errors.push(f.label+' 必须是是/否结果');
    if(value&&f.type==='date'&&!domainValidDate(value))errors.push(f.label+' 必须是有效日期');
  }
  if(!media.length&&!text&&!(input.focusSeconds>=60)&&!Object.values(input.checklistResults||{}).some(Boolean)&&!metrics.length&&!Object.values(input.customFieldValues||{}).some(v=>v!==''&&v!==undefined))errors.push('请保留真实执行内容');
  return {valid:errors.length===0,errors,metrics,goalAchieved};
}
