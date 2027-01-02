// Authoritative structured entities; HTML, calendar columns and cards are projections.
let activeDomainState = null;
let renderingDomain = false;
const domainTypeNames={goal:'🎯 目标分解',drill:'⚡ 攻坚实训',habit:'🌿 习惯践行',evaluate:'🏁 目标评估',review:'📝 评估复盘',custom:'⚙️ 自定义配置',text:'📄 简单文本'};

function migrateCanvasNodes(snapshot,project) {
  if(Array.isArray(snapshot.nodes))return snapshot.nodes.map(n=>domainNode(n,project));
  const holder=document.createElement('div');holder.innerHTML=snapshot.cardsHtml||'';
  return Array.from(holder.querySelectorAll('.tertiary-card')).map(card=>{
    const value=selector=>card.querySelector(selector)?.value||'';
    const type=card.dataset.archetype||(['goal','drill','habit','reflection','custom','text'].find(t=>card.className.includes('tertiary-'+t))||'text');
    const cfg={id:card.id,title:card.querySelector('.work-node-title')?.textContent||card.dataset.label||'历史节点',archetype:type,
      canvasPosition:{x:parseFloat(card.style.left)||80,y:parseFloat(card.style.top)||90},groupId:card.dataset.groupId,groupRoot:card.dataset.groupRoot,
      duration:value('[id^=drill-duration-select]')||0,evidenceType:type==='drill'?'photo':'none',description:card.querySelector('.work-node-body')?.textContent.trim()||'',
      deliverableType:value('[id^=goal-deliverable-type]')||'text',deadline:value('input[type=datetime-local]')||null,
      metrics:Array.from(card.querySelectorAll('.card-goal-metric-item')).map(row=>({name:row.querySelector('.goal-metric-name')?.value||'指标',val:row.querySelector('.goal-metric-val')?.value||''})),
      checklistItems:Array.from(card.querySelectorAll('.habit-checklist-input')).map(input=>input.value),
      improvements:Array.from(card.querySelectorAll('.reflection-improvement-input')).map(input=>input.value),
      isCheckinNode:['drill','habit','reflection'].includes(type)||(type==='custom'&&!card.textContent.includes('纯信息沉淀'))};
    if(type==='goal')cfg.evidenceType=cfg.deliverableType;
    const node=domainNode(cfg,project);const record=snapshot.executionRecords?.[node.id];if(record)node.executionRecords=[record];
    return node;
  });
}
function bootstrapDomainState(force=false) {
  if(!force&&activeDomainState===window.DOMAIN_STATE&&activeDomainState)return activeDomainState;
  const previous=window.DOMAIN_STATE||{};
  const state={schemaVersion:3,revision:previous.revision||0,storageRevision:previous.storageRevision||0,projects:window.GANTT_PROJECTS||[],nodesByProject:{},records:previous.records?.length?previous.records:(window.USER_PROFILE_STATE.checkinRecords||[]),events:previous.events||[],bounties:previous.bounties||[],family:previous.family||{childName:'',guardianNames:'',signedAt:null,clauses:[]},historyByProject:previous.historyByProject||{},viewports:previous.viewports||{planning:null,projects:{}},navigation:previous.navigation||{planning:{collapsed:true},projects:{}},drafts:previous.drafts||{},taskAliases:previous.taskAliases||{},inquiries:window.INQUIRY_POOL_STATE||[]};
  state.growth=normalizeGrowthState(previous.growth);
  state.management=normalizeManagement(previous.management);
  for(const project of state.projects){const snapshot=window.PROJECT_CANVAS_STORE[project.id]||{};state.nodesByProject[project.id]=migrateCanvasNodes(snapshot,project);snapshot.nodes=state.nodesByProject[project.id];window.PROJECT_CANVAS_STORE[project.id]=snapshot;if(state.nodesByProject[project.id].some(n=>n.nodeType!=='text'&&n.status!=='archived'))syncProjectDerivedDates(project,state.nodesByProject[project.id]);}
  if(window.BOUNTY_STATE&&!state.bounties.some(b=>b.id===window.BOUNTY_STATE.id))state.bounties.push(window.BOUNTY_STATE);
  if(window.BOUNTY_STATE)window.BOUNTY_STATE=state.bounties.find(b=>b.id===window.BOUNTY_STATE.id)||null;
  if((!window.BOUNTY_STATE||['redeemed','unmet'].includes(window.BOUNTY_STATE.status))&&state.bounties.length){
    const rank={achieved:0,accepted:1,published:2};
    const active=[...state.bounties].filter(b=>Object.prototype.hasOwnProperty.call(rank,b.status)).sort((a,b)=>rank[a.status]-rank[b.status]||String(b.acceptedDate||b.createdDate||'').localeCompare(String(a.acceptedDate||a.createdDate||'')))[0];
    if(active)window.BOUNTY_STATE=active;
  }
  for(const b of state.bounties){b.createdDate=b.createdDate||domainDate();b.endDate=b.endDate||domainShift(b.createdDate,Math.max(0,(b.days||7)-1));}
  for(const record of state.records){record.id=record.id||domainId('record');if(record.validated===undefined){record.validated=false;record.legacyUnverified=true;}}
  window.DOMAIN_STATE=state;activeDomainState=state;window.USER_PROFILE_STATE.checkinRecords=state.records;
  return state;
}
function getDomainState(){return bootstrapDomainState();}
function getDomainNode(id){for(const nodes of Object.values(getDomainState().nodesByProject)){const node=nodes.find(n=>n.id===id);if(node)return node;}return null;}
function appendNodeCheckinRecord(state,node,record){
  const edges=window.PROJECT_CANVAS_STORE[node.projectId]?.edges||[];
  const protection=projectNodeDeletionProtection(state,node.projectId,edges,record);
  record.protectedPredecessorIds=[...protection.keys()].filter(id=>id!==node.id);
  state.records.push(record);node.executionRecords.push(record.id);
}
function domainEvent(kind,sourceId,text,extra={}) {
  const today=ensureBusinessDate(),state=getDomainState();const event={id:domainId('event'),kind,sourceId,date:today,timestamp:new Date().toISOString(),text,...extra};state.events.push(event);
  window.NOTE_STATE.todayAutoLogs.unshift({id:event.id,time:new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}),text,sourceId,kind,projectId:extra.projectId||null,nodeId:extra.nodeId||null,recordId:extra.recordId||null,observationId:extra.observationId||null,focusId:extra.focusId||null,principleId:extra.principleId||null});
  const entry=window.NOTE_STATE.historyEntries?.find(e=>e.date===event.date);if(entry)entry.autoLogs=[...window.NOTE_STATE.todayAutoLogs];
  state.revision++;window.dispatchEvent(new CustomEvent('youth-island:domain-event',{detail:event}));notifyIslandStateChanged();return event;
}
ensureBusinessDate=function(){
  const today=domainDate(),note=window.NOTE_STATE,profile=window.USER_PROFILE_STATE;
  profile.checkinRecords=profile.checkinRecords||[];profile.violationRecords=profile.violationRecords||[];note.historyEntries=note.historyEntries||[];
  if(note.dateKey&&note.dateKey!==today){
    const editor=document.getElementById('note-journal-textarea');
    if(editor?.dataset.journalDate===note.dateKey)note.journalText=editor.value;
    const index=note.historyEntries.findIndex(e=>e.date===note.dateKey),old=index>=0?note.historyEntries[index]:null;
    const text=note.journalText??old?.text??'',mood=note.currentMood??null,energy=note.currentEnergy??null,media=note.mediaList||[],autoLogs=note.todayAutoLogs||[];
    const hasContent=Boolean(String(text).trim()||media.length||mood!=null||energy!=null||autoLogs.length);
    const sameSealed=old&&!old.draft&&JSON.stringify([old.text||'',old.mood??null,old.energy??null])===JSON.stringify([text,mood,energy]);
    if(sameSealed){
      old.autoLogs=autoLogs.length?autoLogs:(old.autoLogs||[]);
      if(media.length){
        const mergedMedia=[...(old.media||[])];
        for(const m of media)if(m&&!mergedMedia.some(x=>x.id===m.id||(m.path&&x.path===m.path)))mergedMedia.push(m);
        old.media=mergedMedia;
      }
    }else if(old||hasContent){
      const entry={...(old||{}),id:old?.id||'entry-'+note.dateKey,date:note.dateKey,text,mood,energy,autoLogs,media,draft:true,updatedAt:new Date().toISOString()};
      if(index>=0){entry.versions=[...(old.versions||[]),{...old,versions:undefined}];note.historyEntries.splice(index,1,entry);}else note.historyEntries.unshift(entry);
    }
    note.todayAutoLogs=[];note.todayFocusMinutes=0;note.journalText='';note.mediaList=[];
    note.currentMood=null;note.currentEnergy=null;
    if(editor&&(!editor.dataset.journalDate||editor.dataset.journalDate===note.dateKey)){
      editor.value='';editor.dataset.journalDate=today;
    }
    // Retain the old occurrence's draft; the expired execution becomes read-only.
    if(evidenceSession)saveExecutionDraft();
  }
  const changed=note.dateKey!==today;
  note.dateKey=today;profile.statsDate=today;GANTT_TODAY=today;
  if(changed&&typeof refreshGrowthJournalDate==='function')refreshGrowthJournalDate();
  if(changed)refreshExecutionDateAccess();
  return today;
};
appendDailyAutoLog=function(text,minutes){ensureBusinessDate();const event=domainEvent('activity',null,String(text));window.NOTE_STATE.todayFocusMinutes=(window.NOTE_STATE.todayFocusMinutes||0)+(Number(minutes)||0);return event;};

