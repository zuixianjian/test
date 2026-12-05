export default async function({evaluate}){
  const checks=[],check=(ok,label)=>{if(!ok)throw new Error('FAIL: '+label);checks.push(label);};
  await evaluate(`(async()=>{
    const root=document.querySelector('.youth-island-plugin-root');root.innerHTML=Harness.ISLAND_UI_HTML;root.style.width='100vw';root.style.height='100vh';document.body.style.margin='0';
    const files=new Map();window.__auditFiles=files;const adapter={exists:async p=>files.has(p),read:async p=>files.get(p),readBinary:async p=>files.get(p),write:async(p,t)=>files.set(p,t),writeBinary:async(p,b)=>files.set(p,b),remove:async p=>files.delete(p),getResourcePath:p=>p};
    window.__auditApp={vault:{adapter,createFolder:async p=>files.set(p,'folder')}};window.__auditSettings={vaultRootFolder:'audit-fix',autoSyncVaultMarkdown:true};
    window.__auditStorage=new Harness.VaultStorageAdapter(window.__auditApp,()=>window.__auditSettings);
    window.__saveIslandAttachment=f=>window.__auditStorage.saveAttachment(f);window.__islandAttachmentUrl=p=>p;window.__readIslandAttachment=p=>window.__auditStorage.readAttachment(p);
    window.__auditDispose=Harness.bootPrototypeRuntime();await window.__auditStorage.hydrateRuntimeFromVault();window.restoreBusinessViews();
  })()`);

  const res=await evaluate(`(async()=>{
    const out={};
    // 1. child-simple-mode CSS matches on .youth-island-plugin-root itself
    const root=document.querySelector('.youth-island-plugin-root');
    const planBtn=document.getElementById('launcher-view-plan');
    const goalDock=document.getElementById('island-goal-cards-dock');
    out.simpleActive=root.classList.contains('child-simple-mode');
    out.planHiddenInSimple=getComputedStyle(planBtn).display==='none';
    out.goalDockHiddenInSimple=getComputedStyle(goalDock).display==='none';

    // 2. Empty placeholder button in simple mode opens observation dialog, not plan view; no typo
    const emptyTitle=document.querySelector('#day-deck-empty-placeholder h3')?.textContent||'';
    out.noTypo=!emptyTitle.includes('待今天要做的事');
    document.querySelector('#day-deck-empty-placeholder button')?.click();
    out.emptyBtnOpensObservation=!!document.getElementById('growth-observation-dialog')&&window.currentGlobalView!=='plan';
    window.closeGrowthDialog('growth-observation-dialog');

    // 3. Inquiry modal rewrites title and injects gentle hint
    window.openInquiryModal();
    const inquiryModal=document.getElementById('inquiry-pool-modal');
    out.inquiryRewritten=inquiryModal?.textContent.includes('我的问题 · 一起想想')&&!!inquiryModal?.querySelector('.growth-inquiry-hint');
    window.closeInquiryModal();

    // 4. Visiting tree (principles) does NOT hijack achieve top-bar action button
    window.enterSecondaryWorkspace('tree','specialized');
    window.enterSecondaryWorkspace('achieve','specialized');
    const topBtn=document.getElementById('ws-top-action-btn');
    out.topBtnNotHijacked=topBtn?.getAttribute('onclick')!=='openAddProjectModal()';

    // 5. Undated legacy highlight opens cleanly instead of failing
    window.ACHIEVEMENT_STATE.accidentalItems.unshift({id:'legacy-undated-1',date:'',title:'很久以前的画',desc:'这是没有日期的旧记录',media:[]});
    window.updateAchieveWorkspaceLiveDOM();
    window.openSimpleHallRecord('highlight:legacy-undated-1');
    const detailText=document.getElementById('achievement-detail-modal-body')?.textContent||'';
    out.undatedLegacyOpens=detailText.includes('很久以前的画')&&!detailText.includes('暂时无法读取');
    window.closeAchievementDetailModal();

    // 6. Week review -> highlight raises achievement modal above .growth-modal
    window.ACHIEVEMENT_STATE.accidentalItems.unshift({id:'week-hl-1',date:window.domainDate(),title:'本周小发现',desc:'留一张纪念',media:[]});
    window.openGrowthReview();
    window.openManagedHistoryItem('highlight:week-hl-1');
    const achModal=document.getElementById('achievement-detail-modal');
    out.achAboveGrowthModal=Number(getComputedStyle(achModal).zIndex)>28000;
    window.closeAchievementDetailModal();
    window.closeGrowthDialog('growth-week-dialog');

    // 7. Day rollover keeps formally saved journal as draft:false
    window.openGrowthJournalDate(window.domainDate());
    document.getElementById('note-journal-textarea').value='今天读了一本有趣的书';
    window.saveNoteDailyEntry();
    const today=window.domainDate(),tomorrow=window.domainShift(today,1);
    const NativeDate=Date;
    window.Date=class extends NativeDate{constructor(...a){super(...(a.length?a:[tomorrow+'T09:00:00']));}static now(){return new NativeDate(tomorrow+'T09:00:00').getTime();}};
    window.ensureBusinessDate();
    window.Date=NativeDate;
    const savedEntry=window.NOTE_STATE.historyEntries.find(e=>e.date===today);
    out.sealedJournalNotDowngraded=savedEntry&&savedEntry.draft===false&&savedEntry.text==='今天读了一本有趣的书';
    window.NOTE_STATE.dateKey=today;

    // 8. domainEvent preserves observationId and focusId in todayAutoLogs
    window.openIndependentFocusTimer();
    window.toggleIndependentFocus();
    const runningBtn=document.getElementById('launcher-btn-pomo');
    out.focusLauncherIndicator=runningBtn?.classList.contains('is-focus-running');
    window.checkpointIndependentFocus();
    out.focusCheckpointSet=window.getDomainState().growth.focusTimer.checkpointAt>0;
    window.getDomainState().growth.focusTimer.elapsedMs=5000;
    window.finishIndependentFocus();
    const focusLog=window.NOTE_STATE.todayAutoLogs.find(l=>l.kind==='focus.recorded');
    out.focusIdInAutoLog=!!focusLog?.focusId;

    // 9. Text node does not block narrowing project dates
    const s=window.getDomainState();
    const proj={id:'proj-date-test',title:'测试项目周期',pavilion:'study',category:'学业攻坚',startDate:window.domainShift(today,-5),endDate:window.domainShift(today,5),completedDays:[]};
    s.projects.push(proj);
    s.nodesByProject[proj.id]=[{id:'txt-1',projectId:proj.id,pavilionId:'study',title:'参考笔记',nodeType:'text',isCheckinNode:false,plannedDate:window.domainShift(today,-4),frequency:'once',dependencies:[],weight:1,cardPayload:{textContent:'hello'}}];
    window.PROJECT_CANVAS_STORE[proj.id]={nodes:s.nodesByProject[proj.id],edges:[]};
    document.getElementById('input-proj-edit-id').value=proj.id;
    document.getElementById('input-proj-title').value='测试项目周期';
    document.getElementById('input-proj-start').value=today;
    document.getElementById('input-proj-end').value=window.domainShift(today,3);
    out.textNodeAllowsNarrowing=window.confirmAddNewProject()===true;

    // 10. Legacy project without pavilion does not duplicate on Vault hydrate
    const legacyProj={id:'proj-no-pav',title:'旧版无场馆项目',category:'学业攻坚',startDate:today,endDate:today,completedDays:[]};
    s.projects.push(legacyProj);s.nodesByProject[legacyProj.id]=[];window.PROJECT_CANVAS_STORE[legacyProj.id]={nodes:[],edges:[]};
    await window.__auditStorage.syncRuntimeToVault();
    await window.__auditStorage.hydrateRuntimeFromVault();
    out.noDuplicateLegacyProject=window.GANTT_PROJECTS.filter(p=>p.id==='proj-no-pav').length===1;

    return out;
  })()`);

  for(const [k,v] of Object.entries(res))check(v===true,k+'='+JSON.stringify(v));
  console.log('Passed '+checks.length+' audit-fix verification checks!');
  return {checks};
}
