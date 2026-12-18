// A selection is always one card, including when its form fields receive focus.
let planningNodeDeletePreview=null;
function selectPlanningNode(card){
  document.querySelectorAll('#tertiary-canvas-world .tertiary-card.is-selected').forEach(node=>node.classList.remove('is-selected'));
  card?.classList.add('is-selected');
}
function planningNodeDeleteMessage(reason){
  return reason==='recorded'?'已有打卡记录，不能删除':'属于已打卡节点的前序规划，不能删除';
}
function refreshPlanningNodeDeleteControls(projectId,protection){
  const world=document.getElementById('tertiary-canvas-world');
  if(world?.dataset.projectId!==projectId)return;
  for(const button of world.querySelectorAll('.planning-node-delete')){
    const reason=protection.get(button.closest('.tertiary-card').id);
    button.disabled=Boolean(reason);
    button.title=reason?planningNodeDeleteMessage(reason):'';
  }
}
function planningNodeDeletionImpact(id,scope='node'){
  const state=getDomainState(),projectId=window.currentTertiaryProjId,nodes=state.nodesByProject[projectId]||[],node=nodes.find(n=>n.id===id);
  if(!node)throw new Error('节点已变化，请关闭后重新选择。');
  const group=node.groupId?nodes.filter(n=>n.groupId===node.groupId):[node];
  const ids=new Set((scope==='group'?group:[node]).map(n=>n.id)),edges=window.PROJECT_CANVAS_STORE[projectId]?.edges||[];
  const records=state.records.filter(r=>ids.has(r.nodeId));
  const protection=projectNodeDeletionProtection(state,projectId,edges);
  const protectedNodes=nodes.filter(n=>ids.has(n.id)&&protection.has(n.id))
    .map(n=>({title:n.title,reason:protection.get(n.id)}));
  return {projectId,id,scope,title:node.title,count:ids.size,groupCount:group.length,ids:[...ids],edges:edges.filter(e=>ids.has(e.sourceId)||ids.has(e.targetId)).length,records:records.length,protectedNodes,
    // Include graph and affected facts so an old confirmation cannot act on changed data.
    fingerprint:JSON.stringify({projectId,id,scope,nodes,edges,records})};
}
function planningNodeDeleteError(impact){
  const blocked=impact.protectedNodes;
  return blocked.length===1?'《'+blocked[0].title+'》'+planningNodeDeleteMessage(blocked[0].reason)+'。'
    :'以下节点受到打卡记录保护，不能删除：'+blocked.map(node=>node.title).join('、');
}
function openPlanningNodeDeletion(id,event){
  event?.stopPropagation();if(!planningWriteAllowed())return false;
  id=id||document.querySelector('#tertiary-canvas-world .tertiary-card.is-selected')?.id;
  if(!id){showIslandToast('请先点击要删除的节点，也可使用卡片上的“删除”。');return false;}
  let impact;try{impact=planningNodeDeletionImpact(id);}catch(error){showIslandToast(error.message);return false;}
  if(impact.protectedNodes.length){showIslandToast(planningNodeDeleteError(impact));return false;}
  selectPlanningNode(document.getElementById(id));captureDomainLayout();planningNodeDeletePreview={id,projectId:impact.projectId,scope:'node'};
  const modal=moduleManagementDialog('planning-node-delete-dialog','删除规划节点？','<h3 id="planning-node-delete-name"></h3>'+(impact.groupCount>1?'<fieldset class="planning-delete-scope"><legend>删除范围</legend><label><input type="radio" name="planning-delete-scope" value="node" checked onchange="setPlanningNodeDeleteScope(this.value)">仅此节点</label><label><input type="radio" name="planning-delete-scope" value="group" onchange="setPlanningNodeDeleteScope(this.value)">整组 '+impact.groupCount+' 个节点</label></fieldset>':'')+'<p id="planning-node-delete-impact"></p><p>原始执行记录、照片、录音和成长日志会保留。删除后可用工具栏“撤销”恢复规划。</p><p id="planning-node-delete-error" role="alert"></p><div class="module-delete-actions">'+moduleManagementAction('取消','closeGrowthDialog(\'planning-node-delete-dialog\')',true)+moduleManagementAction('删除此节点','confirmPlanningNodeDeletion()',false,true)+'</div>');
  modal.querySelector('.wb-icon').textContent='🗑️';setPlanningNodeDeleteScope('node');modal.querySelector('.module-delete-actions button').focus();return true;
}
function setPlanningNodeDeleteScope(scope){
  const preview=planningNodeDeletePreview;if(!preview||!document.getElementById('planning-node-delete-dialog'))return false;
  try{
    if(preview.projectId!==window.currentTertiaryProjId)throw new Error('当前项目已切换，请关闭后重新选择。');
    const impact=planningNodeDeletionImpact(preview.id,scope==='group'?'group':'node');
    Object.assign(preview,{scope:impact.scope,fingerprint:impact.fingerprint});
    document.getElementById('planning-node-delete-name').textContent=impact.title;
    document.getElementById('planning-node-delete-impact').textContent='将删除 '+impact.count+' 个规划节点，移除 '+impact.edges+' 条相关路线，保留 '+impact.records+' 条原始执行记录。';
    const blocked=impact.protectedNodes.length>0;
    document.getElementById('planning-node-delete-error').textContent=blocked?planningNodeDeleteError(impact):'';
    const confirm=document.querySelector('#planning-node-delete-dialog .module-delete-actions button:last-child');
    confirm.disabled=blocked;
    confirm.textContent=impact.scope==='group'?'删除整组 '+impact.count+' 个节点':'删除此节点';return !blocked;
  }catch(error){document.getElementById('planning-node-delete-error').textContent=error.message;return false;}
}
function confirmPlanningNodeDeletion(){
  const preview=planningNodeDeletePreview;if(!preview||!document.getElementById('planning-node-delete-dialog')||!planningWriteAllowed())return false;
  try{
    if(preview.projectId!==window.currentTertiaryProjId)throw new Error('当前项目已切换，请关闭后重新选择。');
    const impact=planningNodeDeletionImpact(preview.id,preview.scope);
    if(impact.protectedNodes.length){
      document.querySelector('#planning-node-delete-dialog .module-delete-actions button:last-child').disabled=true;
      throw new Error(planningNodeDeleteError(impact));
    }
    if(impact.fingerprint!==preview.fingerprint)throw new Error('节点或关联资料已更新，请关闭并重新查看删除范围。');
    if(!deletePlanningNode(preview.id,preview.scope))return false;
    planningNodeDeletePreview=null;closeGrowthDialog('planning-node-delete-dialog');showIslandToast('已删除规划节点；原始记录保留，可撤销恢复。');return true;
  }catch(error){document.getElementById('planning-node-delete-error').textContent=error.message;return false;}
}
function deletePlanningNode(id,scope='node'){
  if(!planningWriteAllowed())return false;
  id=id||document.querySelector('#tertiary-canvas-world .tertiary-card.is-selected')?.id;
  if(!id){showIslandToast('请先选择节点');return false;}
  let impact;try{impact=planningNodeDeletionImpact(id,scope);}catch(error){showIslandToast(error.message);return false;}
  if(impact.protectedNodes.length){showIslandToast(planningNodeDeleteError(impact));return false;}
  const state=getDomainState(),ids=new Set(impact.ids),nodes=state.nodesByProject[impact.projectId];recordDomainHistory();
  state.nodesByProject[impact.projectId]=nodes.filter(n=>!ids.has(n.id));
  for(const node of state.nodesByProject[impact.projectId]){
    node.dependencies=node.dependencies.filter(id=>!ids.has(id));
    if(ids.has(node.groupRoot)){node.groupId=null;node.groupRoot=null;}
    if(node.cardPayload&&ids.has(node.cardPayload.targetGoalId))node.cardPayload.targetGoalId='';
    for(const item of node.cardPayload.improvementList||[])if(ids.has(item.derivedNodeId))delete item.derivedNodeId;
  }
  const navProj=state.navigation?.projects?.[impact.projectId];
  if(navProj&&Array.isArray(navProj.collapsedNodeIds))navProj.collapsedNodeIds=navProj.collapsedNodeIds.filter(cid=>!ids.has(cid));
  const store=window.PROJECT_CANVAS_STORE[impact.projectId]||(window.PROJECT_CANVAS_STORE[impact.projectId]={nodes:state.nodesByProject[impact.projectId],edges:[],cardsHtml:''});
  store.edges=(store.edges||[]).filter(e=>!ids.has(e.sourceId)&&!ids.has(e.targetId));
  const proj=state.projects.find(p=>p.id===impact.projectId);if(proj)syncProjectDerivedDates(proj,state.nodesByProject[impact.projectId]);
  cancelCanvasConnection();
  if(!store.edges.some(edge=>edge.id===currentActiveEdgeId)){closeRouteSettings();currentActiveEdgeId=null;}
  renderDomainCanvas(impact.projectId);saveCurrentProjectCanvasSnapshot();refreshDomainProjections();notifyIslandStateChanged();return true;
}
function installPlanningDeleteControl(){
  const button=document.querySelector('#tertiary-unified-topbar button[onclick^="handleTertiaryDeleteNode"]');
  if(button){button.dataset.planningNodeDeleteLauncher='true';button.setAttribute('onclick','openPlanningNodeDeletion()');button.title='删除选中的规划节点';}
}
const controlsRenderCanvas=renderDomainCanvas;
renderDomainCanvas=function(...args){const result=controlsRenderCanvas(...args);installPlanningDeleteControl();return result;};