function domainNodeHtml(node, protection) { return renderPlanningNodeCard(node, protection.get(node.id)); }
function renderDomainCanvas(projectId) {
  const world=document.getElementById('tertiary-canvas-world');if(!world)return;
  const selectedId=world.dataset.projectId===projectId?world.querySelector('.tertiary-card.is-selected')?.id:null;
  const state=getDomainState(),edges=window.PROJECT_CANVAS_STORE[projectId]?.edges||[];
  const protection=projectNodeDeletionProtection(state,projectId,edges);
  world.querySelectorAll('.tertiary-card,.tertiary-node-card').forEach(c=>c.remove());
  for(const node of state.nodesByProject[projectId]||[]){world.insertAdjacentHTML('beforeend',domainNodeHtml(node,protection));}
  if(selectedId)document.getElementById(selectedId)?.classList.add('is-selected');
  world.dataset.projectId=projectId||'';window.currentTertiaryProjId=projectId||null;
  window.TERTIARY_EDGES=edges;bindTertiaryCardsDrag();renderTertiaryEdges();updateTertiaryNodeCountBadge();
}
saveCurrentProjectCanvasSnapshot=function(){
  const id=window.currentTertiaryProjId,world=document.getElementById('tertiary-canvas-world'),state=getDomainState();
  if(!id||world?.dataset.projectId!==id||!state.projects.some(p=>p.id===id))return;
  for(const node of state.nodesByProject[id]||[]){const card=document.getElementById(node.id);if(card&&world.contains(card))node.canvasPosition={x:parseFloat(card.style.left)||0,y:parseFloat(card.style.top)||0};}
  const existing=window.PROJECT_CANVAS_STORE[id]||{},edges=window.TERTIARY_EDGES||[],nodes=state.nodesByProject[id]||[];
  const protection=projectNodeDeletionProtection(state,id,edges);
  window.PROJECT_CANVAS_STORE[id]={...existing,nodes,edges,cardsHtml:nodes.map(node=>domainNodeHtml(node,protection)).join('\n')};
  refreshPlanningNodeDeleteControls(id,protection);
};
enterTertiaryWorkspace=function(id){const project=getDomainState().projects.find(p=>p.id===id);if(!project){showIslandToast('请先选择有效项目');return false;}saveCurrentProjectCanvasSnapshot();currentWsPavilion=project.pavilion;currentWsSubView='gantt';renderDomainCanvas(id);document.getElementById('tertiary-crumb-leaf').textContent=project.title;switchMainSection('tertiary');initTertiaryWorkspace();return true;};
function recordDomainHistory(){const id=window.currentTertiaryProjId;if(!id)return;const state=getDomainState();saveCurrentProjectCanvasSnapshot();const history=state.historyByProject[id]||(state.historyByProject[id]={undo:[],redo:[]});history.undo.push(JSON.parse(JSON.stringify({nodes:state.nodesByProject[id],edges:window.PROJECT_CANVAS_STORE[id]?.edges||[]})));if(history.undo.length>30)history.undo.shift();history.redo=[];}
pushTertiaryHistory=recordDomainHistory;
function restoreDomainHistory(from,to){
  const id=window.currentTertiaryProjId,state=getDomainState(),history=state.historyByProject[id];
  if(!history?.[from].length)return false;
  const current=state.nodesByProject[id]||[], next=history[from].at(-1);
  const retained=new Set(next.nodes.map(node=>node.id));
  const protection=projectNodeDeletionProtection(state,id,window.PROJECT_CANVAS_STORE[id]?.edges||[]);
  if(current.some(node=>!retained.has(node.id)&&protection.has(node.id))){
    showIslandToast('这次操作会移除受打卡记录保护的节点，无法继续。');return false;
  }
  history[to].push(JSON.parse(JSON.stringify({nodes:current,edges:window.TERTIARY_EDGES||[]})));
  history[from].pop();state.nodesByProject[id]=next.nodes;
  const currentById=new Map(current.map(node=>[node.id,node]));
  for(const node of next.nodes){
    node.executionRecords=[...new Set([...(node.executionRecords||[]),...(currentById.get(node.id)?.executionRecords||[]),
      ...state.records.filter(record=>record.nodeId===node.id).map(record=>record.id)])];
    if(state.records.some(record=>record.nodeId===node.id&&record.validated===true))node.status='completed';
  }
  const project=state.projects.find(p=>p.id===id);if(project)syncProjectDerivedDates(project,next.nodes);
  window.PROJECT_CANVAS_STORE[id]={...window.PROJECT_CANVAS_STORE[id],nodes:next.nodes,edges:next.edges};
  renderDomainCanvas(id);refreshDomainProjections();notifyIslandStateChanged();return true;
}
handleTertiaryUndo=()=>restoreDomainHistory('undo','redo');handleTertiaryRedo=()=>restoreDomainHistory('redo','undo');
function updateDomainNode(id,key,value){const node=getDomainNode(id);if(!node)return;const project=getDomainState().projects.find(p=>p.id===node.projectId);
  if(key==='title'&&(value.trim().length<2||value.trim().length>30)){showIslandToast('节点标题须为2～30字');renderDomainCanvas(node.projectId);return;}
  if(key==='plannedDate'&&!domainValidDate(value)){showIslandToast('请选择有效的计划日期');renderDomainCanvas(node.projectId);return;}
  if(key==='endDate'&&(!domainValidDate(value)||(domainValidDate(node.plannedDate)&&value<node.plannedDate))){showIslandToast('结束日期须有效且不能早于开始日期');renderDomainCanvas(node.projectId);return;}
  if(key==='plannedMinutes'&&(!Number.isFinite(Number(value))||Number(value)<0||Number(value)>120)){showIslandToast('时长为0～120分钟');return;}
  recordDomainHistory();
  if(['title','frequency','plannedDate','endDate','isCheckinNode'].includes(key)){
    node[key]=key==='frequency'&&node.nodeType==='evaluate'?'once':value;
    if(key==='frequency'){
      if(node.frequency==='once')node.endDate='';
      else if(!domainValidDate(node.endDate)||(domainValidDate(node.plannedDate)&&node.endDate<node.plannedDate))node.endDate=domainShift(node.plannedDate||domainDate(),6);
    }else if(key==='plannedDate'&&node.frequency!=='once'){
      if(!domainValidDate(node.endDate)||node.endDate<value)node.endDate=domainShift(value,6);
    }else if(key==='isCheckinNode'&&!value){
      const projNodes=getDomainState().nodesByProject[node.projectId]||[];
      const affected=[];
      for(const other of projNodes){
        if(other.id!==node.id&&Array.isArray(other.dependencies)&&other.dependencies.includes(node.id)){
          other.dependencies=other.dependencies.filter(depId=>depId!==node.id);
          affected.push(other.title);
        }
      }
      if(affected.length){
        const edges=(window.TERTIARY_EDGES||window.PROJECT_CANVAS_STORE[node.projectId]?.edges||[]).filter(e=>!(e.sourceId===node.id&&['前置','依赖','阻塞'].includes(e.type)));
        window.TERTIARY_EDGES=edges;
        if(window.PROJECT_CANVAS_STORE[node.projectId])window.PROJECT_CANVAS_STORE[node.projectId].edges=edges;
        showIslandToast('已自动解除下游节点的前置依赖：'+affected.join('、'));
      }
    }
  }else{
    node.cardPayload[key]=key==='plannedMinutes'?Number(value):value;
    if(key==='targetGoalId'&&node.nodeType==='evaluate')node.cardPayload.inheritGoalMetrics=Boolean(value);
  }
  node.updatedAt=new Date().toISOString();
  if(project)syncProjectDerivedDates(project,getDomainState().nodesByProject[node.projectId]||[]);
  if(['frequency','plannedDate','endDate','isCheckinNode'].includes(key)&&window.currentTertiaryProjId===node.projectId)renderDomainCanvas(node.projectId);
  else refreshPlanningCardSummary(id);
  saveCurrentProjectCanvasSnapshot();refreshDomainProjections();notifyIslandStateChanged();
}
function domainDependencyCycle(node,dependencies){
  const nodes=getDomainState().nodesByProject[node.projectId];
  const reaches=(cursor,target,seen=new Set())=>{if(cursor===target)return true;if(seen.has(cursor))return false;seen.add(cursor);return (nodes.find(n=>n.id===cursor)?.dependencies||[]).some(next=>reaches(next,target,seen));};
  return dependencies.some(dep=>!nodes.some(n=>n.id===dep&&n.isCheckinNode)||reaches(dep,node.id));
}
function updateDomainDependencies(id,select){
  const node=getDomainNode(id),dependencies=Array.from(select.selectedOptions).map(o=>o.value);if(!node)return false;
  if(domainDependencyCycle(node,dependencies)){showIslandToast('前置须为同项目可执行节点，且不能形成循环');renderDomainCanvas(node.projectId);return false;}
  recordDomainHistory();node.dependencies=dependencies;
  const edges=(window.TERTIARY_EDGES||[]).filter(e=>e.targetId!==id||!['前置','依赖','阻塞'].includes(e.type));
  for(const sourceId of dependencies)edges.push({id:domainId('edge'),sourceId,targetId:id,type:'前置',label:'前置完成'});
  window.TERTIARY_EDGES=edges;saveCurrentProjectCanvasSnapshot();renderTertiaryEdges();refreshDomainProjections();notifyIslandStateChanged();return true;
}
const domainOldConnect=startOrFinishConnecting;
startOrFinishConnecting=function(id,event){const before=(window.TERTIARY_EDGES||[]).length;if(connectingSourceCardId&&connectingSourceCardId!==id)recordDomainHistory();domainOldConnect(id,event);if((window.TERTIARY_EDGES||[]).length!==before){saveCurrentProjectCanvasSnapshot();notifyIslandStateChanged();}};
handleEdgeTypeSelect=function(type){
  const edge=(window.TERTIARY_EDGES||[]).find(e=>e.id===currentActiveEdgeId);if(!edge)return false;
  const target=getDomainNode(edge.targetId),isDependency=['前置','依赖','阻塞'].includes(type),wasDependency=['前置','依赖','阻塞'].includes(edge.type);
  if(!target)return false;
  const remaining=target.dependencies.filter(id=>id!==edge.sourceId);
  if(isDependency&&domainDependencyCycle(target,[...remaining,edge.sourceId])){showIslandToast('前置须为同项目可执行节点，且不能形成循环');document.getElementById('edge-type-select').value=edge.type;return false;}
  recordDomainHistory();edge.type=type;edge.label=type==='none'?'':type;
  if(isDependency)target.dependencies=[...new Set([...remaining,edge.sourceId])];
  else if(wasDependency&&!window.TERTIARY_EDGES.some(e=>e.id!==edge.id&&e.sourceId===edge.sourceId&&e.targetId===edge.targetId&&['前置','依赖','阻塞'].includes(e.type)))target.dependencies=remaining;
  saveCurrentProjectCanvasSnapshot();renderTertiaryEdges();refreshDomainProjections();notifyIslandStateChanged();return true;
};
handleDeleteActiveEdge=function(){
  const edge=(window.TERTIARY_EDGES||[]).find(e=>e.id===currentActiveEdgeId);if(!edge)return false;recordDomainHistory();
  window.TERTIARY_EDGES=window.TERTIARY_EDGES.filter(e=>e.id!==edge.id);const target=getDomainNode(edge.targetId);
  if(target&&['前置','依赖','阻塞'].includes(edge.type)&&!window.TERTIARY_EDGES.some(e=>e.sourceId===edge.sourceId&&e.targetId===edge.targetId&&['前置','依赖','阻塞'].includes(e.type)))target.dependencies=target.dependencies.filter(id=>id!==edge.sourceId);
  document.getElementById('tertiary-edge-popover')?.classList.add('is-hidden');saveCurrentProjectCanvasSnapshot();renderTertiaryEdges();refreshDomainProjections();notifyIslandStateChanged();return true;
};
function editDomainList(id,key,selectedIndicatorId=''){
  const node=getDomainNode(id),allowed=['metrics','checklist','improvementList','customFieldsSchema'];
  if(!node||!allowed.includes(key))return false;
  const list=node.cardPayload[key]||[];
  document.getElementById('domain-list-editor')?.remove();
  const modal=document.createElement('div');modal.className='domain-modal';modal.id='domain-list-editor';
  modal.innerHTML='<div class="note-card-box"><h3>编辑'+({metrics:'通关指标',checklist:'防守清单',improvementList:'提升行动',customFieldsSchema:'填报项目'}[key])+'</h3><div id="domain-list-rows"></div><button class="ui-btn" id="domain-list-add">'+(key==='metrics'?'➕ 增加指标':'➕ 增加一项')+'</button><div id="domain-list-error" role="alert"></div><button class="ui-btn primary" id="domain-list-save">保存</button><button class="ui-btn" onclick="document.getElementById(\'domain-list-editor\').remove()">取消</button></div>';
  (document.querySelector('.youth-island-plugin-root')||document.body).appendChild(modal);
  const rows=modal.querySelector('#domain-list-rows');
  const add=item=>{
    const row=document.createElement('div');row.className='domain-list-row';row.dataset.id=item.id||domainId('item');row.dataset.key=item.key||domainId('field');
    const flag=key==='improvementList'?'isChecked':'required';
    row.innerHTML='<input class="domain-item-label" placeholder="名称或具体行动">'+(key==='metrics'?'<input class="domain-item-target" placeholder="目标值或文字验收标准">':'')+(key==='customFieldsSchema'?'<select class="domain-item-type"><option value="text">文字</option><option value="number">数字</option><option value="boolean">是/否</option><option value="date">日期</option></select>':'')+(key!=='metrics'?'<label><input class="domain-item-required" type="checkbox">'+(key==='improvementList'?'参与后续派生':key==='customFieldsSchema'?'必填':'必需')+'</label>':'')+'<button type="button" class="ui-btn domain-list-remove">移除</button>';
    if(key==='metrics')row.insertAdjacentHTML('afterbegin',indicatorMetricEditor(item,'edit'));
    row.querySelector('.domain-item-label').value=item.name||item.title||item.actionItem||item.label||'';
    if(key==='metrics')row.querySelector('.domain-item-target').value=item.targetValue||'';
    if(key==='customFieldsSchema')row.querySelector('select').value=item.type||'text';
    const checkbox=row.querySelector('input[type=checkbox]');if(checkbox)checkbox.checked=item[flag]!==false;
    row.querySelector('.domain-list-remove').onclick=()=>row.remove();rows.appendChild(row);
    const select=row.querySelector('[data-indicator-choice]');
    if(select?.value)applyIndicatorChoice(select);
    if(selectedIndicatorId&&item.indicatorId===selectedIndicatorId)row.querySelector('.domain-item-target').focus();
  };
  const items=selectedIndicatorId&&!list.some(item=>item.indicatorId===selectedIndicatorId)?[...list,{indicatorId:selectedIndicatorId}]:list;
  (items.length?items:[{}]).forEach(add);modal.querySelector('#domain-list-add').onclick=()=>add({});
  modal.querySelector('#domain-list-save').onclick=()=>{
    if(!planningWriteAllowed())return;
    if(getDomainNode(id)!==node){modal.querySelector('#domain-list-error').textContent='节点已更新，请关闭并重新打开编辑器。';return;}
    if(!planningNodeEditable(id))return;
    const parsed=Array.from(rows.children).map(row=>{
      const label=row.querySelector('.domain-item-label').value.trim(),id=row.dataset.id,indicatorId=row.querySelector('[data-indicator-choice]')?.value||'';if(!label&&!indicatorId)return null;
      const old=list.find(item=>item.id===id)||{};
      if(key==='metrics')return {...old,id,indicatorId,name:label,targetValue:row.querySelector('.domain-item-target').value.trim()};
      const checked=row.querySelector('input[type=checkbox]').checked;
      if(key==='customFieldsSchema')return {key:row.dataset.key,label,type:row.querySelector('select').value,required:checked};
      return key==='checklist'?{...old,id,title:label,required:checked}:{...old,id,actionItem:label,isChecked:checked};
    }).filter(Boolean);
    if(key==='metrics'){
      const error=prepareIndicatorMetrics(parsed);
      if(error){modal.querySelector('#domain-list-error').textContent=error;return;}
    }
    if(!parsed.length||key==='metrics'&&parsed.some(item=>!item.targetValue)){modal.querySelector('#domain-list-error').textContent='请至少填写一项，指标必须同时填写目标。';return;}
    recordDomainHistory();node.cardPayload[key]=parsed;renderDomainCanvas(node.projectId);saveCurrentProjectCanvasSnapshot();refreshDomainProjections();modal.remove();notifyIslandStateChanged();
  };
  return true;
}

