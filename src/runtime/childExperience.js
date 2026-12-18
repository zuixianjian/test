// A presentation preference, not a parent identity or a permission boundary.
function isChildSimpleMode(){return growthData().interfaceMode!=='full';}
function installChildExperience(){
  const root=document.querySelector('.youth-island-plugin-root')||document.body;
  root.classList.toggle('child-simple-mode',isChildSimpleMode());
  const launcher=document.getElementById('home-island-launcher');
  if(launcher&&!document.getElementById('launcher-btn-child-tools')){
    const button=document.createElement('button');button.type='button';button.id='launcher-btn-child-tools';button.className='a-my-island-plugin-launcher-button';button.onclick=openChildMoreTools;
    button.innerHTML='<span class="a-my-island-plugin-launcher-icon" aria-hidden="true">🧰</span><span class="a-my-island-plugin-launcher-label">更多</span>';button.title='其他记录与一起设置';launcher.appendChild(button);
  }
}
function openChildToday(){switchMainSection('island');switchHomeGlobalView('exec');switchExecSubView('day');}
function openChildRecords(kind='all'){
  saveGrowthJournalDraft();const result=enterSecondaryWorkspace('achieve','specialized');
  if(kind!=='all'&&typeof setSimpleHallCategory==='function'&&(simpleHallKindNames[kind]||(typeof achievementHallCategories==='function'&&achievementHallCategories().some(c=>c.id===kind)))){setSimpleHallCategory(kind);}return result;
}
function openChildEmptyAction(){if(isChildSimpleMode())return openGrowthObservation('self');switchHomeGlobalView('plan');}
function openChildBlockedTask(id){
  const task=domainTasks().find(item=>item.id===id),node=task&&getDomainNode(task.nodeId);if(!task)return false;
  const tasks=domainTasks(),dependencies=node?.dependencies||[];
  growthDialog('child-blocked-task','先做前面的事','<p>“'+escapeIslandText(task.title)+'”要等下面的事情完成后再做。</p>'+dependencies.map(id=>{
    const previous=getDomainNode(id),ready=tasks.filter(item=>item.nodeId===id&&['ready','overdue'].includes(item.status)).sort((a,b)=>a.date.localeCompare(b.date))[0];
    return '<article class="growth-story-card"><h3>'+escapeIslandText(previous?.title||'前面的安排需要确认')+'</h3>'+(ready?growthAction('去做这件事','closeGrowthDialog(\'child-blocked-task\');openDomainTask('+JSON.stringify(ready.id)+')',true):'<p>现在还不能开始，可以请大人一起看看安排。</p>')+'</article>';
  }).join('')+(dependencies.length?'':'<p>可以请大人一起看看计划安排。</p>'));return true;
}
function openChildMoreTools(){
  const simple=isChildSimpleMode();
  const body=simple
    ? '<div class="child-tool-grid">'
      +growthAction('📝 写日记',"openChildTool('journal')",true)
      +growthAction('❓ 古籍寻答',"openChildTool('question')",true)
      +growthAction('💰 记零用钱',"openChildTool('money')",true)
      +growthAction('📖 回看这一周',"openChildTool('review')",true)
      +growthAction('指标趋势',"openChildTool('indicators')",true)
      +'</div>'
      +'<details class="child-optional"><summary>和大人一起设置</summary><p>安排计划、商量约定时，可以请大人一起看。</p><div class="child-tool-grid">'
      +growthAction('🧭 安排计划',"openChildTool('plan')",true)
      +growthAction('🗓️ 周末15分钟共规划',"openChildTool('weekend')",true)
      +growthAction('🚩 亲子挑战',"openChildTool('bounty')",true)
      +growthAction('🖼️ 背景设置',"openChildTool('bg')",true)
      +growthAction('⚙️ 邮件中继配置',"openChildTool('mail_settings')",true)
      +growthAction('🔎 检索与邮件分享',"openChildTool('history')",true)
      +'</div><p>现在使用简单页面，底栏只保留常用入口；这里收纳其余功能，不与底栏重复。</p>'
      +growthAction('显示完整工具','setChildInterfaceMode("full")',true)
      +'<p class="growth-muted">只改变页面显示，不会删除记录；这不是家长身份验证。</p></details>'
    : '<p class="growth-muted">完整工具栏已显示全部常用入口，这里收纳底栏以外的家庭与检索功能：</p><div class="child-tool-grid">'
      +growthAction('指标趋势',"openChildTool('indicators')",true)
      +growthAction('🗓️ 周末15分钟共规划',"openChildTool('weekend')",true)
      +growthAction('⚙️ 邮件中继配置',"openChildTool('mail_settings')",true)
      +growthAction('🔎 检索与邮件分享',"openChildTool('history')",true)
      +'</div>'
      +'<div style="margin-top:12px;">'+growthAction('回到简单页面','setChildInterfaceMode("simple")',true)
      +'<p class="growth-muted">切回简单页面后，底栏将精简为常用入口，所有记录都会保留。</p></div>';
  growthDialog('child-more-tools',simple?'还想做什么？':'更多家庭与工具',body);
}
function openChildTool(key){
  closeGrowthDialog('child-more-tools');
  switch(key){
    case 'journal':return openGrowthJournalDate(domainDate());
    case 'principles':return enterSecondaryWorkspace('tree','specialized');
    case 'question':return openInquiryModal();
    case 'money':return enterSecondaryWorkspace('treasury','specialized');
    case 'review':return openGrowthReview();
    case 'history':return openGrowthHistory();
    case 'indicators':return openIndicatorTrends();
    case 'weekend':return openWeekendPlanningWizard();
    case 'bg':return openOriginalSettingsPanel('bg');
    case 'plan':switchMainSection('island');return switchHomeGlobalView('plan');
    case 'family':enterSecondaryWorkspace('tree','specialized');return typeof setPrincipleStepFilter==='function'?setPrincipleStepFilter('jiafeng'):openFamilyPactModal();
    case 'bounty':return openBountyModal();
    case 'mail_settings':return openFamilyMailSettings();
  }
}
function setChildInterfaceMode(mode){
  growthData().interfaceMode=mode==='full'?'full':'simple';notifyIslandStateChanged();closeGrowthDialog('child-more-tools');
  installChildExperience();refreshDomainProjections();openChildToday();showIslandToast(isChildSimpleMode()?'已回到简单页面，所有记录都还在。':'已显示完整工具，可在“更多”中切回简单页面。');
}
const childExperienceRestore=restoreBusinessViews;
restoreBusinessViews=function(...args){const result=childExperienceRestore(...args);installChildExperience();return result;};
