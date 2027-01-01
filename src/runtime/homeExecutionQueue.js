// Today's coverflow cards share the original five-type design and canonical task instances.
let homeExecutionDate=null;
function homeExecutionType(type){
  return ({goal:['🎯','我的目标','🌟 开始验收'],drill:['⚡','练一练','🌟 立即打卡'],habit:['🌿','每天的小习惯','🌿 开始做'],evaluate:['🏁','目标评估','🏁 开始评估'],review:['📝','回头想一想','✍️ 写下发现'],custom:['⚙️','自己安排的事','🌟 完成打卡'],bounty:['⚔️','悬赏挑战','看看这个挑战']})[type]||['⚡','今天要做的事','开始执行'];
}
function homeExecutionPanel(title,content,kind=''){
  return '<section class="home-execution-panel '+kind+'"><h4>'+title+'</h4>'+content+'</section>';
}
function homeExecutionCardHtml(task,node,project){
  const early=earlyEvaluationButton(node?.id,'card-graphic-pill home-early-eval');
  const meta=homeExecutionType(task.nodeType),state=getDomainState(),record=state.records.find(r=>r.id===task.recordId),blocked=task.status==='blocked',completed=task.status==='completed';
  const p=(task.nodeType==='evaluate'||record?.sourceSnapshot?freezeExecutionPlanning(node,record):node)?.cardPayload||{};
  const evalUnmet=Boolean(completed&&task.nodeType==='evaluate'&&(record?.outcome==='unmet'||record?.goalAchieved===false));
  const evalMet=Boolean(completed&&task.nodeType==='evaluate'&&!evalUnmet);
  const action='event.stopPropagation();'+(task.nodeType==='bounty'&&task.bountyId?'selectDomainBounty('+JSON.stringify(task.bountyId)+');openBountyModal()':blocked?(isChildSimpleMode()?'openChildBlockedTask('+JSON.stringify(task.id)+')':'jumpToDomainSource('+JSON.stringify(task.projectId)+','+JSON.stringify(task.nodeId)+')'):'openDomainTask('+JSON.stringify(task.id)+')');
  const button=(text,cls='')=>'<button type="button" class="card-graphic-pill '+cls+'" onclick="'+escapeIslandText(action)+'">'+text+'</button>';
  const description=p.description||state.bounties.find(b=>b.id===task.bountyId)?.criteria||'';
  if(isChildSimpleMode()){
    const next=blocked?'先看看要做什么':completed?(task.nodeType==='evaluate'?'查看评估记录':'看看记录'):'开始做',evidence=task.nodeType==='bounty'?'照片或视频':domainEvidenceLabel(p.evidenceType||'none');
    const checklist=(p.checklist||[]).slice(0,3).map(item=>'<li>'+escapeIslandText(item.title)+'</li>').join('');
    const blockedHint=blocked?'<p class="home-task-blocked">要先完成：'+escapeIslandText((node?.dependencies||[]).map(id=>getDomainNode(id)?.title||'前面的事').join('、'))+'</p>':'';
    const simpleState=blocked?'先做前面的事':evalUnmet?'📋 已评估 · 目标未达成':evalMet?'✓ 已评估 · 目标已达成':completed?'✓ 已做好':'今天要做';
    return '<header class="work-node-card-header"><span class="work-node-badge">'+meta[0]+' '+meta[1]+'</span><span class="work-node-title">'+escapeIslandText(task.title)+'</span></header><div class="home-task-origin">'+escapeIslandText(task.date)+' · '+simpleState+'</div><div class="work-node-body home-execution-content">'+(description?'<p>'+escapeIslandText(description.slice(0,140))+(description.length>140?'…':'')+'</p>':'')+(checklist?'<ul>'+checklist+'</ul>'+((p.checklist||[]).length>3?'<p>还有 '+(p.checklist.length-3)+' 件小事，点“开始做”查看。</p>':''):'')+(Number(p.plannedMinutes)>0?'<p>预计 '+Number(p.plannedMinutes)+' 分钟</p>':'')+'<p>需要留下：'+escapeIslandText(evidence)+'</p>'+blockedHint+'</div><footer class="home-execution-footer">'+button(next,'home-execution-primary')+early+'</footer>';
  }
  let body=description?'<p class="home-execution-description">'+escapeIslandText(description)+'</p>':'';
  if(task.nodeType==='goal'||task.nodeType==='evaluate'){
    const metrics=p.metrics||[];
    const criteria=p.acceptanceCriteria||'';
    body+=homeExecutionPanel(task.nodeType==='evaluate'?'🏁 待评估目标指标':'🎯 想做到什么','<div class="home-execution-columns"><span>指标名</span><span>目标标准</span></div>'+metrics.map(m=>'<div class="home-execution-metric"><span>'+escapeIslandText(m.name)+'</span><strong>'+escapeIslandText(m.targetValue)+'</strong></div>').join('')+(!metrics.length?'<p class="home-execution-muted">请在目标规划中设置验收指标</p>':''));
    if(criteria)body+=homeExecutionPanel('📋 验收标准','<p>'+escapeIslandText(criteria)+'</p>','is-dashed');
    if(task.date)body+='<div class="home-execution-deadline">📅 '+(task.nodeType==='evaluate'?'计划评估日':'计划验收日')+' <strong>'+escapeIslandText(task.date)+'</strong></div>';
    if(p.targetDeadline)body+='<div class="home-execution-deadline">⏳ 目标截止 <strong>'+escapeIslandText(String(p.targetDeadline).replace('T',' '))+'</strong></div>';
  }else if(task.nodeType==='drill'){
    if(Number(p.plannedMinutes||0)>0)body+='<div class="home-execution-focus"><span>⏱️ 计划专注时长</span><strong>'+Number(p.plannedMinutes||0)+' <small>分钟</small></strong></div>';
  }else if(task.nodeType==='habit'){
    body+=homeExecutionPanel('🌿 要做的小事','<ul class="home-execution-checklist">'+(p.checklist||[]).map(c=>'<li><span class="home-execution-check '+(record?.checklistResults?.[c.id]?'is-checked':'')+'" aria-hidden="true">'+(record?.checklistResults?.[c.id]?'✓':'□')+'</span><span>'+escapeIslandText(c.title)+'</span>'+(c.required!==false?'<small>必需</small>':'')+'</li>').join('')+'</ul>'+(!(p.checklist||[]).length?'<p class="home-execution-muted">请在习惯规划中设置具体行动</p>':''),'is-dashed');
  }else if(task.nodeType==='review'){
    body=homeExecutionPanel('📝 回头想一想','<p>'+escapeIslandText(record?.reflection||description||'回顾过程，记录发现与下一步改善。')+'</p>');
    body+=homeExecutionPanel('🚀 下次想试什么','<ol class="home-execution-improvements">'+(record?.improvementList||p.improvementList||[]).map(i=>'<li>'+escapeIslandText(i.actionItem)+'</li>').join('')+'</ol>'+(!(record?.improvementList||p.improvementList||[]).length?'<p class="home-execution-muted">执行时填写下一步具体行动</p>':''),'is-dashed');
  }else if(task.nodeType==='custom'){
    const types={text:'文字',number:'数字',boolean:'是 / 否',date:'日期'};
    body+=homeExecutionPanel('📋 需要填写什么',(p.customFieldsSchema||[]).map(f=>'<div class="home-execution-field"><span>'+escapeIslandText(f.label)+'</span><small>'+escapeIslandText(types[f.type]||f.type)+' · '+(f.required?'必填':'选填')+'</small></div>').join('')||'<p class="home-execution-muted">请在规划中维护需要填报的项目</p>','is-dashed');
  }
  const evidence=task.nodeType==='bounty'?'照片或视频原件':domainEvidenceLabel(p.evidenceType||'none');
  body+=homeExecutionPanel('📎 这次需要留下什么','<p>'+escapeIslandText(evidence)+'</p>'+button(blocked?'查看前置要求':completed?'📂 查看已交付内容':'📎 进入打卡页填写与提交','home-execution-delivery-button'),'home-execution-delivery');
  if(blocked)body+='<p class="home-task-blocked">请先完成：'+escapeIslandText((node?.dependencies||[]).map(id=>getDomainNode(id)?.title||'缺失的前置节点').join('、'))+'</p>';
  const status=blocked?'先做完前面的事':evalUnmet?'📋 已评估 · 目标未达成':evalMet?'✓ 已评估 · 目标已达成':completed?'✓ 今日已完成':'🟡 今日待打卡';
  const footerNote=task.nodeType==='drill'&&Number(p.plannedMinutes||0)>0?'预计专注：⏱️ '+Number(p.plannedMinutes||0)+' 分钟':evalUnmet?'📋 已记录未达成 · 可前往项目复盘':evalMet?'✓ 目标评估已达成':completed?'✓ 执行记录已保存':'👉 点击卡片进入打卡页面';
  return '<header class="work-node-card-header"><span class="work-node-badge">'+meta[0]+' '+meta[1]+'</span><span class="work-node-title">'+escapeIslandText(task.title)+'</span><span class="task-status-pill '+(blocked?'blocked':completed?'completed':'pending')+'">'+status+'</span></header><div class="home-task-origin">'+escapeIslandText(project?.title||'亲子契约')+' · 计划 '+escapeIslandText(task.date)+'</div><div class="work-node-body home-execution-content">'+body+'</div><footer class="home-execution-footer"><span>'+footerNote+'</span>'+button(blocked?'查看前置规划':completed?(task.nodeType==='evaluate'?'查看评估记录':'查看执行记录'):meta[2],'home-execution-primary')+early+'</footer>';
}
function renderHomeExecutionQueue(tasks,today){
  const deck=document.getElementById('day-card-deck');if(!deck)return;
  const activeId=deck.querySelector('.card-active')?.dataset.taskInstanceId;
  const queue=domainExecutionQueue(tasks,today),state=getDomainState();
  deck.querySelectorAll('.exec-task-card').forEach(card=>card.remove());
  for(const task of queue){
    const node=getDomainNode(task.nodeId),project=state.projects.find(p=>p.id===task.projectId);
    const card=document.createElement('div');card.id='exec-sync-'+task.id;card.className='exec-task-card tertiary-'+(task.nodeType==='review'?'reflection':task.nodeType==='bounty'?'drill':task.nodeType)+'-card home-execution-card';
    Object.assign(card.dataset,{taskId:task.id,taskInstanceId:task.id,nodeId:task.nodeId||'',projectId:task.projectId||'',pavilion:task.pavilionId,label:task.title,checkinType:task.nodeType,taskStatus:task.status,nodeType:task.nodeType});
    card.setAttribute('onclick','handleTaskCardClick(event,this.dataset.checkinType)');
    if(isChildSimpleMode()&&task.status==='blocked')card.setAttribute('onclick','openChildBlockedTask(this.dataset.taskId)');
    card.innerHTML=homeExecutionCardHtml(task,node,project);
    deck.appendChild(card);
  }
  let empty=document.getElementById('day-deck-empty-placeholder');
  if(!empty){
    empty=document.createElement('div');empty.id='day-deck-empty-placeholder';empty.className='exec-card-empty-placeholder';
    empty.innerHTML='<span aria-hidden="true">🏝️</span><h3></h3><p></p><button type="button" class="card-graphic-pill" onclick="openChildEmptyAction()">'+(isChildSimpleMode()?'✏️ 记一件事':'🧭 安排计划')+'</button>';deck.prepend(empty);
  }
  if(empty){
    const emptyButton=empty.querySelector('button');
    if(emptyButton){emptyButton.textContent=isChildSimpleMode()?'✏️ 记一件事':'🧭 安排计划';emptyButton.setAttribute('onclick','openChildEmptyAction()');emptyButton.onclick=()=>openChildEmptyAction();}
    empty.style.display=queue.length?'none':'flex';
    const future=tasks.filter(t=>t.date>today).sort((a,b)=>a.date.localeCompare(b.date))[0];
    const title=empty.querySelector('h3'),text=empty.querySelector('p');
    if(title)title.textContent=future?'还没到计划的日子':(isChildSimpleMode()?'今天没有安排要做的事':'今日暂无待办事项');
    if(text)text.textContent=future?'下一项计划：'+future.date+' · '+future.title+'。可以在计划里调整日期。':(isChildSimpleMode()?'今天没有安排也没关系，可以先记下一件想记住的小事。安排计划请点下方“更多”。':'到规划中添加练习、习惯或回顾，并选择“放到今天要做的事”。');
  }
  let summary=document.getElementById('home-execution-summary');
  if(!summary){summary=document.createElement('div');summary.id='home-execution-summary';summary.className='home-execution-summary';summary.setAttribute('aria-live','polite');document.getElementById('exec-subview-day')?.prepend(summary);}
  const counts=key=>queue.filter(t=>t.status===key).length;
  summary.textContent='今天要做 '+counts('ready')+' · 先做前面的事 '+counts('blocked')+' · 今日已完成 '+counts('completed');
  const activeIndex=queue.findIndex(t=>t.id===activeId);
  currentDayCardIndex=activeIndex>=0?activeIndex:Math.max(0,Math.min(currentDayCardIndex,queue.length-1));
  const dots=document.getElementById('exec-carousel-dots');
  if(dots)dots.innerHTML=queue.map((t,i)=>'<button type="button" class="pagination-dot-pill" aria-label="'+escapeIslandText('第'+(i+1)+'项：'+t.title)+'" onclick="goToDayCard('+i+')"><span class="dot-circle"></span><span class="dot-text">'+homeExecutionType(t.nodeType)[0]+' '+escapeIslandText(t.title.slice(0,6))+'</span></button>').join('');
  updateDayCarousel();homeExecutionDate=today;
}
const homeQueueSwitch=switchHomeGlobalView,homeQueueSubview=switchExecSubView;
switchHomeGlobalView=function(mode){homeQueueSwitch(mode);if(currentGlobalView==='exec')refreshDomainProjections();};
switchExecSubView=function(view){homeQueueSubview(view);if(view==='day')refreshDomainProjections();};
function refreshHomeExecutionDate(){
  if(document.visibilityState==='hidden')return;
  refreshExecutionDateAccess();if(homeExecutionDate===domainDate())return;
  refreshDomainProjections();notifyIslandStateChanged();
}
window.addEventListener('focus',refreshHomeExecutionDate);
window.addEventListener('pageshow',refreshHomeExecutionDate);
window.addEventListener('visibilitychange',refreshHomeExecutionDate,true);
setInterval(refreshHomeExecutionDate,30000);
