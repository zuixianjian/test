// Planning maintenance is separate from recorded effort and individual acceptance.
let batchScheduleSession=null,batchProjectSession=null;
function managementData(){return getDomainState().management;}
function openSaveNodeTemplate(){
  if(!nodeCreatorSession)return false;captureNodeCreatorDraft();
  growthDialog('node-template-save-dialog','保存规划模板',growthInput('node-template-name','模板名称',nodeCreatorSession.drafts[nodeCreatorSession.type].title||'我的'+domainTypeNames[nodeCreatorSession.type]+'模板','text')+'<p>复用卡片类型和规划标准。新节点有自己的ID、日期和记录，不带入已完成状态、执行附件或成果。</p><p id="node-template-error" role="alert"></p>'+growthAction('保存模板','saveNodeTemplate()'));return true;
}
function saveNodeTemplate(){
  if(!nodeCreatorSession)return false;captureNodeCreatorDraft();const name=document.getElementById('node-template-name').value.trim(),data=managementData();
  const fail=text=>{document.getElementById('node-template-error').textContent=text;return false;};
  if(!name||name.length>40)return fail('请填写1～40字的模板名称');if(data.templates.some(t=>t.name===name))return fail('已有同名模板，请换一个名称');
  let plan;try{plan=reusableNodePlan(nodeCreatorSession.type,nodeCreatorSession.drafts[nodeCreatorSession.type]);}catch(error){return fail(error.message);}
  const template={id:domainId('template'),name,createdAt:new Date().toISOString(),plan};data.templates.push(template);closeGrowthDialog('node-template-save-dialog');domainEvent('template.saved',template.id,'保存规划模板《'+name+'》');showIslandToast('模板已保存，可以在其他项目中使用。');return template;
}
function openNodeTemplateLibrary(){
  if(!nodeCreatorSession)return false;captureNodeCreatorDraft();
  const data=managementData();growthDialog('node-template-library','我的规划模板','<p>应用后仍可修改，当前已输入的节点名称会保留。计划日使用当前项目的默认日期，前置关系需要重新选择。</p><p id="node-template-library-error" role="alert"></p>'+data.templates.map(t=>'<article class="growth-story-card"><h3>'+escapeIslandText(t.name)+'</h3><p>'+escapeIslandText(domainTypeNames[t.plan.nodeType]||t.plan.nodeType)+'</p>'+growthAction('使用这个模板','applyNodeTemplate('+JSON.stringify(t.id)+')')+growthAction('删除模板','confirmDeleteNodeTemplate('+JSON.stringify(t.id)+')',true)+'</article>').join('')+(!data.templates.length?'<p>还没有模板，可以先把当前规划设置存为模板。</p>':'')+(data.lastDeletedTemplate?growthAction('撤销刚才的模板删除','undoDeletedNodeTemplate()',true):''));return true;
}
function applyNodeTemplate(id){
  const session=nodeCreatorSession,template=managementData().templates.find(t=>t.id===id),project=getDomainState().projects.find(p=>p.id===session?.projectId);if(!session||!template||!project)return false;
  captureNodeCreatorDraft();const title=session.drafts[session.type]?.title||'';
  let draft;try{draft=instantiateNodePlan(template.plan,project);}catch(error){document.getElementById('node-template-library-error').textContent=error.message;return false;}
  session.type=template.plan.nodeType;nodeCreatorPreferredType=session.type;session.drafts[session.type]={...draft,title};renderNodeCreatorCard();closeGrowthDialog('node-template-library');document.querySelector('[data-creator-field="title"]')?.focus();return true;
}
function confirmDeleteNodeTemplate(id){const t=managementData().templates.find(t=>t.id===id);if(!t)return;growthDialog('node-template-delete','删除这个模板？','<p>'+escapeIslandText(t.name)+'。已创建的节点和记录会保留。</p>'+growthAction('确认删除模板','deleteNodeTemplate('+JSON.stringify(id)+')',false,true));}
function deleteNodeTemplate(id){const data=managementData(),template=data.templates.find(t=>t.id===id);if(!template)return false;data.lastDeletedTemplate=template;data.templates=data.templates.filter(t=>t.id!==id);closeGrowthDialog('node-template-delete');domainEvent('template.deleted',id,'删除一个规划模板');openNodeTemplateLibrary();return true;}
function undoDeletedNodeTemplate(){const data=managementData(),template=data.lastDeletedTemplate;if(!template||data.templates.some(t=>t.name===template.name||t.id===template.id))return false;data.templates.push(template);delete data.lastDeletedTemplate;notifyIslandStateChanged();openNodeTemplateLibrary();return true;}
function batchSelectionLabel(id,title,action,checked=false,attribute=''){
  return '<label class="batch-select-row"><input type="checkbox" '+attribute+' value="'+escapeIslandText(id)+'"'+(checked?' checked':'')+' onchange="'+escapeIslandText(action)+'"><span>'+title+'</span></label>';
}
function openBatchScheduleManager(){
  if(!planningWriteAllowed())return false;const project=getDomainState().projects.find(p=>p.id===window.currentTertiaryProjId);if(!project)return false;
  batchScheduleSession={projectId:project.id,selected:new Set(),preview:null};
  const allCheckinNodes=(getDomainState().nodesByProject[project.id]||[]).filter(n=>n.isCheckinNode&&n.status!=='archived');
  const nodes=allCheckinNodes.filter(n=>!(typeof isNodeCheckinLocked==='function'&&isNodeCheckinLocked(n)));
  const lockedCount=allCheckinNodes.length-nodes.length;
  growthDialog('batch-schedule-dialog','批量调整未来计划','<p>'+escapeIslandText(project.title)+' · '+project.startDate+' ～ '+project.endDate+'</p><p>先选择节点，再预览影响。已有真实记录的日期保留原计划，不能批量标为已完成。'+(lockedCount?'（已自动隐藏 '+lockedCount+' 个已完成打卡并锁定的节点）':'')+'</p><div class="batch-select-tools">'+growthAction('选择下列全部节点','selectAllBatchSchedule(true)',true)+growthAction('取消选择','selectAllBatchSchedule(false)',true)+'<span id="batch-schedule-count" aria-live="polite">已选0项</span></div><div class="batch-object-list">'+(nodes.map(n=>batchSelectionLabel(n.id,'<strong>'+escapeIslandText(n.title)+'</strong><small>'+escapeIslandText(n.plannedDate)+' · '+escapeIslandText(n.frequency)+'</small>','toggleBatchScheduleNode('+JSON.stringify(n.id)+',this.checked)',false,'data-batch-node')).join('')||'<p class="growth-muted">当前没有待调整的未完成节点。</p>')+'</div><div class="growth-two-col">'+growthInput('batch-schedule-from','从哪一天开始生效',domainDate(),'date')+'<label class="growth-field">未来执行频次<select id="batch-schedule-frequency"><option value="">保持各自的频次</option><option value="once">一次性</option><option value="daily">每日</option><option value="weekdays">工作日</option><option value="weekly">每周</option></select></label></div><label class="growth-field">调整方式<select id="batch-schedule-mode"><option value="shift">按天数整体移动</option><option value="fixed">统一设置下一次计划日</option></select></label><div class="growth-two-col">'+growthInput('batch-schedule-days','移动天数（正数后移，负数提前）',1,'number')+growthInput('batch-schedule-date','统一的新计划日',domainDate(),'date')+'</div>'+growthAction('预览调整','previewBatchSchedule()')+'<div id="batch-schedule-preview" role="status"></div>');
  document.getElementById('batch-schedule-from').min=domainDate();return true;
}
function invalidateBatchSchedulePreview(event){if(event.target.matches('input:not([type=checkbox]),select')){if(batchScheduleSession)batchScheduleSession.preview=null;document.getElementById('batch-schedule-preview')?.replaceChildren();}}
function toggleBatchScheduleNode(id,checked){const s=batchScheduleSession;if(!s)return;s.selected[checked?'add':'delete'](id);s.preview=null;document.getElementById('batch-schedule-count').textContent='已选'+s.selected.size+'项';document.getElementById('batch-schedule-preview').replaceChildren();}
function selectAllBatchSchedule(checked){document.querySelectorAll('#batch-schedule-dialog [data-batch-node]').forEach(input=>{input.checked=checked;toggleBatchScheduleNode(input.value,checked);});}
function previewBatchSchedule(){
  const s=batchScheduleSession;if(!s)return false;
  const request={fromDate:document.getElementById('batch-schedule-from').value,mode:document.getElementById('batch-schedule-mode').value,days:Number(document.getElementById('batch-schedule-days').value),date:document.getElementById('batch-schedule-date').value,frequency:document.getElementById('batch-schedule-frequency').value};
  s.preview=previewScheduleBatch(getDomainState(),s.projectId,[...s.selected],request);s.preview.ids=[...s.selected];
  const p=s.preview;document.getElementById('batch-schedule-preview').innerHTML='<h3>将调整'+p.changes.length+'项，跳过'+p.skipped.length+'项</h3>'+p.errors.map(text=>'<p class="batch-error">'+escapeIslandText(text)+'</p>').join('')+p.changes.map(c=>'<p>'+escapeIslandText(c.title)+'：'+c.beforeDate+' → '+c.afterDate+'；从 '+c.effectiveFrom+' 生效；未来实例 '+c.beforeCount+' → '+c.afterCount+'</p>').join('')+p.skipped.map(c=>'<p>'+escapeIslandText(c.title)+'：'+escapeIslandText(c.reason)+'</p>').join('')+(!p.errors.length&&p.changes.length?growthAction('确认调整这'+p.changes.length+'项','applyBatchSchedule()'):'');
  return p;
}
function applyBatchSchedule(){
  const s=batchScheduleSession,p=s?.preview,state=getDomainState();if(!p||p.errors.length||!p.changes.length||!planningWriteAllowed())return false;
  if(window.currentTertiaryProjId!==s.projectId||scheduleBatchFingerprint(state,s.projectId,p.ids)!==p.fingerprint){document.getElementById('batch-schedule-preview').textContent='项目、节点或执行记录已变化，请重新预览。';return false;}
  recordDomainHistory();const now=new Date().toISOString();for(const c of p.changes){const node=getDomainNode(c.nodeId);Object.assign(node,JSON.parse(JSON.stringify(c.after)),{updatedAt:now});}
  renderDomainCanvas(s.projectId);saveCurrentProjectCanvasSnapshot();refreshDomainProjections();closeGrowthDialog('batch-schedule-dialog');batchScheduleSession=null;domainEvent('planning.batch-scheduled',domainId('batch'), '批量调整 '+p.changes.length+' 个节点的未来计划',{projectId:s.projectId,nodeIds:p.changes.map(c=>c.nodeId)});showIslandToast('已调整未来计划，可用画布撤销一次恢复整批。');return true;
}
function projectBatchToken(project){return JSON.stringify({id:project.id,status:project.status||'active',isArchived:!!project.isArchived,pavilion:project.pavilion||'',lifecycleUpdatedAt:project.lifecycleUpdatedAt||'',managementMutationId:project.managementMutationId||''});}
function openBatchProjectManager(pavilionId=null){
  if(evidenceSession)closeExecCardPopupView();
  batchProjectSession={pavilionId:PAVILION_META[pavilionId]?.hasGantt?pavilionId:null,selected:new Set(),preview:null,filter:{query:'',status:'all'}};
  growthDialog('batch-project-dialog','项目暂停与恢复','<p>'+escapeIslandText(batchProjectSession.pavilionId?'当前模块：'+PAVILION_META[batchProjectSession.pavilionId].name:'全部模块')+'</p><p>暂停和恢复只改变后续任务派发。历史记录、附件和成果保留；结束探索、归档及验收仍按各自规则处理。</p><div class="growth-two-col"><label class="growth-field">搜索项目<input type="search" id="batch-project-search" oninput="filterBatchProjects()"></label><label class="growth-field">项目状态<select id="batch-project-filter" onchange="filterBatchProjects()"><option value="all">全部项目</option><option value="active">可执行项目</option><option value="paused">已暂停</option></select></label></div><div class="batch-select-tools">'+growthAction('选择当前筛选结果','selectAllBatchProjects(true)',true)+growthAction('取消选择','selectAllBatchProjects(false)',true)+'<span id="batch-project-count" aria-live="polite">已选0项</span></div><div id="batch-project-list" class="batch-object-list"></div><label class="growth-field">准备做什么？<select id="batch-project-action"><option value="paused">暂停这些项目</option><option value="active">恢复已暂停的项目</option></select></label>'+growthAction('预览项目变更','previewBatchProjects()')+growthAction('撤销最近一次项目批量操作','undoBatchProjects()',true)+'<div id="batch-project-preview" role="status"></div>');renderBatchProjectRows();return true;
}
function filteredBatchProjects(){const filter=batchProjectSession.filter;return getDomainState().projects.filter(p=>(!batchProjectSession.pavilionId||projectBelongsToModule(p,batchProjectSession.pavilionId,PAVILION_META))&&(!filter.query||p.title.toLocaleLowerCase().includes(filter.query))&&(filter.status==='all'||!p.moduleRemoved&&(p.status||'active')===filter.status&&!p.isArchived&&(filter.status!=='active'||!computeProjectProgressAndStatus(p).complete)));}
function renderBatchProjectRows(){const s=batchProjectSession;if(!s)return;document.getElementById('batch-project-list').innerHTML=filteredBatchProjects().map(p=>batchSelectionLabel(p.id,'<strong>'+escapeIslandText(p.title)+'</strong><small>'+escapeIslandText(PAVILION_META[p.pavilion]?.name||p.pavilion)+' · '+(p.moduleRemoved?'所属模块已删除':computeProjectProgressAndStatus(p).status)+'</small>','toggleBatchProject('+JSON.stringify(p.id)+',this.checked)',s.selected.has(p.id),'data-batch-project')).join('')||'<p>没有匹配项目。</p>';document.getElementById('batch-project-count').textContent='已选'+s.selected.size+'项';}
function filterBatchProjects(){const s=batchProjectSession;if(!s)return;s.filter={query:document.getElementById('batch-project-search').value.trim().toLocaleLowerCase(),status:document.getElementById('batch-project-filter').value};s.selected.clear();s.preview=null;document.getElementById('batch-project-preview').replaceChildren();renderBatchProjectRows();}
function toggleBatchProject(id,checked){const s=batchProjectSession;if(!s)return;s.selected[checked?'add':'delete'](id);s.preview=null;document.getElementById('batch-project-count').textContent='已选'+s.selected.size+'项';document.getElementById('batch-project-preview').replaceChildren();}
function selectAllBatchProjects(checked){for(const p of filteredBatchProjects())batchProjectSession.selected[checked?'add':'delete'](p.id);batchProjectSession.preview=null;document.getElementById('batch-project-preview').replaceChildren();renderBatchProjectRows();}
function previewBatchProjects(){
  const s=batchProjectSession;if(!s)return false;const action=document.getElementById('batch-project-action').value,changes=[],skipped=[];
  for(const id of s.selected){const p=getDomainState().projects.find(p=>p.id===id);if(!p){skipped.push({title:id,reason:'项目不存在'});continue;}const status=p.status||'active';
    const reason=batchProjectSession.pavilionId&&!projectBelongsToModule(p,batchProjectSession.pavilionId,PAVILION_META)?'不属于当前模块':p.moduleRemoved?'所属模块已删除，请先恢复模块':p.isArchived||status==='archived'?'已归档，请单独处理':computeProjectProgressAndStatus(p).complete?'项目已完成，可归档':status==='ended'||status==='cancelled'?'已结束，请单独确认继续探索':action==='active'&&status!=='paused'?'当前并未暂停':action==='paused'&&status==='paused'?'已经暂停':'';
    if(reason)skipped.push({title:p.title,reason});else changes.push({projectId:id,title:p.title,beforeStatus:status,afterStatus:action,token:projectBatchToken(p)});
  }
  s.preview={changes,skipped};document.getElementById('batch-project-preview').innerHTML='<h3>将变更'+changes.length+'个项目，跳过'+skipped.length+'个</h3>'+changes.map(c=>'<p>'+escapeIslandText(c.title)+' → '+(c.afterStatus==='paused'?'暂停':'恢复执行')+'</p>').join('')+skipped.map(c=>'<p>'+escapeIslandText(c.title+'：'+c.reason)+'</p>').join('')+(changes.length?growthAction('确认这'+changes.length+'个项目的变更','applyBatchProjects()'):'');return s.preview;
}
function applyBatchProjects(){
  const s=batchProjectSession,preview=s?.preview,state=getDomainState();if(!preview?.changes.length)return false;
  if(preview.changes.some(c=>projectBatchToken(state.projects.find(p=>p.id===c.projectId)||{})!==c.token||computeProjectProgressAndStatus(state.projects.find(p=>p.id===c.projectId)||{}).complete)){document.getElementById('batch-project-preview').textContent='项目状态或验收记录已变化，请重新预览。';return false;}
  const operation={id:domainId('project-batch'),at:new Date().toISOString(),changes:[]};
  for(const c of preview.changes){const p=state.projects.find(p=>p.id===c.projectId);p.status=c.afterStatus;p.lifecycleUpdatedAt=operation.at;p.managementMutationId=domainId('mutation');p.lifecycleHistory=p.lifecycleHistory||[];p.lifecycleHistory.push({status:p.status,at:operation.at,operationId:operation.id});operation.changes.push({...c,afterToken:projectBatchToken(p)});}
  managementData().projectUndo.push(operation);if(managementData().projectUndo.length>20)managementData().projectUndo.shift();refreshDomainProjections();renderGanttChart();domainEvent('project.batch-lifecycle',operation.id,'批量变更 '+operation.changes.length+' 个项目的暂停状态',{projectIds:operation.changes.map(c=>c.projectId)});s.selected.clear();s.preview=null;renderBatchProjectRows();document.getElementById('batch-project-preview').textContent='已完成，可撤销最近一次批量操作。';return operation;
}
function undoBatchProjects(){
  const stack=managementData().projectUndo,operation=stack.at(-1),state=getDomainState();if(!operation){showIslandToast('没有可撤销的项目批量操作。');return false;}
  if(operation.changes.some(c=>projectBatchToken(state.projects.find(p=>p.id===c.projectId)||{})!==c.afterToken||(c.beforeStatus==='paused'&&computeProjectProgressAndStatus(state.projects.find(p=>p.id===c.projectId)||{}).complete))){showIslandToast('其中的项目后来已被修改，不能覆盖这些修改。');return false;}
  const at=new Date().toISOString();for(const c of operation.changes){const p=state.projects.find(p=>p.id===c.projectId);p.status=c.beforeStatus;p.lifecycleUpdatedAt=at;p.managementMutationId=domainId('mutation');p.lifecycleHistory.push({status:p.status,at,undoOf:operation.id});}stack.pop();refreshDomainProjections();renderGanttChart();domainEvent('project.batch-undone',operation.id,'撤销最近一次项目批量操作');if(document.getElementById('batch-project-list'))renderBatchProjectRows();return true;
}
const managementSingleProjectStatus=setGrowthProjectStatus;
setGrowthProjectStatus=function(...args){const result=managementSingleProjectStatus(...args);if(result){const p=getDomainState().projects.find(p=>p.id===args[0]);if(p)p.managementMutationId=domainId('mutation');notifyIslandStateChanged();}return result;};
function projectCheckinRecords(projectId){
  return (getDomainState().records||[]).filter(r=>r&&r.projectId===projectId).sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))||String(b.completedAt||'').localeCompare(String(a.completedAt||'')));
}
function projectRecordSummaryLines(record){
  const snapshot=record.sourceSnapshot,p=snapshot?.cardPayload||{},lines=[];
  if(Number(record.focusSeconds)>0)lines.push('⏱ 专注 '+Math.max(1,Math.floor(record.focusSeconds/60))+' 分钟');
  for(const m of record.metrics||[])lines.push('🎯 '+m.name+'：实测 '+m.actual+'（目标 '+m.targetValue+(m.passed?' · 通过':' · 未达标')+'）');
  for(const [k,v] of Object.entries(record.checklistResults||{})){const item=p.checklist?.find(c=>c.id===k);lines.push((v?'✓ ':'□ ')+(item?.title||k));}
  for(const [k,v] of Object.entries(record.customFieldValues||{})){const field=p.customFieldsSchema?.find(f=>f.key===k);if(v!==''&&v!==undefined)lines.push('📋 '+(field?.label||k)+'：'+(typeof v==='boolean'?(v?'是':'否'):v));}
  return lines;
}
function openProjectCheckinRecords(filterNodeId='',filterStatus='all'){
  const projectId=window.currentTertiaryProjId,state=getDomainState(),project=state.projects.find(p=>p.id===projectId);
  if(!project){showIslandToast('请先进入一个项目脑图。');return false;}
  const all=projectCheckinRecords(projectId);
  const byNode=filterNodeId?all.filter(r=>r.nodeId===filterNodeId):all;
  const shown=filterStatus==='all'?byNode:byNode.filter(r=>filterStatus==='validated'?!!r.validated:!r.validated);
  const validatedCount=all.filter(r=>r.validated).length,attemptCount=all.length-validatedCount;
  const totalMin=Math.floor(all.reduce((sum,r)=>sum+(Number(r.focusSeconds)||0),0)/60);
  const nodeTitle=filterNodeId?(getDomainNode(filterNodeId)?.title||byNode[0]?.title||'已删除节点'):'';
  const filterChip=(status,label,cnt)=>'<button type="button" class="modal-3d-btn parchment" aria-pressed="'+(filterStatus===status)+'" onclick="openProjectCheckinRecords('+escapeIslandText(JSON.stringify(filterNodeId))+','+escapeIslandText(JSON.stringify(status))+')">'+escapeIslandText(label)+' ('+cnt+')</button>';
  const cards=shown.map(r=>{
    const nodeExists=!!getDomainNode(r.nodeId),lines=projectRecordSummaryLines(r);
    return '<article class="growth-story-card project-checkin-record-card">'
      +'<div class="project-checkin-record-head"><strong>'+escapeIslandText(r.title||'打卡记录')+'</strong><span class="node-checkin-lock-badge">'+(r.validated?'🔒 已打卡通过 · 不可更改':'🔒 真实尝试 · 不可更改')+'</span></div>'
      +'<p class="growth-muted">打卡日期：'+escapeIslandText(r.date)+(r.scheduledDate&&r.scheduledDate!==r.date?' · 原计划日：'+escapeIslandText(r.scheduledDate):'')+(nodeExists?'':' · 原规划节点已移除（打卡留痕永久保留）')+'</p>'
      +(r.reflection?'<p class="project-checkin-reflection">'+escapeIslandText(r.reflection)+'</p>':'')
      +(lines.length?'<ul class="project-checkin-metrics">'+lines.map(l=>'<li>'+escapeIslandText(l)+'</li>').join('')+'</ul>':'')
      +((r.media||[]).length?'<div class="project-checkin-media">'+(r.media||[]).map(m=>growthAction('📎 '+m.name,'openDomainMedia('+JSON.stringify(m.id)+')',true)).join('')+'</div>':'')
      +'<div class="project-checkin-actions">'+growthAction('🔍 查看完整只读档案','openDomainRecord('+JSON.stringify(r.id)+')',true)+'</div>'
      +'</article>';
  }).join('')||'<p class="growth-muted">当前筛选下还没有已打卡记录。完成今日任务打卡后，真实数据会自动汇总并锁定在这里。</p>';
  growthDialog('project-checkin-records-dialog',nodeTitle?'🔒 节点已打卡数据 · '+nodeTitle:'🔒 项目已打卡数据总览 · '+project.title,
    '<div class="project-checkin-lock-banner"><strong>🔒 已打卡数据永久锁定（只读）</strong><span>共 '+all.length+' 条记录 · 通过 '+validatedCount+' 条 · 尝试 '+attemptCount+' 条 · 累计专注 '+totalMin+' 分钟</span></div>'
    +'<div class="project-checkin-filters">'
    +filterChip('all','全部记录',byNode.length)
    +filterChip('validated','已打卡通过',byNode.filter(r=>r.validated).length)
    +filterChip('attempted','尝试留痕',byNode.filter(r=>!r.validated).length)
    +(filterNodeId?growthAction('查看整个项目全部记录','openProjectCheckinRecords(\'\',\'all\')',true):'')
    +'</div>'
    +'<div class="project-checkin-record-list">'+cards+'</div>');
  return true;
}
function updateProjectRecordsLauncherBadge(){
  const label=document.getElementById('project-records-label');if(!label)return;
  const count=window.currentTertiaryProjId?projectCheckinRecords(window.currentTertiaryProjId).length:0;
  label.textContent=count?'已打卡('+count+')':'已打卡';
}
function installManagementEntrypoints(){
  const toolbar=document.querySelector('#tertiary-unified-topbar .tertiary-tools-dock');
  if(toolbar&&!document.getElementById('batch-schedule-launcher')){
    const button=document.createElement('button');
    button.type='button';button.id='batch-schedule-launcher';
    button.className='exec-subview-tab a-my-island-graph-tool';
    button.title='批量调整多个节点的未来计划日期与频次';
    button.innerHTML='<span class="a-my-island-graph-tool-icon">🗓️</span><span class="a-my-island-graph-tool-label">批量排期</span>';
    button.onclick=openBatchScheduleManager;
    toolbar.insertBefore(button,toolbar.children[1]);
  }
  if(toolbar&&!document.getElementById('project-records-launcher')){
    const btn=document.createElement('button');
    btn.type='button';btn.id='project-records-launcher';
    btn.className='exec-subview-tab a-my-island-graph-tool';
    btn.title='查看本项目全部已打卡数据（只读不可更改）';
    btn.innerHTML='<span class="a-my-island-graph-tool-icon">📋</span><span class="a-my-island-graph-tool-label" id="project-records-label">已打卡</span>';
    btn.onclick=()=>openProjectCheckinRecords('','all');
    const anchor=document.getElementById('batch-schedule-launcher');
    toolbar.insertBefore(btn,anchor?anchor.nextSibling:toolbar.children[1]);
  }
  updateProjectRecordsLauncherBadge();
  const actions=document.querySelector('.gantt-toolbar-actions');if(actions&&!document.getElementById('batch-project-launcher')){const button=document.createElement('button');button.type='button';button.id='batch-project-launcher';button.className='gantt-action-tool modal-3d-btn parchment';button.textContent='批量暂停／恢复';button.onclick=()=>openBatchProjectManager(currentWsPavilion);actions.appendChild(button);}
}
const managementRenderCanvas=renderDomainCanvas,managementRenderGantt=renderGanttChart;
renderDomainCanvas=function(...args){const result=managementRenderCanvas(...args);installManagementEntrypoints();return result;};
renderGanttChart=function(...args){const result=managementRenderGantt(...args);installManagementEntrypoints();return result;};
const managementUpdateNode=updateDomainNode;
updateDomainNode=function(id,key,value){
  const node=getDomainNode(id);
  if(typeof isNodeCheckinLocked==='function'&&isNodeCheckinLocked(node)){showIslandToast('该节点已完成打卡，已打卡数据不可更改。');if(node?.projectId&&window.currentTertiaryProjId===node.projectId)renderDomainCanvas(node.projectId);return false;}
  if(!node?.scheduleVersions?.length||!['plannedDate','frequency'].includes(key))return managementUpdateNode(id,key,value);
  if(!planningWriteAllowed())return false;
  const request={mode:key==='plannedDate'?'fixed':'shift',date:value,days:0,fromDate:domainDate(),frequency:key==='frequency'?value:''};
  const preview=previewScheduleBatch(getDomainState(),node.projectId,[id],request);
  if(preview.errors.length||!preview.changes.length){showIslandToast(preview.errors[0]||preview.skipped[0]?.reason||'没有待调整的未来计划');renderDomainCanvas(node.projectId);return false;}
  recordDomainHistory();Object.assign(node,preview.changes[0].after,{updatedAt:new Date().toISOString()});refreshPlanningCardSummary(id);saveCurrentProjectCanvasSnapshot();refreshDomainProjections();notifyIslandStateChanged();return true;
};
const managementOpenSchedule=openBatchScheduleManager;
openBatchScheduleManager=function(){const result=managementOpenSchedule();const modal=document.getElementById('batch-schedule-dialog');if(modal){modal.addEventListener('input',invalidateBatchSchedulePreview);modal.addEventListener('change',invalidateBatchSchedulePreview);}return result;};
const managementOpenProjects=openBatchProjectManager;
openBatchProjectManager=function(...args){const result=managementOpenProjects(...args);document.getElementById('batch-project-action')?.addEventListener('change',()=>{batchProjectSession.preview=null;document.getElementById('batch-project-preview').replaceChildren();});return result;};