function openDomainEditor(title,text,onSave){document.getElementById('domain-editor')?.remove();const modal=document.createElement('div');modal.id='domain-editor';modal.className='domain-modal';modal.innerHTML='<div class="note-card-box"><h3>'+escapeIslandText(title)+'</h3><textarea id="domain-editor-text" style="width:100%;min-height:240px;"></textarea><div id="domain-editor-error" role="alert"></div><button class="ui-btn primary" id="domain-editor-save">保存</button><button class="ui-btn" onclick="document.getElementById(\'domain-editor\').remove()">取消</button></div>';document.querySelector('.youth-island-plugin-root')?.appendChild(modal)||document.body.appendChild(modal);modal.querySelector('textarea').value=text;modal.querySelector('#domain-editor-save').onclick=()=>{try{onSave(modal.querySelector('textarea').value);modal.remove();notifyIslandStateChanged();}catch(error){modal.querySelector('#domain-editor-error').textContent=error.message;}};}
createTertiaryCustomPlanningCard=function(config){const state=getDomainState(),project=state.projects.find(p=>p.id===window.currentTertiaryProjId);if(!project){showIslandToast('请先选择项目再新增节点');return null;}recordDomainHistory();const nodes=state.nodesByProject[project.id]||(state.nodesByProject[project.id]=[]);const node=domainNode({...config,plannedDate:config.plannedDate||domainDefaultNodeDate(project)},project);node.canvasPosition=config.canvasPosition||{x:80+(nodes.length%3)*400,y:90+Math.floor(nodes.length/3)*440};nodes.push(node);if(node.dependencies.length){const store=window.PROJECT_CANVAS_STORE[project.id]||(window.PROJECT_CANVAS_STORE[project.id]={nodes,edges:[],cardsHtml:''});store.edges=Array.isArray(store.edges)?store.edges:[];for(const sourceId of node.dependencies){if(!store.edges.some(e=>e.sourceId===sourceId&&e.targetId===node.id&&['前置','依赖','阻塞'].includes(e.type)))store.edges.push({id:domainId('edge'),sourceId,targetId:node.id,type:'前置',label:'前置完成'});}window.TERTIARY_EDGES=store.edges;}syncProjectDerivedDates(project,nodes);renderDomainCanvas(project.id);saveCurrentProjectCanvasSnapshot();refreshDomainProjections();domainEvent('node.created',node.id,'新增规划节点《'+node.title+'》',{projectId:project.id});return document.getElementById(node.id);};
buildStarterCanvasForProject=function(project){const today=domainDate();const a=domainNode({id:'projnode-'+project.id+'-1',archetype:'goal',title:project.title+' · 阶段验收',plannedDate:today,isCheckinNode:false,evidenceType:'text'},project),b=domainNode({id:'projnode-'+project.id+'-2',archetype:'drill',title:project.title+' · 实训',plannedDate:today,duration:20,evidenceType:'photo'},project),c=domainNode({id:'projnode-'+project.id+'-3',archetype:'review',title:project.title+' · 复盘',plannedDate:today,dependencies:[b.id],evidenceType:'text'},project);a.canvasPosition={x:80,y:90};b.canvasPosition={x:480,y:90};c.canvasPosition={x:880,y:90};return {nodes:[a,b,c],edges:[{id:domainId('edge'),sourceId:b.id,targetId:c.id,label:'前置完成',type:'前置'}],cardsHtml:''};};
handleTertiaryDeleteNode=function(id,scope='node'){return deletePlanningNode(id,scope);};

