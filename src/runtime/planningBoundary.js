// Execution facts never write back the user-entered planning standard.
function resolveEvaluateGoalSource(node){
  if(!node||node.nodeType!=='evaluate')return null;
  const nodes=getDomainState().nodesByProject?.[node.projectId]||[];
  const explicit=node.cardPayload?.targetGoalId?nodes.find(n=>n.id===node.cardPayload.targetGoalId&&n.nodeType==='goal'&&n.status!=='archived'):null;
  if(node.cardPayload?.inheritGoalMetrics)return explicit||null;
  return explicit||nodes.find(n=>n.nodeType==='goal'&&n.status!=='archived')||null;
}
function freezeExecutionPlanning(node,saved){
  if(!node&&!saved?.sourceSnapshot)return null;
  const snapshot=saved?.sourceSnapshot;
  const copy=JSON.parse(JSON.stringify(snapshot?{...node,...snapshot,cardPayload:snapshot.cardPayload}:node));
  if(!snapshot&&copy?.nodeType==='evaluate'){
    const linkedGoal=resolveEvaluateGoalSource(node);
    if(linkedGoal){
      copy.cardPayload=copy.cardPayload||{};
      if(node.cardPayload?.inheritGoalMetrics||(!copy.cardPayload.metrics?.length&&linkedGoal.cardPayload?.metrics?.length)){
        copy.cardPayload.metrics=JSON.parse(JSON.stringify(linkedGoal.cardPayload.metrics));
      }
      if(!copy.cardPayload.acceptanceCriteria&&linkedGoal.cardPayload?.acceptanceCriteria){
        copy.cardPayload.acceptanceCriteria=linkedGoal.cardPayload.acceptanceCriteria;
      }
      copy.cardPayload.targetGoalId=linkedGoal.id;
      copy.cardPayload.targetGoalTitle=linkedGoal.title;
    }
  }
  return copy;
}
function planningWriteAllowed(){
  if(!evidenceSession)return true;
  showIslandToast('请先返回规划视图，再修改项目规划。');return false;
}
function executionPlanningHtml(node,bounty,extraHtml=''){
  const p=node?.cardPayload||{},items=[];
  if(p.metrics?.length)items.push('<p>目标指标</p><ul>'+p.metrics.map(m=>'<li>'+escapeIslandText(m.name)+'：'+escapeIslandText(m.targetValue)+'</li>').join('')+'</ul>');
  if(p.acceptanceCriteria)items.push('<p>验收标准：'+escapeIslandText(p.acceptanceCriteria)+'</p>');
  if(p.checklist?.length)items.push('<p>规划清单</p><ul>'+p.checklist.map(c=>'<li>'+escapeIslandText(c.title)+(c.required!==false?'（必需）':'')+'</li>').join('')+'</ul>');
  if(p.improvementList?.length)items.push('<p>规划提升行动</p><ul>'+p.improvementList.map(c=>'<li>'+escapeIslandText(c.actionItem)+'</li>').join('')+'</ul>');
  if(p.customFieldsSchema?.length)items.push('<p>规划字段：'+p.customFieldsSchema.map(f=>escapeIslandText(f.label)+(f.required?'（必填）':'')).join('、')+'</p>');
  const plannedMin=Number(p.plannedMinutes||0),evidenceText=bounty?'照片或视频原件':domainEvidenceLabel(p.evidenceType||'none');
  const requirementLine=plannedMin>0?'计划专注：'+plannedMin+' 分钟 · '+escapeIslandText(evidenceText):'交付要求：'+escapeIslandText(evidenceText);
  return '<section id="island-execution-standard"><h4>规划标准 · 只读</h4><p>'+escapeIslandText(p.description||bounty?.criteria||'')+'</p>'+items.join('')+'<p>'+requirementLine+'</p>'+extraHtml+'</section>';
}
const boundaryUpdateNode=updateDomainNode,boundaryUpdateDependencies=updateDomainDependencies,boundaryEditList=editDomainList,boundaryCreateNode=createTertiaryCustomPlanningCard;
function planningNodeEditable(id){
  if(!planningWriteAllowed())return false;
  const node=getDomainNode(id);
  if(typeof isNodeCheckinLocked==='function'&&isNodeCheckinLocked(node)){
    showIslandToast('该节点已完成打卡，已打卡数据不可更改。');
    if(node?.projectId&&window.currentTertiaryProjId===node.projectId)renderDomainCanvas(node.projectId);
    return false;
  }
  return true;
}
updateDomainNode=function(id,...rest){if(planningNodeEditable(id))return boundaryUpdateNode(id,...rest);return false;};
updateDomainDependencies=function(id,...rest){if(planningNodeEditable(id))return boundaryUpdateDependencies(id,...rest);return false;};
editDomainList=function(id,...rest){if(planningNodeEditable(id))return boundaryEditList(id,...rest);return false;};
createTertiaryCustomPlanningCard=function(...args){if(planningWriteAllowed())return boundaryCreateNode(...args);return null;};
const boundaryDerive=deriveNodesFromReflectionCard;
deriveNodesFromReflectionCard=function(id,event){
  if(!planningWriteAllowed())return false;
  const source=getDomainNode(id),state=getDomainState(),record=[...state.records].reverse().find(r=>r.nodeId===id&&r.validated&&r.improvementList?.length);
  if(!source||!record)return boundaryDerive(id,event);
  event?.stopPropagation();const project=state.projects.find(p=>p.id===source.projectId),nodes=state.nodesByProject[project.id];let count=0;
  recordDomainHistory();
  source.groupId=source.groupId||domainId('group');source.groupRoot=id;
  for(const action of record.improvementList.filter(i=>i.isChecked!==false&&i.actionItem?.trim())){
    if(nodes.some(n=>n.cardPayload.derivedFrom?.recordId===record.id&&n.cardPayload.derivedFrom?.actionId===action.id))continue;
    const date=project.startDate>domainDate()?project.startDate:domainDate();if(project.endDate<date)project.endDate=date;
    const child=domainNode({title:action.actionItem.slice(0,30),nodeType:'drill',plannedDate:date,groupId:source.groupId,groupRoot:id,cardPayload:{description:action.actionItem,plannedMinutes:20,evidenceType:'photo',derivedFrom:{nodeId:id,recordId:record.id,actionId:action.id}}},project);
    child.canvasPosition={x:source.canvasPosition.x+400,y:source.canvasPosition.y+count*400};nodes.push(child);
    const store=window.PROJECT_CANVAS_STORE[project.id]||(window.PROJECT_CANVAS_STORE[project.id]={nodes,edges:[],cardsHtml:''});
    store.edges=Array.isArray(store.edges)?store.edges:[];
    store.edges.push({id:domainId('edge'),sourceId:id,targetId:child.id,type:'派生',label:'复盘后续规划'});count++;
  }
  syncProjectDerivedDates(project,nodes);
  renderDomainCanvas(project.id);saveCurrentProjectCanvasSnapshot();refreshDomainProjections();
  if(count)domainEvent('review.derived',id,'基于已保存复盘创建 '+count+' 项后续规划',{projectId:project.id,recordId:record.id});else showIslandToast('该复盘行动已创建后续规划');return count;
};
const boundaryEnterPlanning=enterTertiaryWorkspace,boundarySwitchHome=switchHomeGlobalView;
enterTertiaryWorkspace=function(...args){if(evidenceSession)closeExecCardPopupView();return boundaryEnterPlanning(...args);};
switchHomeGlobalView=function(view){if(['plan','planning'].includes(view)&&evidenceSession)closeExecCardPopupView();return boundarySwitchHome(view);};
