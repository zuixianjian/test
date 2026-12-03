// Reversible deletion removes only the planning entry, keeping its stable data origin.
let moduleManagerSession=null,moduleDeletePreview=null;
function moduleManagementAction(label,action,secondary=false,danger=false){return '<button type="button" class="modal-3d-btn '+(secondary?'parchment':'vermilion')+' module-manager-action'+(danger?' is-danger':'')+'" onclick="'+escapeIslandText(action)+'">'+escapeIslandText(label)+'</button>';}
function moduleManagementDialog(id,title,content){
  const modal=growthDialog(id,title,content);modal.classList.add('module-management-dialog','workbench-modal-backdrop','open');
  const sheet=modal.querySelector('.growth-sheet'),header=sheet.querySelector('header'),heading=header.querySelector('h2'),close=header.querySelector('button');sheet.classList.add('workbench-window');header.classList.add('workbench-header');
  const group=document.createElement('div');group.className='wb-title-group';const icon=document.createElement('div');icon.className='wb-icon';icon.textContent=id==='module-delete-dialog'?'🗑️':'🧩';const words=document.createElement('div');words.className='wb-title-texts';words.appendChild(heading);group.append(icon,words);close.className='wb-close-btn';close.textContent='✕';close.setAttribute('aria-label','关闭'+title);header.replaceChildren(group,close);modal.querySelector('.growth-sheet-body').classList.add('workbench-body');modal.querySelectorAll('input').forEach(input=>input.classList.add('add-module-text-input'));close.focus();return modal;
}
function installModuleManagement(){
  const state=getDomainState();reconcileModuleProjects(state,PAVILION_META);
  const toolbar=document.getElementById('home-top-graph-toolbar');if(toolbar&&!document.getElementById('module-management-launcher')){const button=document.createElement('button');button.type='button';button.id='module-management-launcher';button.className='a-my-island-graph-tool';button.innerHTML='<span class="a-my-island-graph-tool-icon">⚙️</span><span class="a-my-island-graph-tool-label">管理模块</span>';button.onclick=()=>openModuleManager('active');const add=toolbar.querySelector('[onclick="openAddModuleModal()"]');toolbar.insertBefore(button,add?.nextSibling||null);}
  for(const [id,meta]of Object.entries(PAVILION_META)){
    if(!id.startsWith('custom-'))continue;
    const node=document.getElementById('node-'+id);
    if(meta.isDeleted){node?.remove();if(window.PAVILION_CARDS)delete window.PAVILION_CARDS[id];for(const parentId of ['gantt-category-filters','proj-category-picker'])document.getElementById(parentId)?.querySelectorAll('[data-cat]').forEach(el=>{if(el.dataset.cat===meta.cat)el.remove();});continue;}
    window.PAVILION_CARDS=window.PAVILION_CARDS||{};window.PAVILION_CARDS[id]={id,name:meta.name,icon:meta.icon,category:meta.cat,description:meta.description};
    if(node){let button=node.querySelector('[data-module-delete]');if(!button){button=document.createElement('button');button.type='button';button.className='modal-3d-btn parchment custom-module-delete';button.dataset.moduleDelete=id;button.textContent='删除';button.onpointerdown=event=>event.stopPropagation();button.onclick=event=>{event.stopPropagation();openModuleDeleteDialog(id);};node.appendChild(button);}button.title='删除模块';button.setAttribute('aria-label','删除自定义模块《'+meta.name+'》');button.hidden=currentGlobalView!=='plan';}
  }
  queueCanvasNavigation('planning',true);
}
function openModuleManager(tab='active'){
  if(!planningWriteAllowed())return false;moduleManagerSession={tab:tab==='deleted'?'deleted':'active',query:''};
  moduleManagementDialog('module-manager-dialog','管理自定义模块','<p>只管理自己新增的模块。删除可恢复，项目与原始记录会保留。</p><div class="module-manager-tabs"><button type="button" class="modal-3d-btn parchment module-manager-tab" data-module-tab="active" onclick="setModuleManagerTab(\'active\')">使用中</button><button type="button" class="modal-3d-btn parchment module-manager-tab" data-module-tab="deleted" onclick="setModuleManagerTab(\'deleted\')">已删除</button></div><label class="growth-field">搜索模块<input id="module-manager-search" type="search" oninput="filterManagedModules()" placeholder="输入模块名称"></label><div id="module-manager-list"></div>');renderManagedModules();return true;
}
function setModuleManagerTab(tab){moduleManagerSession.tab=tab;renderManagedModules();}
function filterManagedModules(){moduleManagerSession.query=document.getElementById('module-manager-search').value.trim().toLocaleLowerCase();renderManagedModules();}
function renderManagedModules(){
  const s=moduleManagerSession;if(!s||!document.getElementById('module-manager-list'))return;
  document.querySelectorAll('[data-module-tab]').forEach(b=>{b.setAttribute('aria-pressed',String(b.dataset.moduleTab===s.tab));b.classList.toggle('is-active',b.dataset.moduleTab===s.tab);});
  const entries=Object.entries(PAVILION_META).filter(([id,m])=>id.startsWith('custom-')&&!!m.isDeleted===(s.tab==='deleted')&&(!s.query||m.name.toLocaleLowerCase().includes(s.query)));
  document.getElementById('module-manager-list').innerHTML=entries.map(([id,m])=>{const impact=customModuleImpact(getDomainState(),PAVILION_META,id);return '<article class="module-manager-row" data-module-id="'+escapeIslandText(id)+'"><div><h3>'+escapeIslandText(m.icon+' '+m.name)+'</h3><p>'+impact.projects+' 个项目 · '+impact.nodes+' 个节点 · '+impact.records+' 条原始记录</p>'+(m.isDeleted?'<small>已从地图移除，资料仍保留</small>':'')+'</div>'+moduleManagementAction(m.isDeleted?'恢复模块':'删除模块',m.isDeleted?'restoreManagedModule('+JSON.stringify(id)+')':'openModuleDeleteDialog('+JSON.stringify(id)+')',m.isDeleted)+'</article>';}).join('')||'<p>'+(s.tab==='deleted'?'没有已删除的自定义模块。':'没有匹配的自定义模块。')+'</p>';
}
function openModuleDeleteDialog(id){
  if(!planningWriteAllowed())return false;let impact;try{impact=customModuleImpact(getDomainState(),PAVILION_META,id);}catch(error){showIslandToast(error.message);return false;}if(impact.deleted)return false;
  captureDomainLayout();moduleDeletePreview={id,fingerprint:customModuleFingerprint(getDomainState(),PAVILION_META,id)};
  moduleManagementDialog('module-delete-dialog','删除这个自定义模块？','<h3>'+escapeIslandText(impact.name)+'</h3><p>将从规划地图移除这个模块；'+impact.projects+' 个项目、'+impact.nodes+' 个节点和 '+impact.records+' 条原始记录仍会保留，项目停止派发任务。</p><p>原有照片、录音、成果和随记不删除。以后可在“管理模块 → 已删除”恢复；原本暂停或结束的项目仍保持原状态。</p>'+(impact.activeChallenges?'<p>还有 '+impact.activeChallenges+' 个已揭榜的独立挑战，可从首页“进行中的挑战”继续处理，不会被删除。</p>':'')+'<p id="module-delete-error" role="alert"></p><div class="module-delete-actions">'+moduleManagementAction('取消','closeGrowthDialog(\'module-delete-dialog\')',true)+moduleManagementAction('删除模块，保留资料','confirmManagedModuleDeletion()',false,true)+'</div>');return impact;
}
function confirmManagedModuleDeletion(){
  const preview=moduleDeletePreview;if(!preview||!document.getElementById('module-delete-dialog')||!planningWriteAllowed())return false;let impact;
  if(customModuleImpact(getDomainState(),PAVILION_META,preview.id).projectIds.some(id=>mediaJobs.has('resource:'+id))){document.getElementById('module-delete-error').textContent='模块内有原件正在保存，请完成后重新查看再删除。';return false;}
  try{impact=removeCustomModule(getDomainState(),PAVILION_META,preview.id,preview.fingerprint);}catch(error){document.getElementById('module-delete-error').textContent=error.message;return false;}
  closeGrowthDialog('module-delete-dialog');moduleDeletePreview=null;installModuleManagement();
  const current=getDomainState().projects.find(p=>p.id===window.currentTertiaryProjId);if(current?.pavilion===impact.id||currentWsPavilion===impact.id){saveCurrentProjectCanvasSnapshot();window.currentTertiaryProjId=null;closeAddProjectModal();switchMainSection('island');switchHomeGlobalView('plan');}
  refreshDomainProjections();renderGanttChart();renderManagedModules();domainEvent('pavilion.deleted',impact.id,'删除规划模块《'+impact.name+'》，保留全部资料');showIslandToast('模块已删除，可在“管理模块 → 已删除”恢复。');return true;
}
function restoreManagedModule(id){
  if(!planningWriteAllowed())return false;
  let impact;try{impact=restoreCustomModule(getDomainState(),PAVILION_META,id);}catch(error){showIslandToast(error.message);return false;}
  restoreBusinessViews();refreshDomainProjections();renderGanttChart();renderManagedModules();domainEvent('pavilion.restored',id,'恢复规划模块《'+impact.name+'》');showIslandToast('模块已恢复，原项目状态与历史记录保持。');return true;
}
const modulesRestoreViews=restoreBusinessViews;
restoreBusinessViews=function(...args){reconcileModuleProjects(getDomainState(),PAVILION_META);const result=modulesRestoreViews(...args);installModuleManagement();return result;};
const modulesSwitchHome=switchHomeGlobalView;
switchHomeGlobalView=function(...args){const result=modulesSwitchHome(...args);installModuleManagement();return result;};
const modulesSecondary=enterSecondaryWorkspace,modulesTertiary=enterTertiaryWorkspace;
function deletedModuleNavigation(id){if(id?.startsWith('custom-')&&PAVILION_META[id]?.isDeleted){showIslandToast('这个模块已删除，恢复后可继续规划；历史记录仍可查看。');openModuleManager('deleted');return true;}return false;}
enterSecondaryWorkspace=function(id,...args){if(deletedModuleNavigation(id))return false;return modulesSecondary(id,...args);};
enterTertiaryWorkspace=function(id,...args){const p=getDomainState().projects.find(p=>p.id===id);if(p&&deletedModuleNavigation(p.pavilion))return false;return modulesTertiary(id,...args);};
const modulesConfirmProject=confirmAddNewProject;
confirmAddNewProject=function(...args){if(Object.values(PAVILION_META).some(m=>m.isDeleted&&m.cat===selectedNewProjCategory)){showIslandToast('所属模块已删除，请先恢复模块或选择其他分类。');return false;}return modulesConfirmProject(...args);};