computeProjectProgressAndStatus=function(project){const state=getDomainState(),result=projectState(project,state.nodesByProject[project.id]||[],state.records,domainDate());Object.assign(project,{progressPercent:result.progress,completedNodesCount:result.completedNodesCount,totalNodesCount:result.totalNodesCount});return {...result,totalDays:result.totalNodesCount,completedCount:result.completedNodesCount};};
const domainOldOpenProject=openAddProjectModal;
function arrangeProjectEntry(){
  const title=document.getElementById('input-proj-title'),description=document.getElementById('input-proj-desc');
  const modal=title?.closest('#add-project-modal');
  if(!modal)return;
  const simple=isChildSimpleMode(),editing=Boolean(modal.querySelector('#input-proj-edit-id').value);
  modal.querySelector('#proj-modal-main-title').textContent=editing?'修改项目':'新建项目';
  modal.querySelector('#proj-modal-sub-title').textContent='先给项目起个名字，具体日期在脑图里安排。';
  title.maxLength=30;title.placeholder='例如：练习分数计算';
  const titleBlock=title.closest('.form-group-block'),category=modal.querySelector('#proj-category-picker').closest('.form-group-block');
  const descBlock=description.closest('.form-group-block');
  titleBlock.querySelector('label').textContent='项目名称（2～30字）';
  descBlock.querySelector('label').textContent='项目说明（选填）';
  description.placeholder='例如：先练通分，再做几道错题';
  let extra=modal.querySelector('.project-entry-options');
  if(!extra){
    extra=document.createElement('details');extra.className='child-input-details project-entry-options';
    const summary=document.createElement('summary');extra.append(summary);
    titleBlock.after(extra);
    extra.append(category,descBlock,modal.querySelector('#proj-auto-cycle-box'),modal.querySelector('.proj-status-preview-box'));
  }
  extra.firstElementChild.textContent='改分类或写说明 · '+selectedNewProjCategory;
  extra.open=!simple||Boolean(editing&&description.value.trim());
}
openAddProjectModal=function(){domainOldOpenProject();handleProjDateChange();arrangeProjectEntry();};
const domainOldEditProject=openEditProjectModal;
openEditProjectModal=function(...args){const result=domainOldEditProject(...args);arrangeProjectEntry();return result;};
const domainOldSelectProjectCategory=selectProjCategory;
selectProjCategory=function(...args){const result=domainOldSelectProjectCategory(...args),summary=document.querySelector('.project-entry-options > summary');if(summary)summary.textContent='改分类或写说明 · '+selectedNewProjCategory;return result;};
const domainOldConfirmProject=confirmAddNewProject;
confirmAddNewProject=function(){const title=document.getElementById('input-proj-title')?.value.trim();if(!title||title.length<2||title.length>30){showIslandToast('请填写2～30字项目标题');return false;}const editId=document.getElementById('input-proj-edit-id')?.value;const idBefore=new Set(window.GANTT_PROJECTS.map(p=>p.id)),logsBefore=window.NOTE_STATE.todayAutoLogs?.length||0;domainOldConfirmProject();const state=getDomainState(),project=window.GANTT_PROJECTS.find(p=>p.id===editId)||window.GANTT_PROJECTS.find(p=>!idBefore.has(p.id));if(!project)return false;if(!editId&&/^proj_\d+$/.test(project.id)){const oldId=project.id,newId=domainId('project');project.id=newId;if(window.PROJECT_CANVAS_STORE[oldId]){window.PROJECT_CANVAS_STORE[newId]=window.PROJECT_CANVAS_STORE[oldId];delete window.PROJECT_CANVAS_STORE[oldId];}}const custom=Object.entries(PAVILION_META).find(([key,meta])=>key.startsWith('custom-')&&meta.cat===selectedNewProjCategory);if(custom)project.pavilion=custom[0];if(!state.nodesByProject[project.id])state.nodesByProject[project.id]=migrateCanvasNodes(window.PROJECT_CANVAS_STORE[project.id]||{},project);for(const node of state.nodesByProject[project.id]){node.projectId=project.id;node.pavilionId=project.pavilion;}syncProjectDerivedDates(project,state.nodesByProject[project.id]);window.PROJECT_CANVAS_STORE[project.id]={...(window.PROJECT_CANVAS_STORE[project.id]||{}),nodes:state.nodesByProject[project.id],edges:window.PROJECT_CANVAS_STORE[project.id]?.edges||[]};if((window.NOTE_STATE.todayAutoLogs?.length||0)>logsBefore)window.NOTE_STATE.todayAutoLogs.splice(0,(window.NOTE_STATE.todayAutoLogs.length-logsBefore));refreshDomainProjections();if(typeof renderGanttChart==='function')renderGanttChart();if(typeof updatePavilionBadges==='function')updatePavilionBadges();domainEvent(editId?'project.updated':'project.created',project.id,project.title,{projectId:project.id});return true;};
toggleProjectArchive=function(id){const project=getDomainState().projects.find(p=>p.id===id);if(!project)return false;if(!project.isArchived&&!computeProjectProgressAndStatus(project).complete){showIslandToast('只有全部执行节点完成后才可归档；未完成任务请先调整规划');return false;}project.isArchived=!project.isArchived;project.archivedAt=project.isArchived?new Date().toISOString():null;refreshDomainProjections();renderGanttChart();domainEvent('project.archived',id,project.isArchived?'归档项目《'+project.title+'》':'恢复项目《'+project.title+'》');return true;};

