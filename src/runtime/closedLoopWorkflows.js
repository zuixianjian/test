function syncExecPopupHeaderMeta(nodeType,title,breadcrumb){
  const map={goal:['🎯','🎯 目标验收'],drill:['⚡','⚡ 练一练'],habit:['🌿','🌿 小习惯'],evaluate:['🏁','🏁 目标评估'],review:['📝','📝 项目复盘'],custom:['⚙️','⚙️ 自己安排'],bounty:['⚔️','⚔️ 亲子挑战']};
  const [icon,badge]=map[nodeType]||['⚡','⚡ 打卡任务'];
  const iconEl=document.getElementById('exec-avatar-icon'),badgeEl=document.getElementById('exec-popup-badge'),titleEl=document.getElementById('exec-popup-title'),breadEl=document.getElementById('exec-popup-breadcrumb');
  if(iconEl)iconEl.textContent=icon;
  if(badgeEl)badgeEl.textContent=badge;
  if(titleEl)titleEl.textContent=title||'';
  if(breadEl)breadEl.textContent=breadcrumb||'';
}
function requireExecutionDate(task,today=domainDate()) {
  if(!domainTaskExpired(task,today))return true;
  const message='该打卡项的计划日为 '+task.date+'，已过期，不可补卡或新增尝试。';
  const area=document.getElementById('domain-exec-errors');if(area)area.textContent=message;
  refreshExecutionDateAccess();showIslandToast(message);return false;
}
function refreshExecutionDateAccess(){
  const session=evidenceSession;
  if(!session||session.saved||!domainTaskExpired({...session.task,date:session.date}))return;
  const entry=document.querySelector('.island-real-execution-entry');if(!entry)return;
  if(session.startedAt){session.seconds=getEvidenceElapsed();session.startedAt=0;saveExecutionDraft();}
  [...entry.querySelectorAll('input,select,textarea,button'),...document.querySelectorAll('#island-real-submit,#exec-popup-task-view button[onclick*="saveExecutionAttempt"]')].forEach(control=>{
    if(!control.matches('button[onclick^="openDomainRecord"],button[onclick^="openDomainMedia"]'))control.disabled=true;
  });
  const submit=document.getElementById('island-real-submit');if(submit){submit.textContent='已过期 · 不可补卡';submit.setAttribute('aria-label',submit.textContent);submit.title='计划日已结束，不能补卡';}
  const hint=document.querySelector('.compact-execution-actions .child-task-save-hint');if(hint)hint.textContent='该计划日已过期，仅保留已有草稿和历史记录，不能补卡或新增尝试。';
  const area=document.getElementById('domain-exec-errors');if(area)area.textContent='计划日 '+session.date+' 已过期，当前打卡项不可补卡。已有草稿和历史记录保留。';
}
function openDomainTask(key, earlySourceId = '') {
  const early=earlySourceId&&availableEarlyEvaluations(earlySourceId).find(item=>item.id===key);
  if(earlySourceId&&!early){showIslandToast('评估计划已变化，请重新选择。');return false;}
  const task=early||resolveDomainTask(key);if(!task){showIslandToast('找不到对应任务，请刷新任务列表');return false;}
  if(task.historical)return openDomainRecord(task.recordId);
  if(task.bountyId&&typeof openBountyModal==='function'&&typeof selectDomainBounty==='function'){selectDomainBounty(task.bountyId);openBountyModal();return true;}
  if(task.status!=='completed'&&!requireExecutionDate(task))return false;
  if(['blocked','scheduled'].includes(task.status)&&!early){showIslandToast('这件事还没到日子，或者要先做完前面的事哦');return false;}
  saveExecutionDraft();
  switchMainSection('island');switchHomeGlobalView('exec');
  originalOpenExec(task.nodeType==='review'?'reflection':task.nodeType==='bounty'?'drill':task.nodeType==='evaluate'?'goal':task.nodeType);
  const node=getDomainNode(task.nodeId),state=getDomainState(),saved=state.records.find(r=>r.validated===true&&(r.id===task.recordId||r.taskInstanceId===task.id));
  const draft=state.drafts[task.id]||{};
  evidenceSession={taskId:task.id,taskInstanceId:task.id,nodeId:task.nodeId,projectId:task.projectId,pavilionId:task.pavilionId,title:task.title,date:task.date,seconds:draft.seconds||saved?.focusSeconds||0,startedAt:0,media:[...(saved?.media||draft.media||[])],saved:!!saved,task};
  window.currentActiveExecDeckCardId='exec-sync-'+task.id;
  syncExecPopupHeaderMeta(task.nodeType,task.title,(PAVILION_META[task.pavilionId]?.name||'悬赏')+' ❯ '+(state.projects.find(p=>p.id===task.projectId)?.title||'亲子契约')+' ❯ '+task.title);
  document.getElementById('exec-project-map-title').textContent=state.projects.find(p=>p.id===task.projectId)?.title||'亲子契约';
  document.getElementById('exec-project-map-summary').textContent='当前项目的真实节点与前置依赖';
  document.getElementById('btn-exec-popup-toggle-project').style.display=task.projectId?'inline-flex':'none';
  evidenceSession.planningNode=freezeExecutionPlanning(node,saved);
  renderDomainExecution(node,saved,draft);return true;
}
openExecCardPopupView=function(type,card){const id=card?.dataset.taskInstanceId||card?.dataset.taskId||type;return openDomainTask(id);};
openExecutionWorkspace=openDomainTask;
function openGoalAcceptance(id){
  const node=getDomainNode(id);if(!node||!['goal','evaluate'].includes(node.nodeType))return false;
  const state=getDomainState(),proj=state.projects.find(p=>p.id===node.projectId);
  if(!proj||proj.isArchived||proj.moduleRemoved||['archived','cancelled','paused','ended'].includes(proj.status)){showIslandToast('该项目当前已暂停、结束或归档，暂不可开展目标评估。');return false;}
  saveExecutionDraft();const allNodeTasks=domainTasks().filter(t=>t.nodeId===node.id),completedTask=allNodeTasks.find(t=>t.status==='completed');
  if(completedTask)return openDomainTask(completedTask.id);
  const existingRec=state.records.find(r=>r.nodeId===node.id&&r.validated===true);
  if(existingRec){
    const task={id:existingRec.taskInstanceId||taskInstanceId(node.id,existingRec.scheduledDate||node.plannedDate||domainDate()),nodeId:node.id,projectId:node.projectId,pavilionId:node.pavilionId,nodeType:node.nodeType,date:existingRec.scheduledDate||node.plannedDate||domainDate(),title:node.title,status:'completed',recordId:existingRec.id};
    switchMainSection('island');switchHomeGlobalView('exec');originalOpenExec('goal');
    evidenceSession={taskId:task.id,taskInstanceId:task.id,nodeId:node.id,projectId:node.projectId,pavilionId:node.pavilionId,title:node.title,date:task.date,planningNode:freezeExecutionPlanning(node,existingRec),seconds:existingRec.focusSeconds||0,startedAt:0,media:[...(existingRec.media||[])],saved:true,task};
    syncExecPopupHeaderMeta(node.nodeType,node.title,(proj.title||'')+' / '+node.title);renderDomainExecution(node,existingRec,{});return true;
  }
  if(!requireExecutionDate({nodeId:node.id,date:node.plannedDate}))return false;
  const scheduled=allNodeTasks.find(t=>t.status==='ready');if(scheduled&&node.nodeType==='evaluate')return openDomainTask(scheduled.id);
  if(node.nodeType==='evaluate'&&allNodeTasks.some(t=>t.status==='blocked')){showIslandToast('请先完成至少一次前置日常践行打卡，再开展目标评估哦。');return false;}
  const task={id:taskInstanceId(node.id,node.plannedDate||domainDate()),nodeId:node.id,projectId:node.projectId,pavilionId:node.pavilionId,nodeType:node.nodeType,date:node.plannedDate||domainDate(),title:node.title,status:'ready',acceptance:true},draft=state.drafts[task.id]||{};
  switchMainSection('island');switchHomeGlobalView('exec');originalOpenExec('goal');
  evidenceSession={taskId:task.id,taskInstanceId:task.id,nodeId:node.id,projectId:node.projectId,pavilionId:node.pavilionId,title:node.title,date:task.date,planningNode:freezeExecutionPlanning(node,null),seconds:draft.seconds||0,startedAt:0,media:[...(draft.media||[])],saved:false,task};
  syncExecPopupHeaderMeta(node.nodeType,node.title,(proj.title||'')+' / '+node.title);renderDomainExecution(node,null,draft);return true;
}
function domainEvidenceLabel(type){return {none:'无需附件',text:'文字说明（至少15字）',photo:'照片原件',video:'视频原件',audio:'音频原件',drawing:'画图（保存原生画板）'}[type]||'照片或视频原件';}
function renderProjectExecutionSummaryHtml(projectId,currentNode){
  if(!projectId||!currentNode||!['goal','evaluate','review'].includes(currentNode.nodeType))return '';
  const state=getDomainState(),project=state.projects.find(p=>p.id===projectId);
  if(!project)return '';
  const allRecords=(state.records||[]).filter(r=>r.projectId===projectId&&r.nodeId!==currentNode.id);
  const passed=allRecords.filter(r=>r.validated===true&&r.goalAchieved!==false&&r.outcome!=='unmet'),attempts=allRecords.filter(r=>r.outcome==='attempted');
  const totalMin=Math.floor(allRecords.reduce((s,r)=>s+(Number(r.focusSeconds)||0),0)/60);
  const coveredDays=new Set(allRecords.map(r=>r.date).filter(Boolean)).size;
  const projectNodes=state.nodesByProject[projectId]||[];
  let goalBanner='';
  if(currentNode.nodeType==='review'){
    const evalNodes=projectNodes.filter(n=>n.nodeType==='evaluate'||(n.nodeType==='goal'&&state.records.some(r=>r.projectId===projectId&&r.nodeId===n.id)));
    const fallbackGoals=evalNodes.length?evalNodes:projectNodes.filter(n=>n.nodeType==='goal');
    if(fallbackGoals.length){
      goalBanner='<div class="exec-summary-goals"><h5>🏁 目标评估结果</h5>'+fallbackGoals.map(g=>{
        const gRecs=(state.records||[]).filter(r=>r.projectId===projectId&&r.nodeId===g.id);
        const gDone=[...gRecs].reverse().find(r=>r.validated===true);
        const gAtt=[...gRecs].reverse().find(r=>r.outcome==='attempted');
        const picked=gDone||gAtt;
        const gUnmet=gDone&&(gDone.goalAchieved===false||gDone.outcome==='unmet');
        const metricBits=(picked?.metrics||[]).map(m=>m.name+'：实测 '+m.actual+'（目标 '+m.targetValue+(m.passed?' ✓':' 未达标')+'）').join('；');
        return '<p class="exec-summary-goal-row"><strong>'+escapeIslandText(g.title)+'</strong> · '
          +(gDone?(gUnmet?'<span class="node-checkin-tag is-attempt">📋 评估结论：目标未达成</span>':'<span class="node-checkin-tag is-passed">✓ 评估结论：目标已达成</span>'):gAtt?'<span class="node-checkin-tag is-attempt">阶段实测（未提交评估）</span>':'<span class="growth-muted">尚未评估</span>')
          +(metricBits?'<br><small>'+escapeIslandText(metricBits)+'</small>':'')+'</p>';
      }).join('')+'</div>';
    }
  }
  const recent=[...allRecords].sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))||String(b.completedAt||'').localeCompare(String(a.completedAt||''))).slice(0,6);
  const recentHtml=recent.map(r=>{
    const bits=[];
    if(Number(r.focusSeconds)>0)bits.push('⏱ '+Math.max(1,Math.floor(r.focusSeconds/60))+'分钟');
    const customSchema=r.sourceSnapshot?.cardPayload?.customFieldsSchema||[];
    for(const [k,v] of Object.entries(r.customFieldValues||{})){
      if(v===''||v===undefined||v===null)continue;
      const label=customSchema.find(f=>f.key===k)?.label||k;
      bits.push(label+'：'+(typeof v==='boolean'?(v?'是':'否'):v));
    }
    if(r.metrics?.length)bits.push(r.metrics.map(m=>m.name+':'+m.actual).join(' '));
    if(r.reflection)bits.push(String(r.reflection).slice(0,45)+(String(r.reflection).length>45?'…':''));
    const rTag=r.validated?(r.goalAchieved===false||r.outcome==='unmet'?' <span class="node-checkin-tag is-attempt">未达成</span>':' <span class="node-checkin-tag is-passed">✓</span>'):' <span class="node-checkin-tag is-attempt">尝试</span>';
    return '<div class="exec-summary-record-row"><span><strong>'+escapeIslandText(r.date)+' · '+escapeIslandText(r.title)+'</strong>'+rTag+(bits.length?'<br><small>'+escapeIslandText(bits.join(' · '))+'</small>':'')+'</span><button type="button" class="ui-btn" onclick="openDomainRecord('+escapeIslandText(JSON.stringify(r.id))+')">查看</button></div>';
  }).join('');
  return '<section id="island-project-summary-card" class="exec-project-summary-card">'
    +'<h4>📊 本项目实绩汇总（供'+(['goal','evaluate'].includes(currentNode.nodeType)?'目标评估':'项目复盘')+'参考）</h4>'
    +'<div class="exec-summary-kpis"><span>已达标打卡 <strong>'+passed.length+'</strong> 次</span>'+(attempts.length?'<span>真实尝试 <strong>'+attempts.length+'</strong> 次</span>':'')+'<span>覆盖 <strong>'+coveredDays+'</strong> 天</span><span>累计专注 <strong>'+totalMin+'</strong> 分钟</span></div>'
    +goalBanner
    +(recentHtml?'<div class="exec-summary-list">'+recentHtml+'</div>':'<p class="growth-muted">本项目还没有日常打卡记录，可以直接开始实测或先完成日常记录。</p>')
    +'</section>';
}
function openProjectReviewFromGoal(projectId){
  const state=getDomainState(),nodes=state.nodesByProject[projectId]||[];
  const review=nodes.find(n=>n.nodeType==='review'&&n.status!=='archived');
  if(!review){showIslandToast('本项目还没有复盘节点，已为你跳回脑图添加。');return jumpToDomainSource(projectId,evidenceSession?.nodeId||'');}
  const task=domainTasks().find(t=>t.nodeId===review.id&&t.status==='ready');
  if(task)return openDomainTask(task.id);
  showIslandToast('已定位到本项目的复盘节点，确认排期后即可开展复盘。');
  return jumpToDomainSource(projectId,review.id);
}
function renderDomainExecution(node,saved,draft={}) {
  node=evidenceSession?.planningNode||node;
  const p=node?.cardPayload||{},container=document.getElementById('exec-popup-task-view');delete container.dataset.activeCheckinType;
  const early=Boolean(evidenceSession.task.earlySourceId);
  let fields='';
  const isGoalEval=['goal','evaluate'].includes(node?.nodeType),isEvaluate=node?.nodeType==='evaluate';
  if(isGoalEval&&!p.metrics.length)fields+='<p>尚无验收指标，请先回到目标规划维护标准。</p><button class="ui-btn" onclick="jumpToDomainSource(\''+node.projectId+'\',\''+(p.targetGoalId||node.id)+'\');editDomainList(\''+(p.targetGoalId||node.id)+'\',\'metrics\')">完善目标指标</button>';
  if(isGoalEval)fields+='<h4>'+(p.targetGoalTitle?'对照目标《'+escapeIslandText(p.targetGoalTitle)+'》填写实测结果':'填写本次实测结果')+'</h4>'+p.metrics.map(m=>{
    if(m.indicatorId)return indicatorExecutionFields(m,saved,draft);
    const isManual=evaluateMetric(m.targetValue,'').manual;
    const confirmControl=isManual
      ?'<label><input class="domain-metric-confirm" data-key="'+m.id+'" type="checkbox">'+(isEvaluate?'本项已达成目标（如未达成请保持不勾选，将如实记录为未达成）':'文字结果已一起核对')+'</label>'
      :'<small class="growth-muted">数值指标 · 系统自动与目标标准比对'+(isEvaluate?'（达成或未达成均可提交评估）':'')+'</small>';
    return '<div class="execution-metric-field"><label>'+escapeIslandText(m.name)+'（目标 '+escapeIslandText(m.targetValue)+'）<input class="domain-metric-value" data-key="'+escapeIslandText(m.id)+'" placeholder="'+(isManual?'填写实际完成情况':'填写实测数字，如 95')+'" value="'+escapeIslandText(saved?.metricValues?.[m.id]||draft.metricValues?.[m.id]||'')+'"></label>'+confirmControl+'</div>';
  }).join('');
  if(node?.nodeType==='habit')fields+='<h4>做完一项勾一项</h4>'+p.checklist.map(c=>'<label class="domain-check-row"><input class="domain-check-result" data-key="'+c.id+'" type="checkbox"'+(saved?.checklistResults?.[c.id]||draft.checklistResults?.[c.id]?' checked':'')+'>'+escapeIslandText(c.title)+(c.required!==false?' *':'')+'</label>').join('');
  if(node?.nodeType==='review')fields+='<label>下次想试的小办法（每行一条）<textarea id="domain-review-improvements">'+escapeIslandText((saved?.improvementList||draft.improvementList||p.improvementList).map(x=>x.actionItem).join('\n'))+'</textarea></label>';
  if(node?.nodeType==='custom')fields+='<h4>填一填这次的结果</h4>'+p.customFieldsSchema.map(f=>'<label>'+escapeIslandText(f.label)+(f.required?' *':'')+(f.type==='boolean'?'<input class="domain-custom-value" data-key="'+escapeIslandText(f.key)+'" type="checkbox">':'<input class="domain-custom-value" data-key="'+escapeIslandText(f.key)+'" type="'+(f.type==='number'?'number':f.type==='date'?'date':'text')+'" value="'+escapeIslandText(saved?.customFieldValues?.[f.key]??draft.customFieldValues?.[f.key]??'')+'">')+'</label>').join('');
  if(isGoalEval&&p.metrics.some(m=>m.indicatorId)){
    const date=escapeIslandText(saved?.measurementDate||draft.measurementDate||domainDate());
    fields='<label>实际测量日期<input id="island-measurement-date" type="date" value="'+date+'" max="'+domainDate()+'"></label>'+fields;
  }
  const bounty=evidenceSession.task.bountyId?getDomainState().bounties.find(b=>b.id===evidenceSession.task.bountyId):null;
  const projectSummaryHtml=renderProjectExecutionSummaryHtml(evidenceSession.projectId,node);
  const hasProjectReview=Boolean(node?.projectId&&(getDomainState().nodesByProject[node.projectId]||[]).some(n=>n.nodeType==='review'&&n.status!=='archived'));
  const evalToReviewBtn=(saved&&isGoalEval&&hasProjectReview)?'<button class="ui-btn" onclick="openProjectReviewFromGoal('+escapeIslandText(JSON.stringify(node.projectId))+')">📝 前往项目复盘</button>':'';
  const reviewBridgeBtn=(saved&&node?.nodeType==='review'&&node.projectId)?'<button class="ui-btn" onclick="jumpToDomainSource('+escapeIslandText(JSON.stringify(node.projectId))+','+escapeIslandText(JSON.stringify(node.id))+')">🧭 回脑图派生下一阶段目标</button>':'';
  const executionShortcut=(isGoalEval?growthAction('📈 指标趋势','openNodeIndicatorTrends('+JSON.stringify(node.id)+')',true):'')+
    earlyEvaluationButton(node?.id,'ui-btn');
  const savedUnmet=Boolean(saved&&(saved.goalAchieved===false||saved.outcome==='unmet'));
  const submitLabel=saved?(isEvaluate?(savedUnmet?'📋 已记录：目标未达成':'✓ 已记录：目标已达成'):'✓ 已记录'):(isEvaluate?'提交评估结果':'提交并校验');
  const showFocusTimer=Number(p.plannedMinutes||0)>0||Number(saved?.focusSeconds||0)>0;
  const timerRowHtml=showFocusTimer?'<div class="domain-planning-row"><strong id="island-real-elapsed">00:00</strong><button class="ui-btn" id="island-real-timer" onclick="toggleEvidenceTimer()">▶ 开始/继续专注</button></div>':'';
  const alreadyDeposited=Boolean(node?.achievementId&&window.ACHIEVEMENT_STATE?.cultivationItems?.some(a=>a.id===node.achievementId));
  container.innerHTML='<div class="note-card-box island-real-execution-form"><h3>'+escapeIslandText(evidenceSession.title)+'</h3>'+executionPlanningHtml(node,bounty,projectSummaryHtml)+'<section class="island-real-execution-entry'+(showFocusTimer?'':' is-no-timer')+'" oninput="saveExecutionDraft()">'+timerRowHtml+fields+'<label>'+(node?.nodeType==='review'?'说说这次的发现（至少15字）':isEvaluate?'写一句评估说明或感受（选填）':'写一句感受或经过（选填）')+'<textarea id="island-real-reflection">'+escapeIslandText(saved?.reflection||draft.reflection||'')+'</textarea></label>'+mediaPickerControls('execution',p.evidenceType==='drawing'?'board':p.evidenceType==='audio'?'audio/*':'image/*,video/*',!!saved)+'<div id="island-real-media-list"></div><div id="domain-exec-errors" role="alert"></div><button class="ui-btn primary" id="island-real-submit" onclick="submitRealExecution()">'+submitLabel+'</button>'+(isGoalEval&&!savedUnmet?'<button class="ui-btn" onclick="depositGoalToAchievement(\''+node.id+'\',event)">'+(alreadyDeposited?'🏆 已沉淀 · 查看成就':'🏆 沉淀到成就馆')+'</button>':'')+evalToReviewBtn+reviewBridgeBtn+'</section></div>';
  if(early){
    container.firstElementChild.classList.add('early-evaluation-form');
    container.prepend(Object.assign(document.createElement('div'),{className:'early-evaluation-header',
      innerHTML:'<div><strong>提前评估</strong><span>原计划 <time datetime="'+escapeIslandText(evidenceSession.task.date)+'">'+escapeIslandText(evidenceSession.task.date)+'</time></span></div><div class="execution-card-shortcuts">'+executionShortcut+'</div>'}));
  }else if(executionShortcut){
    container.querySelector('.island-real-execution-form h3').insertAdjacentHTML('afterend','<div class="execution-card-shortcuts">'+executionShortcut+'</div>');
  }
  container.querySelectorAll('.domain-metric-confirm').forEach(el=>el.checked=!!(saved?.metricConfirmations||draft.metricConfirmations||{})[el.dataset.key]);
  container.querySelectorAll('.domain-custom-value[type=checkbox]').forEach(el=>el.checked=!!(saved?.customFieldValues||draft.customFieldValues||{})[el.dataset.key]);
  if(saved)container.querySelectorAll('input,textarea,#island-real-submit,#island-real-timer').forEach(el=>el.disabled=true);
  renderDomainEvidence();paintEvidenceTime();
  if(saved&&isGoalEval){
    const metrics=saved.metrics?.filter(item=>item.indicatorId)||[];
    for(const metric of metrics)container.querySelector('.island-real-execution-entry').insertAdjacentHTML('beforeend',
      growthAction(metrics.length>1?metric.name+' · 复盘':'用这次评估复盘','openIndicatorReview('+JSON.stringify(metric.indicatorId)+','+JSON.stringify(saved.id)+')',true));
  }
}
function collectDomainExecution(){const data={reflection:document.getElementById('island-real-reflection')?.value.trim()||'',focusSeconds:getEvidenceElapsed(),media:evidenceSession?.media||[],metricValues:{},metricMaximums:{},metricConfirmations:{},customFieldValues:{},checklistResults:{},improvementList:[]};
  document.querySelectorAll('.domain-metric-value').forEach(el=>data.metricValues[el.dataset.key]=el.value);
  document.querySelectorAll('.domain-metric-maximum').forEach(el=>data.metricMaximums[el.dataset.key]=el.value);
  const measured=document.getElementById('island-measurement-date');if(measured)data.measurementDate=measured.value;
  document.querySelectorAll('.domain-metric-confirm').forEach(el=>data.metricConfirmations[el.dataset.key]=el.checked);
  document.querySelectorAll('.domain-check-result').forEach(el=>data.checklistResults[el.dataset.key]=el.checked);
  document.querySelectorAll('.domain-custom-value').forEach(el=>data.customFieldValues[el.dataset.key]=el.type==='checkbox'?el.checked:el.value);
  const node=evidenceSession?.planningNode||getDomainNode(evidenceSession?.nodeId);const improvements=document.getElementById('domain-review-improvements')?.value.split('\n').map(x=>x.trim()).filter(Boolean)||[];
  data.improvementList=improvements.map(text=>({...node?.cardPayload.improvementList.find(x=>x.actionItem===text),actionItem:text,id:node?.cardPayload.improvementList.find(x=>x.actionItem===text)?.id||domainId('improvement'),isChecked:true}));return data;
}
saveExecutionDraft=function(){if(!evidenceSession||evidenceSession.saved)return;getDomainState().drafts[evidenceSession.taskId]={...collectDomainExecution(),seconds:getEvidenceElapsed(),savedAt:new Date().toISOString()};notifyIslandStateChanged();};
function renderDomainEvidence(){
  const list=document.getElementById('island-real-media-list');
  if(!list)return;
  list.innerHTML=(evidenceSession?.media||[]).map(media=>{
    const id=JSON.stringify(media.id);
    const preview='<button type="button" class="note-media-action-btn" onclick="'+escapeIslandText('openDomainMedia('+id+')')+'">'+escapeIslandText(media.name)+'</button>';
    if(media.source!=='drawing'||evidenceSession.saved)return preview;
    return '<span class="checkin-drawing-attachment">'+preview+growthAction('移除绘图','removeCheckinDrawing('+id+')',true)+'</span>';
  }).join('');
}
uploadExecutionEvidence=async function(input){const file=input.files?.[0],session=evidenceSession;if(!file||!session||session.saved)return;try{const result=await persistDomainMedia(file);session.media.push(result);if(session===evidenceSession){renderDomainEvidence();saveExecutionDraft();}}catch(error){showIslandToast(error.message);}input.value='';};
submitRealExecution=function(){if(!evidenceSession||evidenceSession.saved)return false;const result=triggerGlobalCheckinClosedLoop({...collectDomainExecution(),taskInstanceId:evidenceSession.taskId,acceptance:evidenceSession.task.acceptance});if(result){evidenceSession.pendingParentReview=Boolean(result.pendingParentReview);evidenceSession.saved=!result.pendingParentReview;evidenceSession.seconds=getEvidenceElapsed();evidenceSession.startedAt=0;renderDomainExecution(getDomainNode(evidenceSession.nodeId),result.pendingParentReview?null:result);}return !!result;};
triggerGlobalCheckinClosedLoop=function(input){
  const state=getDomainState(),key=input?.taskInstanceId||input?.taskId||input?.taskKey,submissionDate=domainDate();
  const nodeId=key?.split('@')[0];const node=getDomainNode(nodeId);
  const resolved=resolveDomainTask(key);
  const earlySourceId=evidenceSession?.taskId===key?evidenceSession?.task.earlySourceId:'';
  const early=earlySourceId&&availableEarlyEvaluations(earlySourceId,submissionDate).find(task=>task.id===key);
  if(earlySourceId&&!early){showIslandToast('评估计划已变化，请重新选择。');return false;}
  const allowEarlyEval=input?.acceptance&&['goal','evaluate'].includes(node?.nodeType)&&resolved?.status==='scheduled';
  const task=early||(allowEarlyEval?{...resolved,status:'ready',acceptance:true}:(resolved||(input?.acceptance&&['goal','evaluate'].includes(node?.nodeType)?{id:key,nodeId:node.id,projectId:node.projectId,pavilionId:node.pavilionId,date:node.plannedDate||domainDate(),title:node.title,status:'ready',acceptance:true}:null)));
  if(!task)return false;
  if(!early&&!resolved&&task.nodeId&&task.id!==taskInstanceId(task.nodeId,task.date)){showIslandToast('任务排期已变化，请返回计划重新打开。');return false;}
  if(task.projectId){
    const targetProj=state.projects.find(p=>p.id===task.projectId);
    if(!targetProj||targetProj.isArchived||targetProj.moduleRemoved||['archived','cancelled','paused','ended'].includes(targetProj.status)){
      showIslandToast('该项目已暂停、结束或归档，无法提交新的执行记录。');
      return false;
    }
  }
  const existing=state.records.find(r=>r.validated===true&&(r.taskInstanceId===task.id||(task.nodeId&&domainRecordMatchesOccurrence(r,task.nodeId,task.date))));if(existing)return existing;
  if(!requireExecutionDate(task,submissionDate)||!['ready','completed'].includes(task.status))return false;
  if(task.bountyId){const b=state.bounties.find(x=>x.id===task.bountyId);if(!input.media?.some(m=>m.path&&['image','video'].includes(m.type))){showIslandToast('请先交一张照片或一段视频再提交哦');return false;}const merged=[...(b.evidence||[])];for(const m of input.media)if(!merged.some(old=>old.id===m.id))merged.push({...m});b.evidence=merged;b.evidencePath=merged[0].path;b.evidenceName=merged[0].name;b.evidenceUploaded=true;b.childReport=input.reflection||'';delete state.drafts[task.id];invalidateBountyVerification(b.id);domainEvent('bounty.evidence',b.id,'悬赏物证已交付，等待家长核验');renderBountyModalAndBillboard();showIslandToast('作品交好啦！请爸爸妈妈看看并写句鼓励吧。');return {id:domainId('submission'),...input,validated:false,pendingParentReview:true};}
  const source=getDomainNode(task.nodeId);if(!source)return false;
  const standard=evidenceSession?.taskId===task.id?(evidenceSession.planningNode||source):freezeExecutionPlanning(source,null);
  const hasSeries=standard.cardPayload?.metrics?.some(metric=>metric.indicatorId);
  const measurementDate=hasSeries?(input.measurementDate??submissionDate):undefined;
  if(hasSeries&&(!domainValidDate(measurementDate)||measurementDate>submissionDate)){
    const reason='请选择今天或更早的实际测量日期。',area=document.getElementById('domain-exec-errors');
    if(area)area.textContent=reason;showIslandToast(reason);return false;
  }
  const validation=validateDomainExecution(standard,input);if(!validation.valid){const area=document.getElementById('domain-exec-errors');if(area)area.textContent=validation.errors.join('；');showIslandToast(validation.errors[0]);return false;}
  const isEvaluate=standard.nodeType==='evaluate',evalAchieved=isEvaluate?Boolean(validation.goalAchieved):true;
  const record={...input,id:domainId('record'),taskInstanceId:task.id,taskId:task.id,nodeId:source.id,projectId:source.projectId,pavilionId:source.pavilionId,title:standard.title,sourceSnapshot:JSON.parse(JSON.stringify({title:standard.title,nodeType:standard.nodeType,projectId:standard.projectId,cardPayload:standard.cardPayload})),sourceProjectSnapshot:{id:task.projectId,title:state.projects.find(p=>p.id===task.projectId)?.title||'',pavilionId:task.pavilionId},date:submissionDate,scheduledDate:task.date,completedAt:new Date().toISOString(),validated:true,outcome:isEvaluate?(evalAchieved?'passed':'unmet'):'passed',...(isEvaluate?{goalAchieved:evalAchieved}:{}),metrics:validation.metrics,media:(input.media||[]).map(m=>({...m})),focusSeconds:Math.max(0,Math.floor(Number(input.focusSeconds)||0))};
  delete record.measurementDate;
  delete record.earlySourceNodeId;
  if(hasSeries)record.measurementDate=measurementDate;
  if(early)record.earlySourceNodeId=earlySourceId;
  appendNodeCheckinRecord(state,source,record);
  source.updatedAt=record.completedAt;source.status='completed';
  delete state.drafts[task.id];const project=state.projects.find(p=>p.id===source.projectId);project.completedDays=[...new Set(state.records.filter(r=>r.projectId===project.id).map(r=>r.date))];
  const eventDesc=isEvaluate?('完成目标评估《'+source.title+'》：结论为'+(evalAchieved?'目标已达成':'目标未达成')):'完成《'+source.title+'》：实际专注 '+Math.floor(record.focusSeconds/60)+' 分钟，物证 '+record.media.length+' 项';
  domainEvent('checkin.completed',record.id,eventDesc,{projectId:project.id,nodeId:source.id,recordId:record.id});
  const note=window.NOTE_STATE;for(const media of record.media)if(!note.mediaList.some(m=>m.id===media.id))note.mediaList.push({...media,sourceRecordId:record.id});
  note.todayFocusMinutes=state.records.filter(r=>r.date===domainDate()&&r.validated===true).reduce((sum,r)=>sum+r.focusSeconds,0)/60;
  saveCurrentProjectCanvasSnapshot();refreshDomainProjections();notifyIslandStateChanged();syncDomainMilestones();
  const pOrigin=standard.cardPayload?.principleOrigin;
  const linkedPrinciple=pOrigin&&typeof principleItem==='function'?principleItem(pOrigin.id):null;
  const principleProg=linkedPrinciple&&!linkedPrinciple.archived&&typeof principleStage==='function'&&principleStage(linkedPrinciple)==='probation'&&typeof principleVerificationProgress==='function'?principleVerificationProgress(state,linkedPrinciple):null;
  if(principleProg?.ready){
    showIslandToast('🎉 考察实践验证已全部达标！可进入行为规范页点击「通过实践验证 · 转入正式目录」。');
  }else if(isEvaluate){
    showIslandToast(evalAchieved?'🎉 目标评估已达成！可在评估卡片或下方点击「🏆 沉淀到成就馆」记入荣誉，也可以前往项目复盘。':'📋 目标评估已记录为「未达成」，后续的「项目复盘」已自动解锁，快去总结原因与改进办法吧！');
  }else if(principleProg&&principleProg.mode==='structured'){
    showIslandToast('太棒啦！考察践行已记录（'+principleProg.practiceCount+'/'+principleProg.requiredCount+' 次），继续坚持并完成末期评估与复盘即可转正。');
  }else{
    showIslandToast('太棒啦！这次打卡已经存进成长记录啦。');
  }
  return record;
};
closeExecCardPopupView=function(){document.getElementById('checkin-drawing-dialog')?.closeCheckinDrawing?.();saveExecutionDraft();evidenceSession=null;const container=document.getElementById('exec-popup-task-view');if(container){delete container.dataset.activeCheckinType;container.replaceChildren();}originalCloseExec();};
function precipitateGoalAchievement(node,record){
  if(!node||!['goal','evaluate'].includes(node.nodeType))return null;
  if(!record||record.validated!==true||record.goalAchieved===false||record.outcome==='unmet')return null;
  const state=getDomainState(),items=window.ACHIEVEMENT_STATE.cultivationItems;
  const milestoneKey=node.nodeType==='evaluate'?'goal-achieved:'+node.id:undefined;
  const existing=items.find(a=>a.sourceRecordId===record.id||(milestoneKey&&a.milestoneKey===milestoneKey)||(node.achievementId&&a.id===node.achievementId));
  if(existing){node.achievementId=existing.id;return existing;}
  const project=state.projects.find(p=>p.id===record.projectId),pavilion=record.sourceProjectSnapshot?.pavilionId||record.pavilionId||project?.pavilion||'study';
  const linkedGoal=node.nodeType==='evaluate'&&typeof resolveEvaluateGoalSource==='function'?resolveEvaluateGoalSource(node):null;
  const awardTitle=(node.nodeType==='evaluate'?(record.sourceSnapshot?.cardPayload?.targetGoalTitle||linkedGoal?.title):null)||record.sourceSnapshot?.title||record.title||node.title;
  const media=(record.media||[]).map(m=>({...m}));
  const award={id:domainId('achievement'),...(milestoneKey?{milestoneKey}:{}),achievementKind:'goal_achieved',date:record.date,title:awardTitle,projectType:pavilion,projectTypeLabel:PAVILION_META[pavilion]?.name||pavilion,projectName:record.sourceProjectSnapshot?.title||project?.title||'项目成就',sourceProjectId:record.projectId,sourceNodeId:record.nodeId,sourceGoalId:linkedGoal?.id||node.cardPayload?.targetGoalId||(node.nodeType==='goal'?node.id:null),sourceRecordId:record.id,icon:'🏆',metrics:(record.metrics||[]).map(m=>({name:m.name,target:m.targetValue??m.target??'',actual:m.actual,passed:m.passed!==false})),media,proof:media.map(m=>m.path).filter(Boolean).join('\n')||record.reflection||'目标评估指标全部达成',issuer:state.family?.guardianNames||'目标评估沉淀',desc:record.reflection||('项目《'+(record.sourceProjectSnapshot?.title||project?.title||'')+'》目标评估已全部达标！')};
  items.unshift(award);node.achievementId=award.id;
  domainEvent('achievement.created',award.id,'目标达成沉淀成就《'+award.title+'》',{projectId:record.projectId,nodeId:record.nodeId,recordId:record.id});
  updateAchieveWorkspaceLiveDOM();
  return award;
}
function syncDomainMilestones(){
  const state=getDomainState(),items=window.ACHIEVEMENT_STATE.cultivationItems;refreshBusinessMetrics();let changed=false;
  const add=(key,config,records)=>{
    if(!records.length||items.some(a=>a.milestoneKey===key))return;
    const latest=records[records.length-1],award={id:domainId('achievement'),milestoneKey:key,achievementKind:'milestone',date:domainDate(),sourceProjectId:latest.projectId||null,sourceNodeId:latest.nodeId||null,sourceRecordId:latest.id,sourceRecordIds:records.map(r=>r.id),projectType:latest.pavilionId||'cultivation',projectName:state.projects.find(p=>p.id===latest.projectId)?.title||'真实执行台账',icon:'🔥',media:latest.media||[],proof:'来源执行记录：'+records.map(r=>r.id).join('、'),...config};
    items.unshift(award);changed=true;domainEvent('achievement.created',award.id,'解锁真实里程碑《'+award.title+'》',{projectId:award.sourceProjectId,recordId:latest.id});
  };
  const days=window.USER_PROFILE_STATE.continuousDays;
  if(days>=19){const violationDates=new Set(),validRecords=state.records.filter(r=>r.validated===true&&!violationDates.has(r.date)),validDates=new Set(validRecords.map(r=>r.date)),protectedDates=new Set(window.USER_PROFILE_STATE.approvedFreezeDays||[]),chain=new Set();let cursor=domainDate();if(!validDates.has(cursor))cursor=domainShift(cursor,-1);
    for(let limit=0;limit<36600&&!violationDates.has(cursor)&&(validDates.has(cursor)||protectedDates.has(cursor));limit++,cursor=domainShift(cursor,-1))chain.add(cursor);
    const records=validRecords.filter(r=>chain.has(r.date));
    add('valid-streak:19',{title:'连续十九天真实践行',projectType:'cultivation',projectName:'真实执行台账',metrics:[{name:'连续有效日',target:'19天',actual:days+'天'}],desc:'依据有效执行日、共同确认违约及批准保护记录核验；保护日不增加有效天数。'},records);
  }
  if(changed)updateAchieveWorkspaceLiveDOM();return changed;
}
completeCheckinPageCard=submitRealExecution;handleExecPopupMainCheckin=submitRealExecution;completeTask=openDomainTask;handleNodeCheckin=function(btn,id){const task=resolveDomainTask(id);if(task)openDomainTask(task.id);};
showWeekTaskDetail=function(el){
  const task=resolveDomainTask(el.dataset.id||el.dataset.taskInstanceId);if(!task){showIslandToast('任务已调整，请刷新');return;}
  const row=taskForCalendar(task),modal=document.getElementById('task-detail-inspector-modal');
  for(const [id,value] of [['td-modal-title',task.title],['td-modal-pavilion-badge',row.pavilionBadge],['td-modal-instruction',row.instruction],['td-modal-evidence-content',row.evidence||'尚未提交'],['td-modal-reflection-content',row.reflection||'尚未提交'],['td-modal-time',row.time],['td-modal-duration',row.duration]]){const target=document.getElementById(id);if(target)target.textContent=value;}
  const expired=task.status!=='completed'&&!task.historical&&domainTaskExpired(task),actions=document.getElementById('td-modal-actions-right');
  const pill=document.getElementById('td-modal-status-pill');if(pill){
    pill.textContent=expired?'已过期 · 不可补卡':({completed:'✓ 已完成打卡',blocked:'待前置完成',scheduled:'未到计划日',attempted:'历史尝试',ready:'今日可执行'}[task.status]||'历史记录');
    pill.style.background=task.status==='completed'?'#16a34a':expired?'#fff0df':'#fff5df';pill.style.color=task.status==='completed'?'#fff':expired?'#9a5326':'#805b2a';
  }
  actions.innerHTML=expired?'<button class="ui-btn primary" disabled title="计划日已结束，不能补卡">已过期 · 不可补卡</button>':'<button class="ui-btn primary" onclick="'+escapeIslandText('closeTaskDetailModal();openDomainTask('+JSON.stringify(task.id)+')')+'">'+(task.status==='completed'||task.historical?'查看执行原件':'前往同一任务执行')+'</button>';
  modal.style.display='flex';
};
toggleExecPopupProjectNodesView=function(){const id=evidenceSession?.projectId;if(!id){showIslandToast('此契约没有规划项目');return;}const taskView=document.getElementById('exec-popup-task-view'),projectView=document.getElementById('exec-popup-project-view');isExecProjectNodesViewActive=!isExecProjectNodesViewActive;taskView.style.display=isExecProjectNodesViewActive?'none':'flex';projectView.style.display=isExecProjectNodesViewActive?'flex':'none';if(isExecProjectNodesViewActive)renderExecProjectAssociatedNodes();};
renderExecProjectAssociatedNodes=function(){const id=evidenceSession?.projectId,state=getDomainState(),container=document.getElementById('exec-project-cards-container');if(!container||!id)return;container.innerHTML=(state.nodesByProject[id]||[]).map(n=>'<div class="note-card-box"><h4>'+escapeIslandText(n.title)+'</h4><p>'+escapeIslandText(n.cardPayload.description)+'</p><p>前置：'+escapeIslandText(n.dependencies.map(dep=>getDomainNode(dep)?.title||dep).join('、')||'无')+'</p><button class="ui-btn" onclick="jumpToDomainSource(\''+id+'\',\''+n.id+'\')">查看源节点</button></div>').join('');document.getElementById('exec-project-svg-lines-group')?.replaceChildren();document.getElementById('exec-project-labels-layer')?.replaceChildren();};
function jumpToDomainSource(projectId,nodeId){closeExecCardPopupView();enterTertiaryWorkspace(projectId);const card=document.getElementById(nodeId);selectPlanningNode(card);if(card){card.style.boxShadow='0 0 0 4px #f59e0b';const z=window.tertiaryZoom||1;window.tertiaryPanX=40-parseFloat(card.style.left)*z;window.tertiaryPanY=60-parseFloat(card.style.top)*z;applyTertiaryTransform();}}
function reviewFollowupSource(node, state = getDomainState()) {
  const record = state.records.slice().reverse().find(r => r.nodeId === node.id && r.projectId === node.projectId && r.validated);
  const actions = (record ? record.improvementList || [] : node.cardPayload.improvementList)
    .filter(item => item.isChecked !== false && item.actionItem?.trim());
  const target = (state.nodesByProject[node.projectId] || []).find(item => item.nodeType === 'goal' &&
    item.cardPayload.derivedFrom?.nodeId === node.id && item.cardPayload.derivedFrom.recordId === (record?.id || null));
  return {record, actions, target};
}
deriveNodesFromReflectionCard=function(id,event){
  event?.stopPropagation();
  if(!planningWriteAllowed())return false;
  const state=getDomainState(),source=getDomainNode(id);
  if(source?.nodeType!=='review'||source.projectId!==window.currentTertiaryProjId)return false;
  const project=state.projects.find(p=>p.id===source.projectId),nodes=state.nodesByProject[source.projectId];
  if(!project||!nodes)return false;
  const {record,actions,target}=reviewFollowupSource(source,state);
  if(target){jumpToDomainSource(project.id,target.id);return 0;}
  if(!actions.length){showIslandToast('请先在复盘里填写至少一条提升行动。');return 0;}

  recordDomainHistory();
  source.groupId=source.groupId||domainId('group');source.groupRoot=source.id;
  const plannedDate=[domainDate(),project.startDate,source.plannedDate].filter(domainValidDate).sort().at(-1);
  const description=actions.length===1?actions[0].actionItem.trim()
    :actions.map((item,index)=>(index+1)+'. '+item.actionItem.trim()).join('\n');
  const goal=domainNode({
    title:actions.length===1?actions[0].actionItem.trim().slice(0,30):('下一阶段 · '+source.title).slice(0,30),
    nodeType:'goal',plannedDate,evidenceType:'none',groupId:source.groupId,groupRoot:source.id,
    cardPayload:{description,derivedFrom:{nodeId:source.id,recordId:record?.id||null,actionIds:actions.map(item=>item.id)}}
  },project);
  nodes.push(goal);
  const store=window.PROJECT_CANVAS_STORE[project.id];
  store.edges=[...(store.edges||[]),{id:domainId('edge'),sourceId:source.id,targetId:goal.id,type:'派生',label:'下一阶段目标'}];
  syncProjectDerivedDates(project,nodes);
  renderDomainCanvas(project.id);
  const card=document.getElementById(goal.id);if(card)placeCanvasNodeInFreeSpace(card);
  saveCurrentProjectCanvasSnapshot();
  jumpToDomainSource(project.id,goal.id);
  domainEvent('review.derived',id,'从复盘创建下一阶段目标《'+goal.title+'》',{projectId:project.id,nodeId:goal.id,recordId:record?.id});
  return 1;
};
depositGoalToAchievement=function(id,event){event?.stopPropagation();const node=getDomainNode(id);if(!node||!['goal','evaluate'].includes(node.nodeType))return false;const state=getDomainState(),record=[...state.records].reverse().find(r=>r.nodeId===id&&r.validated);if(!record){openGoalAcceptance(id);return false;}if(record.goalAchieved===false||record.outcome==='unmet'){showIslandToast('本次目标评估结论为「未达成」，暂不收录为成就；请先通过项目复盘改进，下次达成后再沉淀哦。');return false;}if(node.achievementId&&window.ACHIEVEMENT_STATE.cultivationItems.some(a=>a.id===node.achievementId)){openAchievementDetailModal('cultivation',node.achievementId);return true;}const award=precipitateGoalAchievement(node,record);if(!award)return false;if(node.projectId&&window.currentTertiaryProjId===node.projectId)renderDomainCanvas(node.projectId);if(evidenceSession?.nodeId===node.id&&evidenceSession.saved)renderDomainExecution(node,record,{});notifyIslandStateChanged();showIslandToast('🏆 已将《'+award.title+'》沉淀到成就馆「'+(award.projectTypeLabel||'荣誉')+'」分类！');return true;};
renderCultivationGroupsHtml=function(items){const keys=[...new Set(['study','dojo','cognition','cultivation',...Object.keys(PAVILION_META).filter(k=>k.startsWith('custom-')),...items.map(x=>x.projectType).filter(k=>k!=='treasury')])];return '<div class="achieve-projects-grid">'+keys.map(key=>{const meta=PAVILION_META[key]||{name:key,icon:'🏆'},list=items.filter(x=>x.projectType===key).sort((a,b)=>b.date.localeCompare(a.date));return '<section class="achieve-grid-cabinet"><h3>'+escapeIslandText(meta.icon+' '+meta.name)+' · '+list.length+'项</h3>'+list.map(a=>'<div class="achieve-compact-tile"><strong>'+escapeIslandText(a.title)+'</strong><p>'+escapeIslandText(a.date)+'</p><button class="ui-btn" onclick="openAchievementDetailModal(\'cultivation\',\''+a.id+'\')">原件与指标</button><button class="ui-btn" onclick="jumpFromAchieveToProjectWorkspace(\''+a.projectType+'\',\''+a.id+'\')">定位源项目</button></div>').join('')+'</section>';}).join('')+'</div>';};
jumpFromAchieveToProjectWorkspace=function(type,id){const award=window.ACHIEVEMENT_STATE.cultivationItems.find(a=>a.id===id);closeAchievementDetailModal();if(award?.sourceProjectId){jumpToDomainSource(award.sourceProjectId,award.sourceNodeId);return;}if(type==='note'){enterSecondaryWorkspace('note','specialized');return;}enterSecondaryWorkspace(type,'gantt');showIslandToast('这条旧荣誉没有源项目标识，已打开所属场馆');};
const domainOldAchievementBody=renderAchievementModalBody;
renderAchievementModalBody=function(type,item){const media=item.media||[];return '<div class="note-card-box"><h3>'+escapeIslandText(item.title)+'</h3><p>来源：'+escapeIslandText(item.projectName||item.categoryLabel||'生活记录')+'</p><p>'+escapeIslandText(item.desc||'')+'</p>'+(item.metrics||[]).map(m=>'<p>'+escapeIslandText(m.name)+'：目标 '+escapeIslandText(m.target)+'；实测 '+escapeIslandText(m.actual)+'</p>').join('')+media.map(m=>'<button class="ui-btn" onclick="openDomainMedia(\''+m.id+'\')">'+escapeIslandText(m.name)+'</button>').join('')+'<p>记录日期：'+escapeIslandText(item.date)+'</p>'+(item.sourceProjectId?'<button class="ui-btn" onclick="jumpFromAchieveToProjectWorkspace(\''+item.projectType+'\',\''+item.id+'\')">定位源项目与节点</button>':'')+'<button class="ui-btn" onclick="exportDomainAchievement(\''+item.id+'\')">导出成果档案</button></div>';};
async function persistDomainMedia(file){let mime=file.type||'';if(!mime){const ext=(String(file.name||'').split('.').pop()||'').toLowerCase();const map={png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',gif:'image/gif',bmp:'image/bmp',mp4:'video/mp4',mov:'video/quicktime',webm:'video/webm',mp3:'audio/mpeg',m4a:'audio/mp4',wav:'audio/wav',ogg:'audio/ogg',aac:'audio/aac'};mime=map[ext]||'';if(mime&&typeof File==='function')file=new File([file],file.name||'attachment.'+ext,{type:mime});}if(!/^(image|video|audio)\//.test(mime))throw new Error('请选择照片、视频或录音文件哦');if(file.size>200*1024*1024)throw new Error('文件超过 200 MB 啦，换一个小一点的吧');const saved=await window.__saveIslandAttachment(file);const media={id:domainId('media'),path:saved.path,name:file.name,type:mime.split('/')[0],mime,size:file.size,uploadedAt:new Date().toISOString()};if(media.type!=='image'){media.duration=await new Promise(resolve=>{const element=document.createElement(media.type);const url=URL.createObjectURL(file),finish=value=>{URL.revokeObjectURL(url);resolve(value);};element.onloadedmetadata=()=>finish(Number.isFinite(element.duration)?element.duration:null);element.onerror=()=>finish(null);setTimeout(()=>finish(null),3000);element.src=url;});}return media;}
function allDomainMedia(){const s=getDomainState();return [...s.records.flatMap(r=>r.media||[]),...s.bounties.flatMap(b=>b.evidence||[]),...Object.values(s.drafts).flatMap(d=>d.media||[]),...window.NOTE_STATE.mediaList,...window.NOTE_STATE.historyEntries.flatMap(e=>e.media||[]),...[...window.ACHIEVEMENT_STATE.accidentalItems,...window.ACHIEVEMENT_STATE.cultivationItems].flatMap(a=>a.media||[]),...(evidenceSession?.media||[])];}
function openDomainMedia(id){const media=allDomainMedia().find(m=>m.id===id);if(!media?.path){showIslandToast('这条旧记录没有附件原件');return false;}if(media.type==='board')return openCheckinBoardPreview(media);const modal=document.getElementById('note-media-preview-modal'),body=document.getElementById('note-preview-modal-body');body.replaceChildren();const el=document.createElement(media.type==='image'?'img':media.type);el.src=window.__islandAttachmentUrl(media.path);el.style.cssText='max-width:100%;max-height:65vh';if(media.type!=='image')el.controls=true;body.appendChild(el);document.getElementById('note-preview-modal-title').textContent=media.name;modal.style.zIndex='26000';modal.style.display='flex';return true;}
openNoteMediaPreviewModal=openDomainMedia;
handleAccidentalImageUpload=async function(input){const file=input.files?.[0];if(!file)return;try{window.__accidentalDomainMedia=await persistDomainMedia(file);const preview=document.getElementById('achieve-acc-image-preview');preview.textContent='已保存原件：'+file.name;preview.style.display='block';}catch(error){showIslandToast(error.message);}};
submitRegisterAccidentalAchievement=function(){const title=document.getElementById('achieve-acc-title').value.trim(),desc=document.getElementById('achieve-acc-desc').value.trim(),date=document.getElementById('achieve-acc-date').value;if(title.length<2||title.length>30||desc.length<20||desc.length>300||!domainValidDate(date)||date>domainDate()||!window.__accidentalDomainMedia||!['image','video'].includes(window.__accidentalDomainMedia.type)){showIslandToast('请填写2～30字标题、20～300字描述、真实日期并上传照片或视频原件');return false;}const media=window.__accidentalDomainMedia;const item={id:domainId('achievement'),date,title,desc,category:document.getElementById('achieve-acc-category').value,issuer:document.getElementById('achieve-acc-issuer').value.trim(),image:media.path,media:[media]};window.ACHIEVEMENT_STATE.accidentalItems.unshift(item);window.__accidentalDomainMedia=null;closeRegisterAccidentalAchievementModal();updateAchieveWorkspaceLiveDOM();domainEvent('achievement.accidental',item.id,'记录生活高光《'+title+'》');return true;};

function sealDomainJournal(draft=false){const note=window.NOTE_STATE,today=ensureBusinessDate(),text=document.getElementById('note-journal-textarea')?.value??note.journalText;if(!draft&&(text.trim().length<30||text.length>500)){showIslandToast('封存随笔须为30～500字；短随笔会自动保留草稿');return false;}const index=note.historyEntries.findIndex(e=>e.date===today),previous=index>=0?note.historyEntries[index]:null;const entry={id:previous?.id||'entry-'+today,date:today,text,mood:note.currentMood,energy:note.currentEnergy,autoLogs:[...note.todayAutoLogs],media:[...note.mediaList],draft,updatedAt:new Date().toISOString(),versions:[...(previous?.versions||[]),...(previous?[{text:previous.text,savedAt:previous.updatedAt}]:[])]};if(index>=0)note.historyEntries.splice(index,1,entry);else note.historyEntries.unshift(entry);note.journalText=text;notifyIslandStateChanged();return entry;}
saveNoteDailyEntry=function(){const entry=sealDomainJournal();if(!entry)return false;const target=document.getElementById('note-history-list');if(target)target.innerHTML=renderNoteHistoryEntriesHtml();domainEvent('journal.sealed',entry.id,'封存 '+entry.date+' 的心流随记');showIslandToast('当日随记已封存');return true;};
renderNoteMediaGalleryHtml=function(){return window.NOTE_STATE.mediaList.map(m=>'<div class="note-history-card"><button class="ui-btn" onclick="openDomainMedia(\''+m.id+'\')">'+escapeIslandText(m.name)+'</button><span>'+escapeIslandText(m.duration==null?'时长未读取':Math.round(m.duration)+'秒')+'</span><button class="ui-btn" onclick="removeNoteMedia(\''+m.id+'\')">移除</button></div>').join('');};
