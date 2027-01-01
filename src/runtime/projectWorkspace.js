// Module-scoped project lists, lifecycle projections and synchronized timeline panes.
let projectWorkspaceScope=null,projectWorkspaceRange=null,projectWorkspaceView='list';
function scopedWorkspaceProjects(){return getDomainState().projects.filter(p=>!p.moduleRemoved&&projectBelongsToModule(p,currentWsPavilion,PAVILION_META));}
const projectActionIcons={
  edit:'<path d="m15 4 5 5M4 20l5-1L20 8a2 2 0 0 0-5-5L4 14z"/>',
  mindmap:'<rect x="2" y="9" width="6" height="6" rx="1"/><rect x="16" y="2" width="6" height="6" rx="1"/><rect x="16" y="16" width="6" height="6" rx="1"/><path d="M8 12h4m4-7h-4v14h4"/>',
  archive:'<rect x="3" y="3" width="18" height="5" rx="1"/><path d="M5 8v12h14V8m-10 4h6"/>',
  unarchive:'<path d="M4 10v10h16V10M3 6h5m8 0h5M12 15V2m-4 4 4-4 4 4"/>',
  principle:'<path d="M12 5C8 2 3 3 2 4v16c3-2 7-2 10 0 3-2 7-2 10 0V4c-1-1-6-2-10 1zm0 0v15"/>',
  pause:'<path d="M8 4v16M16 4v16"/>',
  resume:'<path d="m7 3 14 9-14 9z"/>',
  end:'<rect x="4" y="4" width="16" height="16" rx="3"/>',
  mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 6 9 7 9-7"/>',
  more:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>'
};
function projectRowAction(label,action,extra='',disabled=false,icon='edit'){
  const hint=label+(disabled?'：全部执行节点验收通过后可归档':'');
  return '<button type="button" class="gantt-op-btn modal-3d-btn parchment project-row-action '+extra+'" data-project-action="'+icon+'" aria-label="'+escapeIslandText(label)+'" title="'+escapeIslandText(hint)+'" onclick="'+escapeIslandText(action)+'"'+(disabled?' disabled':'')+'><svg class="project-action-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+(projectActionIcons[icon]||projectActionIcons.edit)+'</svg><span class="project-action-label">'+escapeIslandText(label)+'</span></button>';
}
function projectWorkspaceActions(p,s){
  const archived=s.key==='archived',stopped=['paused','ended'].includes(s.key);
  let actions=projectRowAction('编辑','openEditProjectModal('+JSON.stringify(p.id)+')')+projectRowAction(s.key==='adjustment'?'调整脑图排期':'脑图','enterTertiaryWorkspace('+JSON.stringify(p.id)+')','',false,'mindmap')+(!stopped||s.complete?projectRowAction(archived?'解除归档':'归档','toggleProjectArchive('+JSON.stringify(p.id)+')','',!archived&&!s.complete,archived?'unarchive':'archive'):'');
  if(s.complete||archived)actions+=projectRowAction('总结为规范','openPrincipleModuleFlow('+JSON.stringify(p.pavilion)+',\'\','+JSON.stringify(p.id)+')','',false,'principle');
  if(!archived&&!s.complete)actions+=projectRowAction(stopped?'继续探索':'暂停','setGrowthProjectStatus('+JSON.stringify(p.id)+','+JSON.stringify(stopped?'active':'paused')+')','',false,stopped?'resume':'pause')+(s.key!=='ended'?projectRowAction('结束这次探索','openGrowthProjectEnd('+JSON.stringify(p.id)+')','is-end',false,'end'):'');
  return actions;
}
function openChildProjectActions(id){
  const p=scopedWorkspaceProjects().find(item=>item.id===id);if(!p)return false;
  growthDialog('child-project-actions','计划的其他操作','<h3>'+escapeIslandText(p.title)+'</h3><p>继续安排、暂停或收起来，都不会删除以前的记录。</p><div class="child-project-actions">'+projectWorkspaceActions(p,computeProjectProgressAndStatus(p))+
    projectRowAction('寄信分享项目汇总','openProjectCompletionMail('+JSON.stringify(p.id)+')','',false,'mail')+'</div>'+growthReadOnlyMedia((p.lifecycleHistory||[]).flatMap(event=>event.media||[])));
  document.querySelectorAll('#child-project-actions .project-row-action').forEach(button=>button.addEventListener('click',()=>closeGrowthDialog('child-project-actions')));return true;
}
function renderProjectWorkspace(){
  const main=document.getElementById('ws-gantt-main-container'),table=document.getElementById('gantt-table-rows'),header=document.getElementById('gantt-timeline-header'),rows=document.getElementById('gantt-timeline-rows');if(!main||!table||!header||!rows)return;
  const changed=projectWorkspaceScope!==currentWsPavilion;if(changed){projectWorkspaceScope=currentWsPavilion;currentGanttStatus='all';}
  currentGanttCategory='all';main.classList.add('module-project-workspace');main.dataset.pavilionId=currentWsPavilion;main.dataset.projectView=projectWorkspaceView;
  document.getElementById('gantt-category-filters').hidden=true;
  const state=getDomainState(),all=scopedWorkspaceProjects(),summary=new Map(all.map(p=>[p.id,computeProjectProgressAndStatus(p)])),counts={all:all.length};
  for(const key of Object.keys(projectStateLabels))counts[key]=all.filter(p=>summary.get(p.id).key===key).length;
  const selected=projectStateKey(currentGanttStatus),filters=document.getElementById('gantt-status-filters');
  filters.innerHTML='<span class="gantt-filter-label">状态</span>'+[['all','全部'],...Object.entries(projectStateLabels)].map(([key,label])=>'<button type="button" class="gantt-status-pill modal-3d-btn parchment'+(key===selected?' is-active':'')+'" data-status="'+(key==='all'?'all':label)+'" data-status-key="'+key+'" aria-pressed="'+(key===selected)+'" onclick="filterGanttStatus('+escapeIslandText(JSON.stringify(label==='全部'?'all':label))+')">'+label+' (<span id="count-'+key+'">'+counts[key]+'</span>)</button>').join('');
  const active=document.getElementById('ws-top-active-count');if(active)active.textContent=counts.exec+' 个';
  const projects=all.filter(p=>selected==='all'||summary.get(p.id).key===selected),left=document.getElementById('gantt-table-rows'),right=document.getElementById('gantt-timeline-col'),oldTop=changed?0:left.scrollTop,oldLeft=changed?0:right.scrollLeft;
  document.querySelector('#gantt-table-col .gantt-table-header').innerHTML='<div>项目与说明</div><div>周期与进度</div><div>状态</div><div>操作</div>';
  table.innerHTML=projects.map(p=>{
    const s=summary.get(p.id);
    const actions=isChildSimpleMode()?projectRowAction('打开计划','enterTertiaryWorkspace('+JSON.stringify(p.id)+')','project-row-primary',false,'mindmap')+projectRowAction('更多操作','openChildProjectActions('+JSON.stringify(p.id)+')','',false,'more'):projectWorkspaceActions(p,s);
    const start=escapeIslandText(s.planStartDate),end=escapeIslandText(s.planEndDate),title=escapeIslandText(p.title);
    const cycleHtml=s.planFromMindmap
      ? '<span class="project-row-cycle" title="周期根据脑图排期计算"><time datetime="'+start+'">'+start+'</time> 至 <time datetime="'+end+'">'+end+'</time> · '+s.planDays+' 天</span>'
      : '<span title="进入脑图添加规划卡片后自动确定周期">待脑图排期</span>';
    const reassessments=s.supersededInstances?'<br>'+s.supersededInstances+' 项已由复评替代':'';
    return '<article class="gantt-project-row" data-project-id="'+escapeIslandText(p.id)+'" data-project-state="'+s.key+'"><div class="project-row-title"><strong title="'+title+'">'+title+'</strong><p title="'+escapeIslandText(p.desc||p.description||'')+'">'+escapeIslandText(p.desc||p.description||'尚未填写说明')+'</p></div><div class="project-row-dates">'+cycleHtml+'<strong>验收 '+s.progress+'%</strong><small>'+s.completedNodesCount+'/'+s.totalNodesCount+' 验收节点<br>'+s.completedInstances+'/'+s.totalInstances+' 计划实例'+reassessments+'</small></div><div class="project-row-status"><span class="project-state-pill state-'+s.key+'">'+s.status+'</span><small>'+escapeIslandText(s.reason)+'</small></div><div class="project-row-actions">'+actions+'</div></article>';
  }).join('')||'<p class="project-list-empty">'+(all.length?'当前状态没有项目，可选择“全部”查看。':'这个模块还没有项目，可以从上方新增一个探索计划。')+'</p>';
  const range=projectWorkspaceRange=projectTimelineRange(projects,state.records,domainDate(),state.nodesByProject),width=range.buckets.length*38;
  main.style.setProperty('--project-timeline-width',width+'px');window.domainGanttRangeStart=range.start;
  header.innerHTML='<div class="project-timeline-name project-timeline-name-header">项目</div><div class="gantt-month-row">'+escapeIslandText(range.start+' ～ '+range.end+' · 每格一'+range.unitLabel)+'</div><div class="gantt-day-row">'+range.buckets.map(b=>'<div class="gantt-day-cell'+(b.today?' is-today':'')+'" title="'+b.start+' ～ '+b.end+'">'+b.label+'</div>').join('')+'</div>';
  rows.innerHTML=projects.map(p=>'<div class="gantt-timeline-row" data-project-id="'+escapeIslandText(p.id)+'"><div class="project-timeline-name" title="'+escapeIslandText(p.title)+'"><span>'+escapeIslandText(p.title)+'</span></div>'+projectTimelineCells(p,state.nodesByProject[p.id]||[],state.records,range).map((cell,index)=>{
    if(!cell.inside&&!cell.recordIds.length)return '';
    const done=cell.planned>0&&cell.completed===cell.planned,partial=cell.completed>0&&!done,inactive=['paused','ended','archived'].includes(summary.get(p.id).key),label=done?'✓':partial?cell.completed+'/'+cell.planned:cell.planned?(range.unit==='day'?cell.start.slice(-2):'…'):cell.recordIds.length?'·':'—';
    const title=cell.start+(cell.end!==cell.start?' ～ '+cell.end:'')+'：计划验收 '+cell.completed+'/'+cell.planned+' 项，实际提交 '+cell.actual+' 条'+(cell.superseded?'，'+cell.superseded+' 项旧评估已由复评替代':'')+(inactive?'；当前停止派发':'');
    return '<button type="button" class="gantt-day-square '+(done?'sq-done':partial?'sq-partial':cell.planned?'sq-pending':'sq-no-plan')+(cell.today?' sq-today':'')+(inactive&&!done?' sq-inactive':'')+'" data-id="'+escapeIslandText(p.id)+'" data-date="'+cell.start+'" data-period-end="'+cell.end+'" style="left:calc(var(--project-name-gutter) + '+(index*38+4)+'px)" title="'+escapeIslandText(title)+'" aria-label="'+escapeIslandText(p.title+'，'+title)+'" onclick="openProjectTimelinePeriod('+escapeIslandText(JSON.stringify(p.id)+','+JSON.stringify(cell.start)+','+JSON.stringify(cell.end))+')">'+label+'</button>';
  }).join('')+'</div>').join('');
  installProjectWorkspaceControls(main);bindProjectPaneScrolling();left.scrollTop=right.scrollTop=oldTop;right.scrollLeft=oldLeft;
  if(changed)requestAnimationFrame(()=>{if(projectWorkspaceScope===currentWsPavilion)scrollProjectTimelineToday(false);});
  const tip=main.querySelector('.gantt-footer-tips');if(tip)tip.textContent='每格一'+range.unitLabel+'；横向滚动可查看完整周期。✓ 表示该格计划实例全部通过，部分完成单独标记；点击可回看原始记录。';
  return {scope:currentWsPavilion,counts,projectIds:projects.map(p=>p.id),range};
}
function installProjectWorkspaceControls(main){
  if(!main.querySelector('.project-mobile-views')){
    const views=document.createElement('div');views.className='project-mobile-views';views.setAttribute('role','tablist');views.setAttribute('aria-label','项目显示方式');views.innerHTML=['list','timeline'].map((mode,index)=>'<button type="button" class="modal-3d-btn parchment" role="tab" data-project-view="'+mode+'" onclick="setProjectWorkspaceView(\''+mode+'\')">'+(index?'甘特图':'项目列表')+'</button>').join('');main.querySelector('.ws-gantt-toolbar').appendChild(views);
  }
  main.querySelectorAll('.project-mobile-views button').forEach(button=>button.setAttribute('aria-selected',String(button.dataset.projectView===projectWorkspaceView)));
  const launcher=document.getElementById('batch-project-launcher');if(launcher){launcher.className='gantt-action-tool modal-3d-btn parchment';launcher.onclick=()=>openBatchProjectManager(currentWsPavilion);}
  const actionsBar=main.querySelector('.gantt-toolbar-actions');
  if(actionsBar&&!document.getElementById('project-induce-principle-btn')){
    const induce=document.createElement('button');induce.type='button';induce.id='project-induce-principle-btn';induce.className='gantt-action-tool modal-3d-btn parchment';induce.textContent='📜 归纳为行为规范';induce.title='把本模块的真实经历沉淀为个人行为规范';induce.onclick=()=>openPrincipleModuleFlow(currentWsPavilion);actionsBar.appendChild(induce);
  }
}
function setProjectWorkspaceView(view){
  const before=projectWorkspaceView,from=document.getElementById(before==='timeline'?'gantt-timeline-col':'gantt-table-rows'),top=from.getBoundingClientRect().top+(before==='timeline'?54:0);
  const visible=[...from.querySelectorAll('[data-project-id]')].find(row=>row.getBoundingClientRect().bottom>top+1),id=visible?.dataset.projectId;
  projectWorkspaceView=view==='timeline'?'timeline':'list';const main=document.getElementById('ws-gantt-main-container');main.dataset.projectView=projectWorkspaceView;installProjectWorkspaceControls(main);
  applyPavilionWallpaper();
  const target=document.getElementById(projectWorkspaceView==='timeline'?'gantt-timeline-col':'gantt-table-rows'),row=[...target.querySelectorAll('[data-project-id]')].find(r=>r.dataset.projectId===id);
  if(row)target.scrollTop+=row.getBoundingClientRect().top-target.getBoundingClientRect().top-(projectWorkspaceView==='timeline'?54:0);
}
function bindProjectPaneScrolling(){
  const left=document.getElementById('gantt-table-rows'),right=document.getElementById('gantt-timeline-col');if(!left||!right||left.dataset.projectScrollBound)return;left.dataset.projectScrollBound='true';
  for(const [source,target]of [[left,right],[right,left]])source.addEventListener('scroll',()=>{if(source.getClientRects().length&&target.getClientRects().length&&Math.abs(target.scrollTop-source.scrollTop)>1)target.scrollTop=source.scrollTop;},{passive:true});
}
function scrollProjectTimelineToday(smooth=true){const column=document.getElementById('gantt-timeline-col'),range=projectWorkspaceRange;if(!column||!range)return;const index=range.buckets.findIndex(b=>b.today),gutter=parseFloat(getComputedStyle(column).getPropertyValue('--project-name-gutter'))||0;column.scrollTo({left:Math.max(0,gutter+Math.max(0,index)*38-column.clientWidth/2),behavior:smooth?'smooth':'instant'});}
function openProjectTimelinePeriod(projectId,start,end){
  const state=getDomainState(),project=state.projects.find(p=>p.id===projectId);if(!project||!domainValidDate(start)||!domainValidDate(end)||end<start)return false;
  const records=state.records.filter(r=>r.projectId===projectId&&((r.date>=start&&r.date<=end)||(projectRecordPlanDate(r)>=start&&projectRecordPlanDate(r)<=end)));
  growthDialog('domain-day-records',project.title+' · '+start+(end!==start?' ～ '+end:''),'<p>计划日与实际提交日分别保留，补做不会改成另一日完成。</p>'+records.map(r=>'<article class="growth-story-card"><h3>'+escapeIslandText(r.title||r.sourceSnapshot?.title||'一次执行')+'</h3><p>计划日 '+escapeIslandText(projectRecordPlanDate(r))+' · 实际提交 '+escapeIslandText(r.date)+'</p><p>'+escapeIslandText(r.reflection||'')+'</p>'+growthAction('查看原始记录','openDomainRecord('+JSON.stringify(r.id)+')',true)+'</article>').join('')+(!records.length?'<p>这个时段尚无原始执行记录。</p>':''));return true;
}
filterGanttStatus=function(value){currentGanttStatus=projectStateKey(value);renderGanttChart();};
filterGanttCategory=function(){currentGanttCategory='all';renderGanttChart();};
const projectEnterSecondary=enterSecondaryWorkspace;
enterSecondaryWorkspace=function(id,...args){if(id!==currentWsPavilion)currentGanttStatus='all';return projectEnterSecondary(id,...args);};
toggleProjectArchive=function(id){
  const p=getDomainState().projects.find(p=>p.id===id);if(!p||!planningWriteAllowed())return false;
  const archived=p.isArchived||p.status==='archived';if(!archived&&!computeProjectProgressAndStatus(p).complete){showIslandToast('全部执行节点验收通过后才可归档；也可以暂停或结束探索。');return false;}
  p.isArchived=!archived;p.archivedAt=p.isArchived?new Date().toISOString():null;if(archived&&p.status==='archived')p.status=p.lifecycleBeforeArchive||'active';
  refreshDomainProjections();renderGanttChart();domainEvent('project.archived',id,p.isArchived?'归档项目《'+p.title+'》':'解除项目归档《'+p.title+'》',{projectId:id});
  if(p.isArchived){
    growthDialog('project-archive-bridge','🎉 项目《'+p.title+'》已结业归档',
      '<p>一路坚持完成这个项目真棒！要不要顺手把这次项目里的收获沉淀成一条《个人行为规范》，或者写封信分享给爸爸妈妈？（随时可跳过）</p>'
      +'<div class="mailbox-toolbar">'
      +growthAction('📜 总结本项目为行为规范','closeGrowthDialog(\'project-archive-bridge\');openPrincipleModuleFlow('+JSON.stringify(p.pavilion)+',\'\','+JSON.stringify(p.id)+')')
      +growthAction('📮 寄信分享项目汇总','openProjectCompletionMail('+JSON.stringify(p.id)+')',true)
      +growthAction('先跳过，稍后再说','closeGrowthDialog(\'project-archive-bridge\')',true)
      +'</div>');
  }
  return true;
};
function confirmGrowthProjectEnd(id){const modal=document.getElementById('growth-project-end'),p=getDomainState().projects.find(p=>p.id===id);if(!modal||modal.dataset.projectId!==id||!p||modal.dataset.projectToken!==projectBatchToken(p)){showIslandToast('项目状态已变化，请关闭后重新确认。');return false;}return setGrowthProjectStatus(id,'ended');}
// Recalculate the visible list on same-day writes as well as on midnight refresh.
const projectRefreshProjections=refreshDomainProjections;
refreshDomainProjections=function(...args){const result=projectRefreshProjections(...args);if(document.getElementById('ws-gantt-main-container')?.getClientRects().length)renderGanttChart();return result;};