function domainTasks(){const state=getDomainState();state.instances=scheduleDomain(state);return state.instances;}
function domainTodayTasks(tasks=domainTasks(),today=domainDate()){return tasks.filter(t=>t.date===today);}
function resolveDomainTask(key){const state=getDomainState(),tasks=domainTasks(),task=tasks.find(t=>t.id===key||t.id===state.taskAliases[key])||tasks.find(t=>t.nodeId===key&&t.date===domainDate())||tasks.find(t=>t.nodeId===key||(t.bountyId&&('bounty-'+t.bountyId)===key));if(task)return task;const records=state.records.filter(r=>r.id===key||r.taskInstanceId===key);const record=records.find(r=>r.validated===true)||records[records.length-1];return record?domainRecordTask(record):null;}
syncNewNodeToHomeExecution=function(cfg){if(!cfg?.id)return;const state=getDomainState();let node=getDomainNode(cfg.sourceNodeId||cfg.id),project=state.projects.find(p=>p.id===(cfg.projectId||window.currentTertiaryProjId));if(!node&&project&&!cfg.id.startsWith('bounty-')){node=domainNode({id:cfg.id,title:cfg.title,description:cfg.desc,archetype:cfg.nodeType||'drill',plannedDate:cfg.plannedDate||domainDefaultNodeDate(project),duration:cfg.duration||0,evidenceType:cfg.evidenceType||'text',dependencies:cfg.dependencies||[]},project);state.nodesByProject[project.id].push(node);syncProjectDerivedDates(project,state.nodesByProject[project.id]);}if(node)state.taskAliases[cfg.id]=taskInstanceId(node.id,domainDate());refreshDomainProjections();notifyIslandStateChanged();};
function taskForCalendar(task){
  const state=getDomainState(),record=state.records.find(r=>r.id===task.recordId),node=getDomainNode(task.nodeId),standard=record?record.sourceSnapshot?.cardPayload:node?.cardPayload,meta=PAVILION_META[task.pavilionId]||{name:task.pavilionId,icon:'🎯'};
  const status=task.status==='completed'&&task.nodeType==='evaluate'&&record?(record.goalAchieved===false||record.outcome==='unmet'?'已评估·未达成':'已评估·已达成'):({blocked:'前置未完成',ready:'就绪',scheduled:'未到期',completed:'已完成',overdue:'已过期·不可补卡',attempted:'已留下尝试'}[task.status]);
  return {id:task.id,taskInstanceId:task.id,sourceNodeId:task.nodeId,projectId:task.projectId,pavilion:meta.name,pavilionBadge:meta.icon+' '+meta.name,title:task.title,status:task.status==='completed'?'done':task.status==='overdue'?'overdue':'pending',duration:record?Math.round((record.focusSeconds||0)/60)+' 分钟':(standard?.plannedMinutes||0)+' 分钟',time:'计划 '+task.date+(record?'；实际交付 '+record.date:''),instruction:(standard?.description||'')+'（'+status+'）',evidence:record?.media?.map(m=>m.path).join('\n')||record?.reflection||'',reflection:record?.reflection||'',domainStatus:task.status};
}
getRecordsForDate=function(date){return domainCalendarTasks(getDomainState(),date).map(taskForCalendar);};
syncWeekBoardToRealDate=function(){const monday=calMondayOf(new Date());for(let i=0;i<7;i++){const d=new Date(monday);d.setDate(d.getDate()+i);Object.assign(WEEK_BOARD_DATA[i],{dateKey:domainDate(d),dayIndex:i,dateStr:calPad2(d.getMonth()+1)+'/'+calPad2(d.getDate()),isToday:domainDate(d)===domainDate(),dayName:CAL_WEEK_NAMES[i],tasks:getRecordsForDate(domainDate(d))});}};
function refreshDomainProjections(){
  if(renderingDomain)return;renderingDomain=true;
  try{
    const today=ensureBusinessDate(),tasks=domainTasks();
    renderHomeExecutionQueue(tasks,today);
    syncWeekBoardToRealDate();renderWeekBoard(window.currentWeekFilter||'all');renderMonthCalendar();renderHomeSemesterGoalsBanner();recalcAndRenderGlobalHUD();
  }finally{renderingDomain=false;}
}
refreshBusinessMetrics=function(){const today=ensureBusinessDate(),state=getDomainState(),tasks=domainTodayTasks(domainTasks(),today),st=window.USER_PROFILE_STATE;const owed=tasks.filter(t=>t.status!=='blocked'&&t.status!=='scheduled');const planned=owed.filter(t=>!t.contract),contracts=owed.filter(t=>t.contract),done=list=>list.filter(t=>t.status==='completed').length;st.completedTodayCount=done(owed);st.totalTodayCount=owed.length;st.continuousDays=computeStreak(state.records.filter(r=>r.validated===true).map(r=>r.date),st.violationRecords.map(r=>(r.date||r.time||'').slice(0,10)),st.approvedFreezeDays||[],today);st.streakDays=st.continuousDays;st.maxContinuousDays=Math.max(st.maxContinuousDays||0,st.continuousDays);st.fulfillmentRate=fulfillmentRate(done(planned),planned.length,done(contracts),contracts.length,st.violationCount||0);st.totalFocusMinutes=Math.round((state.records.filter(r=>r.validated===true).reduce((sum,r)=>sum+(r.focusSeconds||0),0)+standaloneFocusSeconds(state))/60);window.NOTE_STATE.todayFocusMinutes=(state.records.filter(r=>r.date===today&&r.validated===true).reduce((sum,r)=>sum+(r.focusSeconds||0),0)+standaloneFocusSeconds(state,today))/60;return st.fulfillmentRate;};
computeCurrentFulfillmentRate=refreshBusinessMetrics;
restoreBusinessViews=function(){bootstrapDomainState(true);const state=getDomainState();for(const project of state.projects)window.PROJECT_CANVAS_STORE[project.id].nodes=state.nodesByProject[project.id];if(state.projects.some(p=>p.id===window.currentTertiaryProjId))renderDomainCanvas(window.currentTertiaryProjId);else{document.getElementById('tertiary-canvas-world')?.querySelectorAll('.tertiary-card').forEach(c=>c.remove());window.currentTertiaryProjId=null;}refreshDomainProjections();};
