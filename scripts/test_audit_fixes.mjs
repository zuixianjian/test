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

    // 11. Personal Behavior Code (个人行为规范) always visible in Simple mode & labeled 行为规范
    const treeBtn=document.getElementById('launcher-btn-tree');
    out.behaviorCodeVisibleInSimple=!!treeBtn&&getComputedStyle(treeBtn).display!=='none'&&treeBtn.textContent.includes('行为规范');

    // 12. Entering tree renders 9 categories (《大学》八目 + 家风传承) with ZERO in-module creation buttons
    window.enterSecondaryWorkspace('tree','specialized');
    const chapterCards=document.querySelectorAll('#principles-workspace .principle-chapter-card');
    const classicFolds=document.querySelectorAll('#principles-workspace .principle-classic-fold');
    const footerText=document.querySelector('#principles-workspace .principles-footer-bar')?.textContent||'';
    const treeHeroText=document.querySelector('#principles-workspace .principles-book-hero')?.textContent||'';
    const treeTopActionHidden=document.getElementById('ws-top-action-btn')?.hidden===true;
    const noInModuleAddButtons=!treeHeroText.includes('古籍寻答')&&!document.querySelector('#principles-workspace [onclick*="openPrincipleEditor"]')&&!document.querySelector('#principles-workspace [onclick*="openPrincipleClassicFlow"]')&&treeTopActionHidden;
    const jiafengCard=document.querySelector('#principles-workspace .principle-chapter-card[data-step="jiafeng"]');
    const noDuplicateFamilyFooter=!document.querySelector('#principles-workspace .principles-footer-bar [onclick*="openFamilyPactModal"]')&&!jiafengCard?.querySelector('[onclick*="openFamilyProfile"]');
    out.behaviorCodeNineCategoriesAndNoAddBtn=chapterCards.length===9&&!!jiafengCard&&(jiafengCard.textContent||'').includes('家风传承')&&classicFolds.length>=9&&noDuplicateFamilyFooter&&footerText.includes('家风导读')&&noInModuleAddButtons;

    // 13. Single-chapter view switches cleanly with Prev/Next navigation (focused Jiafeng inbox button only, no negotiate-mail clutter)
    window.setPrincipleStepFilter('jiafeng');
    const singleBanner=document.querySelector('.principle-single-banner')?.textContent||'';
    const singleUnifiedBar=document.querySelector('.principle-family-unified-bar')?.textContent||'';
    out.behaviorCodeSingleChapter=singleBanner.includes('家风传承')&&singleBanner.includes('全景')&&singleUnifiedBar.includes('查收家风邮件')&&!singleUnifiedBar.includes('写信和家长商量')&&!singleUnifiedBar.includes('共同商定');
    window.setPrincipleStepFilter('all');

    // 14. Source 1: Planning view review card -> "📜 沉淀到行为规范" -> enters Probation (考察期) -> 4-card long-term verification mindmap -> blocked until practice + achieved evaluate + review
    s.records.push({id:'rec-study-1',projectId:proj.id,nodeId:'txt-1',pavilionId:'study',title:'把错题抄进错题本',date:today,validated:true,outcome:'completed',reflection:'把错因写出来后，第二次就没再错了'});
    const revForPrinciple=window.domainNode({id:'rev-to-principle',nodeType:'review',title:'错题项目复盘',plannedDate:today,frequency:'once',isCheckinNode:true,description:'回看错题本习惯的效果',improvementList:[{id:'imp-p1',actionItem:'错题写清错因再重做一遍',isChecked:true}]},proj);
    s.nodesByProject[proj.id].push(revForPrinciple);
    window.PROJECT_CANVAS_STORE[proj.id]={nodes:s.nodesByProject[proj.id],edges:[]};
    window.enterTertiaryWorkspace(proj.id);
    const reviewCardHasPrincipleBtn=!!document.querySelector('#rev-to-principle [onclick*="openPrincipleFromReviewNode"]');
    window.openPrincipleFromReviewNode(revForPrinciple.id);
    document.getElementById('principle-title').value='错题要写清错因再重做一遍';
    document.getElementById('principle-statement').value='每次在校史馆发现错题，都要先写出为什么错，隔一天再独立重做一遍。';
    const moduleNorm=window.submitPersonalPrinciple();
    const blockedBeforePractice=window.promotePersonalPrincipleToFormal(moduleNorm.id)===false;
    // Arrange 4-card long-term verification plan in 修身阁 (goal -> habit -> evaluate -> review)
    window.openPrincipleAction(moduleNorm.id);
    const actionTitleEl=document.getElementById('principle-action-title');
    const actionTitleUniqueInput=actionTitleEl?.tagName==='INPUT'&&document.querySelectorAll('#principle-action-title').length===1;
    actionTitleEl.value='用错因法重做错题并核对';
    document.getElementById('principle-action-date').value=today;
    document.getElementById('principle-action-days').value='7';
    document.getElementById('principle-action-required').value='3';
    const practiceRef=window.submitPrincipleAction();
    window.closeGrowthDialog('principle-detail');
    const verifyNodes=s.nodesByProject[practiceRef.projectId]||[];
    const verifyEdges=window.PROJECT_CANVAS_STORE[practiceRef.projectId]?.edges||[];
    const hasFullFourNodeMindmap=verifyNodes.length===4&&verifyNodes.map(n=>n.nodeType).join(',')==='goal,habit,evaluate,review'&&verifyEdges.length===3;
    // Complete 1 check-in -> STILL blocked (long-term verification gate!)
    window.openDomainTask(practiceRef.nodeId+'@'+today);
    document.querySelectorAll('#exec-popup-task-view .domain-check-result').forEach(cb=>{cb.checked=true;});
    document.getElementById('island-real-reflection').value='第1天按错因法重做了错题';
    window.submitRealExecution();
    window.closeExecCardPopupView();
    const blockedAfterOnlyOne=window.promotePersonalPrincipleToFormal(moduleNorm.id)===false;
    // Complete remaining required practice check-ins + achieved evaluate + review -> promotes cleanly!
    const endVerifyDate=window.domainShift(today,6);
    s.records.push(
      {id:'rec-p14-2',projectId:practiceRef.projectId,nodeId:practiceRef.nodeId,scheduledDate:window.domainShift(today,1),date:window.domainShift(today,1),validated:true,outcome:'passed',reflection:'第2天按错因法完成'},
      {id:'rec-p14-3',projectId:practiceRef.projectId,nodeId:practiceRef.nodeId,scheduledDate:endVerifyDate,date:endVerifyDate,validated:true,outcome:'passed',reflection:'第3次达标践行完成'},
      {id:'rec-p14-eval',projectId:practiceRef.projectId,nodeId:practiceRef.evalNodeId,scheduledDate:endVerifyDate,date:endVerifyDate,validated:true,outcome:'passed',goalAchieved:true,reflection:'考察期评估达标'},
      {id:'rec-p14-rev',projectId:practiceRef.projectId,nodeId:practiceRef.reviewNodeId,scheduledDate:endVerifyDate,date:endVerifyDate,validated:true,outcome:'passed',reflection:'复盘总结确认内化'}
    );
    const promotedNorm=window.promotePersonalPrincipleToFormal(moduleNorm.id);
    window.closeGrowthDialog('principle-detail');
    out.reviewCardToProbationAndFormalWorks=reviewCardHasPrincipleBtn&&actionTitleUniqueInput&&hasFullFourNodeMindmap&&!!moduleNorm&&moduleNorm.formationOrigin==='module_summary'&&moduleNorm.sourcePavilion==='study'&&blockedBeforePractice&&blockedAfterOnlyOne&&!!promotedNorm&&promotedNorm.stage==='formal'&&promotedNorm.verifiedRecordIds.length>=5;

    // 15. Source 2: Parent email agreement -> 家风传递 -> enters Probation (考察期)
    window.ingestRemoteInboxMessages(s,[{remoteMessageId:'<parent-jiafeng-e2e@mail>',from:'dad@test.local',to:'kid@test.local',senderName:'爸爸',subject:'家风：答应家人的事一定做到',text:'内容：答应爸爸妈妈和同学的事认真做到，遇到困难提前说。\\n原因：诚实守信是我们家最重要的家风。',receivedAt:new Date().toISOString()}]);
    window.enterSecondaryWorkspace('tree','specialized');
    const incomingBannerText=document.getElementById('principles-incoming-mail')?.textContent||'';
    const heritageMsg=s.growth.mailbox.messages.find(m=>m.remoteMessageId==='<parent-jiafeng-e2e@mail>');
    const parentNorm=window.adoptPrincipleProposalFromMail(heritageMsg.id);
    window.closeGrowthDialog('principle-detail');
    out.parentEmailToProbationWorks=incomingBannerText.includes('答应家人的事一定做到')&&!!parentNorm&&parentNorm.formationOrigin==='parent_email'&&parentNorm.step==='jiafeng'&&parentNorm.stage==='probation';

    // 16. Great Learning & family heritage guide modal opens cleanly (read-only, no create button)
    window.openPrincipleClassicsGuide();
    const guideText=document.getElementById('principle-classics-guide')?.textContent||'';
    const guideNoCreate=!document.querySelector('#principle-classics-guide [onclick*="openPrincipleEditor"]');
    out.classicsGuideOpens=guideText.includes('三纲领')&&guideText.includes('格物')&&guideText.includes('家风传递')&&guideNoCreate;
    window.closeGrowthDialog('principle-classics-guide');

    // 17. Vault Markdown export includes stage, formation_origin & 家风传承, and persists cleanly across hydrate
    await window.__auditStorage.syncRuntimeToVault();
    const principleMdFiles=[...window.__auditFiles.entries()].filter(([k])=>k.includes('个人行为规范')&&k.endsWith('.md')).map(([,v])=>String(v));
    out.principleMarkdownHasOrigin=principleMdFiles.some(t=>t.includes('formation_origin: "parent_email"')&&t.includes('stage: "probation"')&&t.includes('家风传承'))&&principleMdFiles.some(t=>t.includes('formation_origin: "module_summary"')&&t.includes('stage: "formal"'));
    await window.__auditStorage.hydrateRuntimeFromVault();
    const restoredPrinciples=window.getDomainState().growth.principles;
    out.principlesPersistAfterHydrate=restoredPrinciples.some(p=>p.id===parentNorm.id&&p.formationOrigin==='parent_email'&&p.step==='jiafeng'&&p.stage==='probation')&&restoredPrinciples.some(p=>p.id===moduleNorm.id&&p.formationOrigin==='module_summary'&&p.stage==='formal');

    // 18. Home quick actions & More menu have zero duplicate buttons with bottom launcher
    window.switchMainSection('island');window.switchHomeGlobalView('exec');window.refreshGrowthHome();
    const homeActionText=document.getElementById('growth-home-actions')?.textContent||'';
    window.openChildMoreTools();
    const simpleMoreText=document.getElementById('child-more-tools')?.textContent||'';
    window.closeGrowthDialog('child-more-tools');
    out.homeSimpleNoDuplicates=!homeActionText.includes('今天要做的事')&&!homeActionText.includes('我的记录')&&homeActionText.includes('记一件事')&&!simpleMoreText.includes('个人行为规范')&&simpleMoreText.includes('写日记');

    // 19. Mindmap batch-schedule button uses uniform icon+label style & project checked-in records panel works
    const mindProj={id:'proj-mindmap-lock',title:'脑图打卡锁定测试',pavilion:'study',category:'学业攻坚',startDate:today,endDate:window.domainShift(today,3),completedDays:[],isArchived:false};
    const onceNode=window.domainNode({id:'node-once-lock',nodeType:'drill',title:'完成十道口算题',plannedDate:today,frequency:'once',isCheckinNode:true,duration:10,evidenceType:'none',description:'独立完成十道口算'},mindProj);
    const liveState=window.getDomainState();
    liveState.projects.push(mindProj);liveState.nodesByProject[mindProj.id]=[onceNode];window.PROJECT_CANVAS_STORE[mindProj.id]={nodes:[onceNode],edges:[]};
    const lockTask=window.domainTasks().find(t=>t.nodeId===onceNode.id);
    window.triggerGlobalCheckinClosedLoop({taskInstanceId:lockTask.id,focusSeconds:600,reflection:'十分钟全部做对并核对完啦',media:[]});
    window.enterTertiaryWorkspace(mindProj.id);
    const batchBtn=document.getElementById('batch-schedule-launcher');
    const recordsBtn=document.getElementById('project-records-launcher');
    out.mindmapBatchBtnUniform=!!batchBtn?.querySelector('.a-my-island-graph-tool-icon')&&!!batchBtn?.querySelector('.a-my-island-graph-tool-label')&&!!recordsBtn?.querySelector('.a-my-island-graph-tool-icon')&&recordsBtn.textContent.includes('已打卡(1)');

    // 20. Whole-project checked-in records modal shows read-only records
    window.openProjectCheckinRecords();
    const recModalText=document.getElementById('project-checkin-records-dialog')?.textContent||'';
    out.mindmapProjectRecordsVisible=recModalText.includes('已打卡数据永久锁定')&&recModalText.includes('完成十道口算题')&&recModalText.includes('十分钟全部做对');
    window.closeGrowthDialog('project-checkin-records-dialog');

    // 21. Checked-in node card displays read-only ledger, disables inputs, and rejects mutation
    const card=document.getElementById(onceNode.id);
    const titleInput=card?.querySelector('[data-node-field="title"]');
    const beforeTitle=onceNode.title;
    const mutated=window.updateDomainNode(onceNode.id,'title','企图篡改已打卡节点');
    out.mindmapCheckedInLocked=!!card?.classList.contains('is-checkin-locked')&&!!card?.querySelector('.node-checkin-ledger')&&titleInput?.disabled===true&&mutated===false&&onceNode.title===beforeTitle;

    // 22. Family Mailbox launcher entry, in-plugin relay settings dialog & Bounty Contract Email Interaction Loop
    const sentPayloads=[];
    const mockInboxQueue=[];
    const mockRelayCfg={configured:false,relayBaseUrl:'',hasToken:false,childEmail:'',parentEmail:'',childName:'小岛民',parentName:'爸爸妈妈',autoSyncIntervalMinutes:0};
    window.__islandMailRelay={
      getConfig:()=>({...mockRelayCfg}),
      saveConfig:async(patch)=>{Object.assign(mockRelayCfg,{relayBaseUrl:patch.relayBaseUrl||'',hasToken:!!patch.relayApiToken||mockRelayCfg.hasToken,childEmail:patch.childEmail||'',parentEmail:patch.parentEmail||'',childName:patch.childName||'小岛民',parentName:patch.parentName||'爸爸妈妈',autoSyncIntervalMinutes:Number(patch.autoSyncIntervalMinutes||0),configured:Boolean(patch.relayBaseUrl&&patch.childEmail&&patch.parentEmail)});return {...mockRelayCfg};},
      testConnection:async()=>({ok:true,detail:'v1.0.0 ready'}),
      send:async(payload)=>{sentPayloads.push(payload);return {ok:true,remoteMessageId:'<sent-'+sentPayloads.length+'@relay>',sentAt:new Date().toISOString()};},
      fetchInbox:async()=>({ok:true,messages:[...mockInboxQueue],fetchedAt:new Date().toISOString()})
    };
    window.installFamilyMailboxEntry();
    const mailBtn=document.getElementById('launcher-btn-mailbox');
    out.mailboxVisibleInSimple=!!mailBtn&&getComputedStyle(mailBtn).display!=='none';

    // Configure self-hosted relay directly inside the plugin UI modal & test connection
    window.openFamilyMailSettings();
    document.getElementById('mail-cfg-url').value='https://relay.test';
    document.getElementById('mail-cfg-token').value='secret-token';
    document.getElementById('mail-cfg-child-email').value='kid@test.local';
    document.getElementById('mail-cfg-parent-email').value='parent@test.local';
    const relayTested=await window.testFamilyMailSettingsForm();
    window.closeGrowthDialog('family-mail-settings-dialog');
    out.inPluginRelaySettingsWorks=relayTested===true&&mockRelayCfg.configured===true&&mockRelayCfg.relayBaseUrl==='https://relay.test';

    // Parent sends new bounty proposal via email -> child unpacks -> accepts -> creates linked pavilion project & mindmap -> executes & evaluates goal -> submits project summary -> parent verifies (achieved -> child sends reward-received receipt -> redeemed; OR unmet -> marked unmet)
    window.BOUNTY_STATE=null;
    window.openBountyModal();
    out.tabletHidesBountyPublish=document.getElementById('bounty-compose-toggle')?.hidden===true&&document.getElementById('bounty-publish-form-box')?.hidden===true&&document.querySelector('#bounty-modal-backdrop .bounty-verification')?.hidden===true;

    mockInboxQueue.push({remoteMessageId:'<parent-publish-1@mail>',from:'parent@test.local',to:'kid@test.local',senderName:'妈妈',subject:'悬赏：连续七天自己整理书包',text:'验收标准：每天睡前拍照留痕\\n心愿奖励：周末天文馆露营\\n期限：7天\\n场馆：修身阁',receivedAt:new Date().toISOString()});
    await window.syncFamilyMailboxInbox({reopenBounty:true,silent:true});
    const proposalMsg=liveState.growth.mailbox.messages.find(m=>m.remoteMessageId==='<parent-publish-1@mail>');
    const emailBounty=window.adoptBountyProposalFromMail(proposalMsg.id);
    window.acceptBountyAndComposeMail();
    await window.submitComposeFamilyMail();
    const guideVisibleAfterAccept=document.getElementById('bounty-project-guide')?.hidden===false&&(document.getElementById('bounty-project-guide')?.textContent||'').includes('修身阁')&&document.querySelector('#bounty-modal-backdrop .bounty-delivery')?.hidden===true&&!(document.getElementById('bounty-modal-backdrop')?.textContent||'').includes('领取奖励并沉淀到成就馆');
    // Guide child to create linked project in target pavilion & plan tasks
    const bountyProj=window.createProjectForBounty(emailBounty.id,false);
    const mindmapHasBountyShortcut=document.getElementById('project-bounty-launcher')?.hidden===false;
    const bpGoal=window.domainNode({id:'bp-goal-1',nodeType:'goal',title:'连续七天整理书包目标',plannedDate:today,frequency:'once',isCheckinNode:false,cardPayload:{metrics:[{id:'bpm-1',name:'达标整理天数',targetValue:'>=7天'}]}},bountyProj);
    const bpEval=window.domainNode({id:'bp-eval-1',nodeType:'evaluate',title:'悬赏目标评估',plannedDate:today,frequency:'once',isCheckinNode:true,cardPayload:{targetGoalId:bpGoal.id}},bountyProj);
    liveState.nodesByProject[bountyProj.id]=[bpGoal,bpEval];
    window.PROJECT_CANVAS_STORE[bountyProj.id]={nodes:[bpGoal,bpEval],edges:[]};
    const bountyImg=await window.__saveIslandAttachment(new File(['evidence-bytes'],'bounty-proof.jpg',{type:'image/jpeg'}));
    liveState.records.push(
      {id:'bp-rec-1',projectId:bountyProj.id,nodeId:'bp-daily',pavilionId:'cultivation',title:'每日睡前整理书包',date:today,validated:true,outcome:'passed',focusSeconds:600,reflection:'书包和书桌整理得很整齐',media:[{id:'ev-mail-1',name:'bounty-proof.jpg',path:bountyImg.path,type:'image',mime:'image/jpeg',size:14}]},
      {id:'bp-rec-eval',projectId:bountyProj.id,nodeId:bpEval.id,pavilionId:'cultivation',title:'悬赏目标评估',date:today,validated:true,outcome:'passed',goalAchieved:true,sourceSnapshot:{title:'悬赏目标评估',nodeType:'evaluate'},metrics:[{name:'达标整理天数',targetValue:'>=7天',actual:'7',passed:true}],reflection:'七天全部达成！'}
    );
    window.selectDomainBounty(emailBounty.id);
    window.openBountyModal();
    window.saveBountyChildSummary('这七天我每天睡前都自己把书包和书桌整理好啦！');
    window.submitBountySummaryEmail();
    const sentMsg=await window.submitComposeFamilyMail();
    const sumPayload=sentPayloads.at(-1);
    out.bountyEmailSentWithAttachment=guideVisibleAfterAccept&&bountyProj?.pavilion==='cultivation'&&emailBounty.linkedProjectId===bountyProj.id&&mindmapHasBountyShortcut&&sentMsg?.status==='sent'&&!!emailBounty.submittedAt&&sumPayload.subject.includes('[YI-BOUNTY:'+emailBounty.id+']')&&sumPayload.text.includes('目标达成情况')&&sumPayload.text.includes('已达标')&&sumPayload.text.includes('达标整理天数')&&sumPayload.text.includes('每日睡前整理书包')&&sumPayload.text.includes('每天睡前都自己把书包')&&sumPayload.attachments?.length===1&&!!sumPayload.attachments[0].contentBase64;

    // Parent first sends unmet feedback -> cannot mark achieved!
    mockInboxQueue.push({remoteMessageId:'<parent-reject-1@mail>',inReplyTo:sentMsg.remoteMessageId,from:'parent@test.local',to:'kid@test.local',senderName:'爸爸',subject:'Re: 悬赏成果汇总 [YI-BOUNTY:'+emailBounty.id+']',text:'暂未达标，再补拍一张书桌全景照哦！',receivedAt:new Date(Date.now()+1000).toISOString()});
    await window.syncFamilyMailboxInbox({reopenBounty:true,silent:true});
    const rejectMsg=liveState.growth.mailbox.messages.find(m=>m.remoteMessageId==='<parent-reject-1@mail>');
    out.bountyRejectBlocksReward=window.markBountyAchievedFromMail(rejectMsg.id)===false&&emailBounty.status==='accepted';

    // Parent approves -> marked 'achieved' (NOT yet redeemed!) -> child sends '奖励已收到' receipt mail -> finalized 'redeemed' + Achievement Hall
    mockInboxQueue.push({remoteMessageId:'<parent-ok-1@mail>',inReplyTo:sentMsg.remoteMessageId,from:'parent@test.local',to:'kid@test.local',senderName:'爸爸',subject:'Re: 悬赏成果汇总 [YI-BOUNTY:'+emailBounty.id+']',text:'爸爸收到全景照啦，书包书桌超级整齐！\\n奖励：周末天文馆星空露营',receivedAt:new Date(Date.now()+2000).toISOString()});
    const fetchRes=await window.syncFamilyMailboxInbox({reopenBounty:true,silent:true});
    const parentReply=liveState.growth.mailbox.messages.find(m=>m.remoteMessageId==='<parent-ok-1@mail>');
    const markedAchieved=window.markBountyAchievedFromMail(parentReply.id);
    const isAchievedBeforeReceipt=emailBounty.status==='achieved'&&document.getElementById('bounty-action-reward-received-btn')?.hidden===false&&document.getElementById('bounty-stage4-status')?.dataset.stepState==='done'&&document.getElementById('bounty-stage5-status')?.dataset.stepState==='current'&&!(document.querySelector('#bounty-modal-backdrop .bounty-steps')?.textContent||'').includes('已兑现');
    window.openBountyRewardReceiptMail(emailBounty.id);
    const receiptSentMsg=await window.submitComposeFamilyMail();
    const receiptPayload=sentPayloads.at(-1);
    window.closeBountyModal();
    const mintedAward=window.ACHIEVEMENT_STATE.cultivationItems.find(a=>a.bountyId===emailBounty.id);

    // Branch B: Unmet verification email -> marks bounty 'unmet' cleanly with zero achievement minted
    mockInboxQueue.push({remoteMessageId:'<parent-unmet-pub@mail>',from:'parent@test.local',to:'kid@test.local',senderName:'爸爸',subject:'悬赏：每天跳绳两百个',text:'验收标准：连续5天\\n心愿奖励：买新跳绳\\n期限：5天\\n场馆：武道馆',receivedAt:new Date(Date.now()+3000).toISOString()});
    await window.syncFamilyMailboxInbox({silent:true});
    const unmetProp=liveState.growth.mailbox.messages.find(m=>m.remoteMessageId==='<parent-unmet-pub@mail>');
    const unmetBounty=window.adoptBountyProposalFromMail(unmetProp.id);
    window.acceptParentBounty();
    unmetBounty.submittedAt=new Date().toISOString();
    mockInboxQueue.push({remoteMessageId:'<parent-unmet-verdict@mail>',from:'parent@test.local',to:'kid@test.local',senderName:'爸爸',subject:'Re: 悬赏成果汇总 [YI-BOUNTY:'+unmetBounty.id+']',text:'只坚持了两天，本次未达标，下次继续加油！',receivedAt:new Date(Date.now()+4000).toISOString()});
    await window.syncFamilyMailboxInbox({silent:true});
    const unmetVerdict=liveState.growth.mailbox.messages.find(m=>m.remoteMessageId==='<parent-unmet-verdict@mail>');
    const markedUnmet=window.markBountyUnmetFromMail(unmetVerdict.id);
    const unmetStepBarOk=document.getElementById('bounty-stage4-status')?.dataset.stepState==='unmet'&&(document.getElementById('bounty-stage4-status')?.textContent||'').includes('未达标');
    window.closeBountyModal();
    const noFakeAwardForUnmet=!window.ACHIEVEMENT_STATE.cultivationItems.some(a=>a.bountyId===unmetBounty.id);

    out.bountyRedeemedFromParentEmail=fetchRes.ok&&fetchRes.added===1&&markedAchieved===true&&isAchievedBeforeReceipt&&receiptSentMsg?.status==='sent'&&receiptPayload?.text.includes('真实收到了奖励')&&emailBounty.status==='redeemed'&&!!emailBounty.rewardReceiptMailId&&emailBounty.verifiedByEmailId==='<parent-ok-1@mail>'&&mintedAward?.reward==='周末天文馆星空露营'&&mintedAward?.title.includes('周末天文馆星空露营')&&markedUnmet===true&&unmetStepBarOk&&unmetBounty.status==='unmet'&&noFakeAwardForUnmet;

    // 23. 7yo voice/photo capture in Inquiry Pool without long typing
    window.openInquiryModal();
    const voiceMedia=await window.__saveIslandAttachment(new File(['voice-bytes'],'question.m4a',{type:'audio/mp4'}));
    window.__inquiryDraftMedia=[{id:'inq-aud-1',name:'question.m4a',path:voiceMedia.path,type:'audio',mime:'audio/mp4',size:11}];
    document.getElementById('inquiry-new-text').value='';
    const voiceInquiry=window.submitNewInquiry();
    window.closeInquiryModal();
    out.inquiryAcceptsVoiceWithoutText=!!voiceInquiry&&voiceInquiry.media?.length===1;

    // 24. Achievement Hall removed Growth Comparison & Yearbook tab; categories use Pavilion names + Life Highlights
    liveState.records.push({id:'rec-cmp-2',projectId:mindProj.id,nodeId:onceNode.id,pavilionId:'study',title:'第二次口算复测',date:window.domainShift(today,0),validated:true,focusSeconds:300,reflection:'第二次只用了五分钟全对！'});
    window.enterSecondaryWorkspace('achieve','specialized');
    const hallText=document.getElementById('portfolio-hall')?.textContent||'';
    const compareTabRemoved=!hallText.includes('成长对照与年鉴')&&!document.querySelector('.simple-hall-tabs button[onclick*="compare"]');
    const pavCategoriesShown=hallText.includes('校史馆')&&hallText.includes('思辨馆')&&hallText.includes('修身阁')&&hallText.includes('生活高光');
    out.growthCompareAndYearbookWork=compareTabRemoved&&pavCategoriesShown;

    // 25. Weekend 15-minute parent-child co-planning wizard creates focused next-week item
    window.openWeekendPlanningWizard();
    window.setWeekendWizardStep(2);
    document.querySelector('#weekend-draft-rows [data-wk="title"]').value='每天跳绳五分钟';
    const wkCreated=window.commitWeekendPlanningItems();
    window.closeGrowthDialog('weekend-planning-wizard');
    out.weekendWizardCreatesPlan=Array.isArray(wkCreated)&&wkCreated.length===1&&liveState.projects.some(p=>p.title==='每天跳绳五分钟');

    // 26. Vault sync exports 10_FamilyLetters_亲子家书 Markdown
    await window.__auditStorage.syncRuntimeToVault();
    const letterFiles=[...window.__auditFiles.keys()].filter(k=>k.includes('10_FamilyLetters_亲子家书')&&k.endsWith('.md'));
    out.familyMailExportsMarkdown=letterFiles.length>=1;

    // 27. Regression: null user_profile.json / null USER_PROFILE_STATE in Vault never crashes with "Cannot set properties of null (setting 'settings')"
    const nullFiles=new Map();
    nullFiles.set('null-repro/00_Island_Core/user_profile.json','null');
    nullFiles.set('null-repro/00_Island_Core/island_settings.json',JSON.stringify({nickname:'安卓小岛民',avatarEmoji:'👦',wallpapers:{}}));
    const nullAdapter={exists:async p=>nullFiles.has(p),read:async p=>nullFiles.get(p),readBinary:async p=>nullFiles.get(p),write:async(p,t)=>nullFiles.set(p,t),writeBinary:async(p,b)=>nullFiles.set(p,b),remove:async p=>nullFiles.delete(p),getResourcePath:p=>p};
    const nullStorage=new Harness.VaultStorageAdapter({vault:{adapter:nullAdapter,createFolder:async p=>nullFiles.set(p,'folder')}},()=>({vaultRootFolder:'null-repro',autoSyncVaultMarkdown:false}));
    await nullStorage.hydrateRuntimeFromVault();
    out.nullProfileHydrateSafe=!!window.USER_PROFILE_STATE&&window.USER_PROFILE_STATE.settings?.nickname==='安卓小岛民'&&window.getIslandSettings().nickname==='安卓小岛民';

    // 28. History search removes ZIP export buttons and replaces them with editable email-to-parent workflow
    window.openChildMoreTools();
    const moreToolsText=document.getElementById('child-more-tools')?.textContent||'';
    window.closeGrowthDialog('child-more-tools');
    out.moreToolsUsesMailShareLabel=moreToolsText.includes('检索与邮件分享')&&!moreToolsText.includes('检索与导出记录');

    const histImg=await window.__saveIslandAttachment(new File(['hist-photo'],'leaf-note.jpg',{type:'image/jpeg'}));
    liveState.growth.observations.unshift({id:'obs-mail-share-1',date:today,kind:'world',event:'在公园发现两片对称的银杏叶',sourceKind:'observed',createdAt:new Date().toISOString(),followups:[],media:[{id:'m-hist-1',name:'leaf-note.jpg',path:histImg.path,type:'image',mime:'image/jpeg',size:10}]});
    window.openGrowthHistory();
    const histInitialToolbar=document.querySelector('#growth-history-dialog .history-selection-toolbar')?.textContent||'';
    window.enterHistorySelection();
    const histSelectToolbar=document.querySelector('#growth-history-dialog .history-selection-toolbar')?.textContent||'';
    window.toggleHistorySelection('observation:obs-mail-share-1',true);
    window.toggleHistorySelection('record:rec-cmp-2',true);
    window.composeMailFromSelectedHistory();
    const histDialogClosed=!document.getElementById('growth-history-dialog');
    const mailComposeOpen=!!document.getElementById('family-mail-compose');
    const composedSubj=document.getElementById('family-mail-subject')?.value||'';
    const composedBody=document.getElementById('family-mail-body')?.value||'';
    document.getElementById('family-mail-body').value=composedBody+'\\n爸爸妈妈晚上一起看哦！';
    const sentHistoryMail=await window.submitComposeFamilyMail();
    const lastHistoryPayload=sentPayloads.at(-1);
    out.historyMailShareReplacesExport=histInitialToolbar.includes('选择记录发邮件给家长')&&!histInitialToolbar.includes('选择记录导出')&&histSelectToolbar.includes('编辑成邮件发送给家长')&&!histSelectToolbar.includes('导出所选记录')&&histDialogClosed&&mailComposeOpen&&composedSubj.includes('共 2 条')&&composedBody.includes('对称的银杏叶')&&composedBody.includes('第二次口算复测')&&sentHistoryMail?.status==='sent'&&lastHistoryPayload?.text.includes('爸爸妈妈晚上一起看哦！')&&lastHistoryPayload?.attachments?.length===1&&!!lastHistoryPayload?.attachments[0].contentBase64;

    // 29. True 4-card left-to-right mindmap lifecycle: ① goal (left, non-blocking) -> ② daily plan -> ③ evaluate (auto-reads goal metrics + summary, unmet attempt unlocks review) -> ④ review
    const lcProj={id:'proj-4step-lc',title:'跳绳百次突破',pavilion:'dojo',category:'体能突破',startDate:today,endDate:window.domainShift(today,3),completedDays:[]};
    liveState.projects.push(lcProj);liveState.nodesByProject[lcProj.id]=[];window.PROJECT_CANVAS_STORE[lcProj.id]={nodes:[],edges:[]};
    window.enterTertiaryWorkspace(lcProj.id);
    const lcBtn=document.getElementById('project-lifecycle-launcher');
    window.openProjectLifecycleWizard();
    document.getElementById('lc-goal-title').value='跳绳百次阶段目标';
    document.getElementById('lc-metric-name').value='一分钟跳绳';
    document.getElementById('lc-metric-target').value='>=100次';
    document.getElementById('lc-daily-type').value='custom';window.syncLifecycleWizardType();
    document.getElementById('lc-daily-title').value='跳绳日常数据记录';
    document.getElementById('lc-custom-field').value='今日跳绳个数';
    document.getElementById('lc-eval-title').value='跳绳目标达成评估';
    document.getElementById('lc-goal-date').value=today;
    document.getElementById('lc-review-title').value='跳绳项目总结复盘';
    document.getElementById('lc-review-date').value=today;
    const lcCreated=window.applyProjectLifecycleTemplate();
    const fourOrderOk=lcCreated.goalNode.canvasPosition.x<lcCreated.dailyNode.canvasPosition.x&&lcCreated.dailyNode.canvasPosition.x<lcCreated.evalNode.canvasPosition.x&&lcCreated.evalNode.canvasPosition.x<lcCreated.reviewNode.canvasPosition.x&&lcCreated.goalNode.isCheckinNode===false&&lcCreated.evalNode.nodeType==='evaluate'&&lcCreated.evalNode.cardPayload.targetGoalId===lcCreated.goalNode.id;
    const evalCardText=document.getElementById(lcCreated.evalNode.id)?.textContent||'';
    const evalCardShowsGoalMetric=evalCardText.includes('一分钟跳绳')&&evalCardText.includes('>=100次')&&!!document.querySelector('#'+lcCreated.evalNode.id+' [onclick*="openGoalAcceptance"]');

    // Step 2: daily check-in (NOT blocked by left-hand goal!)
    const dailyTaskReady=window.domainTasks().find(t=>t.nodeId===lcCreated.dailyNode.id&&t.date===today)?.status==='ready';
    const evalBlockedBeforeDaily=window.domainTasks().find(t=>t.nodeId===lcCreated.evalNode.id)?.status==='blocked';
    window.openDomainTask(lcCreated.dailyNode.id+'@'+today);
    document.querySelector('#exec-popup-task-view .domain-custom-value[type="number"]').value='95';
    document.getElementById('island-real-reflection').value='今天坚持跳了95个，最后10秒有点绊脚。';
    const dailySaved=window.submitRealExecution();
    window.closeExecCardPopupView();

    // Step 3: evaluate node unlocks after daily, auto-pulls goal metrics & project summary, submitting unmet result (95 < 100) records "未达成" and unlocks review
    const evalReadyAfterDaily=window.domainTasks().find(t=>t.nodeId===lcCreated.evalNode.id)?.status==='ready';
    window.openGoalAcceptance(lcCreated.evalNode.id);
    const evalSummaryText=document.getElementById('island-project-summary-card')?.textContent||'';
    const evalFormText=document.getElementById('exec-popup-task-view')?.textContent||'';
    const evalSubmitBtnLabel=document.getElementById('island-real-submit')?.textContent||'';
    const evalNoConfusingTextCheckbox=document.querySelectorAll('#exec-popup-task-view .domain-metric-confirm').length===0;
    document.querySelector('#exec-popup-task-view .domain-metric-value').value='95';
    document.getElementById('island-real-reflection').value='实测95次，离100次目标还差5次。';
    const evalSubmitted=window.submitRealExecution();
    const evalRecord=liveState.records.find(r=>r.nodeId===lcCreated.evalNode.id&&r.validated===true);
    const evalMarkedUnmet=!!evalRecord&&evalRecord.goalAchieved===false&&evalRecord.outcome==='unmet'&&evalRecord.metrics?.[0]?.passed===false;
    const evalRefusesUnmetTrophy=window.depositGoalToAchievement(lcCreated.evalNode.id)===false;
    const hasReviewJumpAfterEval=!!document.querySelector('#exec-popup-task-view [onclick*="openProjectReviewFromGoal"]');
    const reviewUnlockedAfterEval=window.domainTasks().find(t=>t.nodeId===lcCreated.reviewNode.id)?.status==='ready';

    // Step 4: review displays project summary + evaluate result ("目标未达成"), submits improvements, mindmap review card renders executed improvements & derives
    window.openProjectReviewFromGoal(lcProj.id);
    const reviewSummaryText=document.getElementById('island-project-summary-card')?.textContent||'';
    document.getElementById('island-real-reflection').value='这次日常坚持得很好，离百次目标只差五次，主要是后半程手腕发力不稳导致绊绳。';
    document.getElementById('domain-review-improvements').value='每天加练三组手腕匀速摇绳';
    const reviewSaved=window.submitRealExecution();
    window.closeExecCardPopupView();
    window.enterTertiaryWorkspace(lcProj.id);
    const evalCardAfterText=document.getElementById(lcCreated.evalNode.id)?.textContent||'';
    const reviewCardText=document.getElementById(lcCreated.reviewNode.id)?.textContent||'';
    const derivedCount=window.deriveNodesFromReflectionCard(lcCreated.reviewNode.id);
    out.mindmapFourStepLifecycleComplete=!!lcBtn&&lcBtn.classList.contains('a-my-island-graph-tool')&&fourOrderOk&&evalCardShowsGoalMetric&&dailyTaskReady&&evalBlockedBeforeDaily&&!!dailySaved&&evalReadyAfterDaily&&evalSummaryText.includes('今日跳绳个数：95')&&evalFormText.includes('跳绳百次阶段目标')&&evalSubmitBtnLabel.includes('提交评估结果')&&evalNoConfusingTextCheckbox&&evalSubmitted===true&&evalMarkedUnmet&&evalRefusesUnmetTrophy&&hasReviewJumpAfterEval&&reviewUnlockedAfterEval&&reviewSummaryText.includes('目标评估结果')&&reviewSummaryText.includes('目标未达成')&&evalCardAfterText.includes('目标未达成')&&!!reviewSaved&&reviewCardText.includes('每天加练三组手腕匀速摇绳')&&derivedCount===1;

    // 30. Project list cycle & progress derive from mindmap planning nodes (not static project start/end dates)
    const spanProj={id:'proj-mindmap-span',title:'脑图周期进度同步测试',pavilion:'cognition',category:'逻辑思辨',startDate:window.domainShift(today,-10),endDate:window.domainShift(today,20),completedDays:[]};
    const spanN1=window.domainNode({id:'span-n1',nodeType:'drill',title:'脑图起点练习',plannedDate:today,frequency:'once',isCheckinNode:true,duration:0,evidenceType:'none'},spanProj);
    const spanN2=window.domainNode({id:'span-n2',nodeType:'review',title:'脑图终点复盘',plannedDate:window.domainShift(today,4),frequency:'once',isCheckinNode:true,evidenceType:'none'},spanProj);
    liveState.projects.push(spanProj);
    liveState.nodesByProject[spanProj.id]=[spanN1,spanN2];
    window.PROJECT_CANVAS_STORE[spanProj.id]={nodes:[spanN1,spanN2],edges:[]};
    liveState.records.push({id:'rec-span-1',projectId:spanProj.id,nodeId:spanN1.id,taskInstanceId:spanN1.id+'@'+today,scheduledDate:today,date:today,validated:true,outcome:'passed',focusSeconds:120,reflection:'完成起点练习'});
    window.enterSecondaryWorkspace('cognition','gantt');
    const spanRowText=document.querySelector('#gantt-table-rows [data-project-id="proj-mindmap-span"] .project-row-dates')?.textContent||'';
    out.projectListUsesMindmapCycleAndProgress=spanRowText.includes(today)&&spanRowText.includes(window.domainShift(today,4))&&spanRowText.includes('共 5 天')&&spanRowText.includes('验收 50%')&&spanRowText.includes('1/2 脑图执行节点')&&!spanRowText.includes(window.domainShift(today,20));

    // 31. Clean vault layout: default root is "成长档案", lazy folders created on-demand only, zero redundant JSONs outside 00_Island_Core
    const cleanFiles=new Map();
    const cleanAdapter={exists:async p=>cleanFiles.has(p),read:async p=>cleanFiles.get(p),readBinary:async p=>cleanFiles.get(p),write:async(p,t)=>cleanFiles.set(p,t),writeBinary:async(p,b)=>cleanFiles.set(p,b),remove:async p=>cleanFiles.delete(p),getResourcePath:p=>p};
    const cleanStorage=new Harness.VaultStorageAdapter({vault:{adapter:cleanAdapter,createFolder:async p=>cleanFiles.set(p,'folder')}},()=>({autoSyncVaultMarkdown:true}));
    await cleanStorage.hydrateRuntimeFromVault();
    window.GANTT_PROJECTS.splice(0,window.GANTT_PROJECTS.length,{id:'clean-p1',title:'清爽目录项目',pavilion:'study',startDate:today,endDate:today,completedDays:[]});
    window.PROJECT_CANVAS_STORE={'clean-p1':{nodes:[],edges:[]}};
    window.DOMAIN_STATE.projects=window.GANTT_PROJECTS;window.DOMAIN_STATE.records=[];window.DOMAIN_STATE.bounties=[];window.DOMAIN_STATE.family={childName:'',guardianNames:'',signedAt:null,clauses:[]};window.DOMAIN_STATE.growth=window.normalizeGrowthState({});
    window.ACHIEVEMENT_STATE.cultivationItems=[];window.ACHIEVEMENT_STATE.accidentalItems=[];window.ACHIEVEMENT_STATE.portfolio={schemaVersion:1,items:[],notes:{}};
    window.NOTE_STATE.journalText='';window.NOTE_STATE.historyEntries=[];window.NOTE_STATE.todayAutoLogs=[];window.NOTE_STATE.mediaList=[];
    window.USER_PROFILE_STATE.violationRecords=[];
    await cleanStorage.syncRuntimeToVault();
    const cleanKeys=[...cleanFiles.keys()];
    out.cleanVaultDefaultRootAndLazyFolders=cleanKeys.every(k=>k==='成长档案'||k.startsWith('成长档案/'))&&cleanKeys.some(k=>k.startsWith('成长档案/01_School_校史馆/02_Projects/')&&k.endsWith('.md'))&&!cleanKeys.some(k=>/(?:02_Dojo|03_Cognition|04_Classics|05_Treasury|06_Achievements|07_Baseline|08_Daily|09_Bounties|10_FamilyLetters|11_Growth|attachments)/.test(k))&&!cleanKeys.some(k=>k.endsWith('.json')&&!k.startsWith('成长档案/00_Island_Core/'))&&!cleanFiles.has('成长档案/00_Island_Core/app_state_snapshot.json')&&cleanFiles.has('成长档案/00_Island_Core/domain_state.json');

    // 32. Add Node modal includes visible "🏁 目标评估" tab in both Full & Simple mode, supports adding/removing metrics and creating an evaluate card
    const evalModalProj=window.GANTT_PROJECTS[0];
    const evalModalGoal=window.domainNode({id:'eval-modal-goal',nodeType:'goal',title:'关联目标卡片',plannedDate:today,frequency:'once',isCheckinNode:false,cardPayload:{metrics:[{id:'em-1',name:'测试指标',targetValue:'≥90%'}]}},evalModalProj);
    window.DOMAIN_STATE.nodesByProject[evalModalProj.id]=[evalModalGoal];
    window.PROJECT_CANVAS_STORE[evalModalProj.id]={nodes:[evalModalGoal],edges:[]};
    window.enterTertiaryWorkspace(evalModalProj.id);
    window.openTertiaryAddNodeModal();
    const tabsAll=Array.from(document.querySelectorAll('#modal-tertiary-add-node [data-creator-type]'));
    const evalTab=document.getElementById('node-creator-tab-evaluate');
    const evalTabRectFull=evalTab?.getBoundingClientRect();
    const rootEl=document.querySelector('.youth-island-plugin-root')||document.body;
    rootEl.classList.add('child-simple-mode');
    const evalTabRectSimple=evalTab?.getBoundingClientRect();
    rootEl.classList.remove('child-simple-mode');
    const typesBar=document.querySelector('#modal-tertiary-add-node .node-creator-types');
    window.selectNodeCreatorType('evaluate');
    const cardTypeAttr=document.getElementById('node-creator-card')?.dataset.nodeType;
    window.addNodeCreatorRow();
    const rowsAfterAdd=document.querySelectorAll('#node-creator-card .node-creator-list-row').length;
    window.removeNodeCreatorRow(0);
    const rowsAfterRemove=document.querySelectorAll('#node-creator-card .node-creator-list-row').length;
    document.querySelector('#node-creator-card [data-creator-field="title"]').value='手动新增的目标评估卡';
    document.querySelector('#node-creator-card [data-creator-field="targetGoalId"]').value=evalModalGoal.id;
    const evalCreatedOk=window.submitNodeCreator(false);
    const createdEvalNode=(window.DOMAIN_STATE.nodesByProject[evalModalProj.id]||[]).find(n=>n.title==='手动新增的目标评估卡');
    out.addNodeModalIncludesEvaluateType=tabsAll.length===7&&!!evalTab&&evalTab.textContent.includes('目标评估')&&evalTabRectFull.width>0&&evalTabRectFull.height>0&&evalTabRectSimple.width>0&&evalTabRectSimple.height>0&&typesBar.scrollWidth<=typesBar.clientWidth+1&&cardTypeAttr==='evaluate'&&rowsAfterAdd===1&&rowsAfterRemove===0&&evalCreatedOk===true&&createdEvalNode?.nodeType==='evaluate'&&createdEvalNode?.cardPayload?.targetGoalId===evalModalGoal.id&&!!document.getElementById(createdEvalNode.id);

    // 33. Check-in workspace header & summary layout: no text overflow, accurate badge, summary nested inside planning standard
    window.openGoalAcceptance(createdEvalNode.id);
    const execTopbar=document.querySelector('#exec-task-workspace > .exec-ws-topbar');
    const execBadgeText=document.getElementById('exec-popup-badge')?.textContent||'';
    const execTitleEl=document.getElementById('exec-popup-title');
    const topRect=execTopbar?.getBoundingClientRect(),titleRect=execTitleEl?.getBoundingClientRect();
    const summaryInsideStandard=!!document.querySelector('#island-execution-standard #island-project-summary-card');
    const compactChildrenCount=Array.from(document.querySelectorAll('#exec-task-workspace .compact-execution > *')).filter(el=>!el.hidden&&el.style.display!=='none').length;
    out.checkinHeaderAndSummaryLayoutClean=!!execTopbar&&execBadgeText.includes('目标评估')&&execTopbar.scrollWidth<=execTopbar.clientWidth+1&&execTopbar.scrollHeight<=execTopbar.clientHeight+2&&!!topRect&&!!titleRect&&titleRect.top>=topRect.top&&titleRect.bottom<=topRect.bottom&&titleRect.right<=topRect.right&&summaryInsideStandard&&compactChildrenCount===3;
    const evalHasNoTimer=!document.getElementById('island-real-timer')&&!document.getElementById('island-real-elapsed')&&!(document.getElementById('island-execution-standard')?.textContent||'').includes('计划专注：0');
    window.closeExecCardPopupView();

    // 34. Focus timer only appears when card configures plannedMinutes > 0 (hidden on evaluate / 0-minute cards, shown on timed drill)
    const timedDrill=window.domainNode({id:'timed-drill-check',nodeType:'drill',title:'十五分钟专注实训',plannedDate:today,frequency:'once',isCheckinNode:true,duration:15,evidenceType:'none'},evalModalProj);
    const untimedDrill=window.domainNode({id:'untimed-drill-check',nodeType:'drill',title:'无需计时练习',plannedDate:today,frequency:'once',isCheckinNode:true,duration:0,evidenceType:'none'},evalModalProj);
    window.DOMAIN_STATE.nodesByProject[evalModalProj.id].push(timedDrill,untimedDrill);
    window.openDomainTask(untimedDrill.id+'@'+today);
    const untimedHasNoTimer=!document.getElementById('island-real-timer')&&!!document.querySelector('.island-real-execution-entry.is-no-timer');
    window.closeExecCardPopupView();
    window.openDomainTask(timedDrill.id+'@'+today);
    const timedHasTimer=!!document.getElementById('island-real-timer')&&!!document.getElementById('island-real-elapsed')&&(document.getElementById('island-execution-standard')?.textContent||'').includes('计划专注：15 分钟');
    window.closeExecCardPopupView();
    out.focusTimerOnlyShownWhenPlanned=evalHasNoTimer&&untimedHasNoTimer&&timedHasTimer;

    // 35. Achievement Hall redesign: manual add, pavilion+highlight categories, explicit deposit button on achieved evaluate card, zero daily check-ins
    const achProj={id:'proj-ach-gate',title:'百米跑达标挑战',pavilion:'dojo',category:'体魄道场',startDate:today,endDate:today,completedDays:[]};
    const achGoal=window.domainNode({id:'ach-g1',nodeType:'goal',title:'百米跑进16秒',plannedDate:today,frequency:'once',isCheckinNode:false,cardPayload:{metrics:[{id:'am1',name:'百米用时',targetValue:'<=16秒'}]}},achProj);
    const achDaily=window.domainNode({id:'ach-d1',nodeType:'drill',title:'每日起跑加速练习',plannedDate:today,frequency:'once',isCheckinNode:true,duration:0,evidenceType:'none'},achProj);
    const achEvalUnmet=window.domainNode({id:'ach-e-unmet',nodeType:'evaluate',title:'第一次阶段测试评估',plannedDate:today,frequency:'once',isCheckinNode:true,cardPayload:{targetGoalId:achGoal.id}},achProj);
    const achEvalMet=window.domainNode({id:'ach-e-met',nodeType:'evaluate',title:'最终目标达标评估',plannedDate:today,frequency:'once',isCheckinNode:true,cardPayload:{targetGoalId:achGoal.id}},achProj);
    window.DOMAIN_STATE.projects.push(achProj);
    window.DOMAIN_STATE.nodesByProject[achProj.id]=[achGoal,achDaily,achEvalUnmet,achEvalMet];
    window.PROJECT_CANVAS_STORE[achProj.id]={nodes:[achGoal,achDaily,achEvalUnmet,achEvalMet],edges:[]};
    const achCountBefore=window.ACHIEVEMENT_STATE.cultivationItems.length;
    window.triggerGlobalCheckinClosedLoop({taskInstanceId:achDaily.id+'@'+today,reflection:'完成今日起跑练习',media:[],focusSeconds:0});
    const afterDailyCount=window.ACHIEVEMENT_STATE.cultivationItems.length;
    window.openGoalAcceptance(achEvalUnmet.id);
    document.querySelector('#exec-popup-task-view .domain-metric-value').value='17.5';
    document.getElementById('island-real-reflection').value='第一次测速17.5秒，还没进16秒。';
    window.submitRealExecution();
    window.closeExecCardPopupView();
    const afterUnmetCount=window.ACHIEVEMENT_STATE.cultivationItems.length;
    window.openGoalAcceptance(achEvalMet.id);
    document.querySelector('#exec-popup-task-view .domain-metric-value').value='15.4';
    document.getElementById('island-real-reflection').value='最终实测15.4秒，成功达标！';
    window.submitRealExecution();
    window.closeExecCardPopupView();
    const notAutoDumpedBeforeClick=window.ACHIEVEMENT_STATE.cultivationItems.length===achCountBefore;
    window.enterTertiaryWorkspace(achProj.id);
    const unmetCardHasNoDeposit=!document.querySelector('#'+achEvalUnmet.id+' [onclick*="depositGoalToAchievement"]');
    const metCardDepositBtn=document.querySelector('#'+achEvalMet.id+' [onclick*="depositGoalToAchievement"]');
    const metCardHasDepositLabel=!!metCardDepositBtn&&metCardDepositBtn.textContent.includes('沉淀到成就馆');
    const depositedOk=window.depositGoalToAchievement(achEvalMet.id)===true;
    const metAward=window.ACHIEVEMENT_STATE.cultivationItems.find(a=>a.milestoneKey==='goal-achieved:'+achEvalMet.id);
    // Test manual creation of an Honor Achievement into a pavilion category
    window.enterSecondaryWorkspace('achieve','specialized');
    window.openManualAchievementModal('study');
    document.getElementById('manual-ach-title').value='年级数学趣味赛一等奖';
    document.getElementById('manual-ach-category').value='study';
    document.getElementById('manual-ach-date').value=today;
    document.getElementById('manual-ach-desc').value='独立解出全部压轴题，获得老师表扬！';
    const manualCreated=window.submitManualAchievement();
    const hallEntries=window.simpleHallEntries();
    const achHallText=document.getElementById('portfolio-hall')?.textContent||'';
    const noDailyRecordsInHall=hallEntries.every(e=>e.kind==='achievement'||e.kind==='highlight')&&!achHallText.includes('每日起跑加速练习')&&!achHallText.includes('第一次阶段测试评估');
    out.achievementHallOnlyShowsTrueAchievementsAndAutoPrecipitatesMetGoal=afterDailyCount===achCountBefore&&afterUnmetCount===achCountBefore&&notAutoDumpedBeforeClick&&unmetCardHasNoDeposit&&metCardHasDepositLabel&&depositedOk&&!!metAward&&metAward.projectType==='dojo'&&metAward.metrics?.[0]?.actual==='15.4'&&!!manualCreated&&manualCreated.projectType==='study'&&noDailyRecordsInHall&&achHallText.includes('百米跑进16秒')&&achHallText.includes('年级数学趣味赛一等奖')&&!achHallText.includes('成长对照与年鉴');

    // 36. Behavior Code classical prose display: dimension cards render norm titles as clickable classical entries; clicking opens full detail dialog
    const gData=window.DOMAIN_STATE.growth;
    gData.principles.push(
      {id:'cls-p1',revisionId:'r1',step:'gewu',stage:'formal',formationOrigin:'module_summary',sourcePavilion:'study',title:'错题要写清错因再重做一遍',statement:'每次遇到错题先写出为什么错，隔一天再独立重做一遍。',reason:'查漏补缺',question:'',date:today,sourceRefs:[],actionRefs:[],versions:[],archived:false,updatedAt:new Date().toISOString()},
      {id:'cls-p2',revisionId:'r2',step:'gewu',stage:'formal',formationOrigin:'module_summary',sourcePavilion:'study',title:'先读清题目再落笔作答',statement:'读题两遍圈出关键词再动笔。',reason:'减少粗心',question:'',date:today,sourceRefs:[],actionRefs:[],versions:[],archived:false,updatedAt:new Date().toISOString()}
    );
    window.enterSecondaryWorkspace('tree','specialized');
    window.setPrincipleView('formal');
    window.setPrincipleStepFilter('all');
    const classicalEntries=document.querySelectorAll('#principles-workspace .principle-chapter-card[data-step="gewu"] .principle-classic-entry');
    const chapterScroll=document.querySelector('#principles-workspace .principle-chapter-card[data-step="gewu"] .principle-classical-scroll');
    const noBulkySubCardsInChapter=!document.querySelector('#principles-workspace .principle-chapter-card .principle-norm-item');
    classicalEntries[0]?.click();
    const detailModalOpen=!!document.getElementById('principle-detail')&&(document.getElementById('principle-detail').textContent||'').includes('错题要写清错因再重做一遍')&&(document.getElementById('principle-detail').textContent||'').includes('隔一天再独立重做一遍');
    window.closeGrowthDialog('principle-detail');
    out.behaviorCodeClassicalTextScrollAndDetailPopup=classicalEntries.length===2&&!!chapterScroll&&noBulkySubCardsInChapter&&classicalEntries[0].textContent.includes('一、')&&classicalEntries[1].textContent.includes('二、')&&detailModalOpen;

    // 37. Focused Jiafeng inbox modal (ONLY Jiafeng emails, zero unrelated mail categories/compose) -> probation -> 4-card mindmap -> strict promotion gate -> formal
    const curState=window.getDomainState();
    window.ingestRemoteInboxMessages(curState,[
      {remoteMessageId:'<unrelated-bounty-v196@mail>',from:'mom@test.local',to:'kid@test.local',senderName:'妈妈',subject:'悬赏：周末打扫阳台',text:'验收标准：扫干净阳台',receivedAt:new Date().toISOString()},
      {remoteMessageId:'<parent-jiafeng-v195@mail>',from:'mom@test.local',to:'kid@test.local',senderName:'妈妈',subject:'家庭约定：先完成作业再看动画',text:'内容：每天放学先按计划完成作业并整理书桌，再看动画片。\\n原因：先履行责任再享受放松，是我们家的好家风。',receivedAt:new Date().toISOString()}
    ]);
    window.openJiafengInboxModal();
    const jfInboxText=document.getElementById('jiafeng-inbox-dialog')?.textContent||'';
    const jfInboxFocusedOnly=jfInboxText.includes('先完成作业再看动画')&&!jfInboxText.includes('悬赏往来')&&!jfInboxText.includes('成长家书')&&!jfInboxText.includes('家庭协商')&&!jfInboxText.includes('问题讨论')&&!jfInboxText.includes('写一封信')&&!jfInboxText.includes('周末打扫阳台');
    const jfMsg=curState.growth.mailbox.messages.find(m=>m.remoteMessageId==='<parent-jiafeng-v195@mail>');
    const jfNorm=window.adoptPrincipleProposalFromMail(jfMsg.id);
    const jfInboxClosedAfterAdopt=!document.getElementById('jiafeng-inbox-dialog');
    window.openPrincipleAction(jfNorm.id);
    document.getElementById('principle-action-title').value='放学先完成作业再看动画';
    document.getElementById('principle-action-date').value=today;
    document.getElementById('principle-action-days').value='7';
    document.getElementById('principle-action-required').value='4';
    const jfRef=window.submitPrincipleAction();
    const detailChecklistText=document.getElementById('principle-detail')?.textContent||'';
    window.closeGrowthDialog('principle-detail');
    window.enterTertiaryWorkspace(jfRef.projectId);
    const canvasCards=document.querySelectorAll('#tertiary-canvas-world .tertiary-card');
    const jfNodes=curState.nodesByProject[jfRef.projectId]||[];
    const jfEdges=window.PROJECT_CANVAS_STORE[jfRef.projectId]?.edges||[];
    const jfEnd=window.domainShift(today,6);
    curState.records.push(
      {id:'jf-r1',projectId:jfRef.projectId,nodeId:jfRef.nodeId,scheduledDate:today,date:today,validated:true,outcome:'passed',reflection:'第1天做到'},
      {id:'jf-r2',projectId:jfRef.projectId,nodeId:jfRef.nodeId,scheduledDate:window.domainShift(today,1),date:window.domainShift(today,1),validated:true,outcome:'passed',reflection:'第2天做到'},
      {id:'jf-r3',projectId:jfRef.projectId,nodeId:jfRef.nodeId,scheduledDate:window.domainShift(today,2),date:window.domainShift(today,2),validated:true,outcome:'passed',reflection:'第3天做到'},
      {id:'jf-r4',projectId:jfRef.projectId,nodeId:jfRef.nodeId,scheduledDate:jfEnd,date:jfEnd,validated:true,outcome:'passed',reflection:'第4天做到'}
    );
    const blockedBeforeEvalAndReview=window.promotePersonalPrincipleToFormal(jfNorm.id)===false;
    curState.records.push(
      {id:'jf-eval',projectId:jfRef.projectId,nodeId:jfRef.evalNodeId,scheduledDate:jfEnd,date:jfEnd,validated:true,outcome:'passed',goalAchieved:true,reflection:'7天内4次达标，通过评估'},
      {id:'jf-rev',projectId:jfRef.projectId,nodeId:jfRef.reviewNodeId,scheduledDate:jfEnd,date:jfEnd,validated:true,outcome:'passed',reflection:'习惯已经很顺手啦'}
    );
    const jfPromoted=window.promotePersonalPrincipleToFormal(jfNorm.id);
    window.closeGrowthDialog('principle-detail');
    out.familyPactMergedIntoJiafengWorks=jfInboxFocusedOnly&&jfInboxClosedAfterAdopt&&!!jfNorm&&jfNorm.step==='jiafeng'&&jfNorm.stage==='formal'&&detailChecklistText.includes('长期践行打卡')&&detailChecklistText.includes('考察达标评估')&&detailChecklistText.includes('验证复盘沉淀')&&canvasCards.length===4&&jfNodes.map(n=>n.nodeType).join(',')==='goal,habit,evaluate,review'&&jfEdges.length===3&&blockedBeforeEvalAndReview&&!!jfPromoted;

    // 38. Send Parent Email Interaction Format Guide from both relay settings (1-click direct send) & Family Mailbox (preview compose)
    window.openFamilyMailSettings();
    const settingsHasGuideBtn=!!document.querySelector('#family-mail-settings-dialog [onclick*="sendParentMailFormatGuide"]');
    const guideSentMsg=await window.sendParentMailFormatGuide(true);
    const guidePayload=sentPayloads.at(-1);
    window.closeGrowthDialog('family-mail-settings-dialog');
    window.openFamilyMailbox();
    const mailboxHasGuideBtn=!!document.querySelector('#family-mailbox-dialog [onclick*="openParentMailFormatGuide"]');
    const mailboxTabsText=Array.from(document.querySelectorAll('#family-mailbox-dialog .mailbox-filter-tabs button')).map(b=>b.textContent.trim());
    const mailboxThreeCategoriesOnly=mailboxTabsText.length===4&&mailboxTabsText.some(t=>t.includes('悬赏'))&&mailboxTabsText.some(t=>t.includes('行为规范与家风'))&&mailboxTabsText.some(t=>t.includes('成长家书'))&&!mailboxTabsText.some(t=>t.includes('家庭协商')||t.includes('问题讨论'));
    const mbSheetRect=document.querySelector('#family-mailbox-dialog .growth-sheet')?.getBoundingClientRect();
    const mbFirstThread=document.querySelector('#family-mailbox-dialog .mailbox-thread-item');
    const mbThreadStyle=mbFirstThread?getComputedStyle(mbFirstThread):null;
    const mbTopRect=mbFirstThread?.querySelector('.mailbox-thread-top')?.getBoundingClientRect();
    const mbSmallRect=mbFirstThread?.querySelector('small')?.getBoundingClientRect();
    const mailboxLayoutClean=!!mbSheetRect&&mbSheetRect.width>=900&&!!mbFirstThread&&mbThreadStyle?.flexDirection==='column'&&mbFirstThread.scrollWidth<=mbFirstThread.clientWidth+2&&!!mbTopRect&&!!mbSmallRect&&mbSmallRect.top>=mbTopRect.bottom-1&&!(document.getElementById('family-mailbox-dialog')?.textContent||'').includes('采纳这封家长来信寄语')&&!(document.getElementById('family-mailbox-dialog')?.textContent||'').includes('采纳家长核验');
    window.openParentMailFormatGuide();
    const composeGuideBody=document.getElementById('family-mail-body')?.value||'';
    window.closeGrowthDialog('family-mail-compose');
    window.closeGrowthDialog('family-mailbox-dialog');
    out.parentMailFormatGuideSendsAllTemplates=settingsHasGuideBtn&&!!guideSentMsg&&guideSentMsg.status==='sent'&&guidePayload?.to==='parent@test.local'&&guidePayload?.subject.includes('家长邮件交互格式手册')&&!guidePayload?.subject.includes('[YI-THREAD:')&&!guidePayload?.subject.includes('[YI-ACTION:')&&guidePayload?.text.includes('家风：')&&guidePayload?.text.includes('悬赏：')&&guidePayload?.text.includes('验收标准：')&&guidePayload?.text.includes('奖励：')&&mailboxHasGuideBtn&&mailboxThreeCategoriesOnly&&mailboxLayoutClean&&composeGuideBody.includes('家庭约定：')&&composeGuideBody.includes('未完成');

    // 39. Multi-bounty concurrency hardening: top switcher bar, home active count, strict 1:1 project binding, record isolation, and reject unlinked verification mail
    const mbState=window.getDomainState();
    const mbA={id:'mb-a',title:'多悬赏A整理书桌',criteria:'连续三天',reward:'看电影',days:3,createdDate:today,acceptedDate:today,endDate:window.domainShift(today,2),pavilionId:'cultivation',pavilionLabel:'修身阁',status:'accepted',evidence:[]};
    const mbB={id:'mb-b',title:'多悬赏B早睡早起',criteria:'连续五天',reward:'去公园',days:5,createdDate:today,acceptedDate:today,endDate:window.domainShift(today,4),pavilionId:'cultivation',pavilionLabel:'修身阁',status:'accepted',evidence:[]};
    mbState.bounties.unshift(mbA,mbB);
    const mbProjA=window.createProjectForBounty(mbA.id,false);
    mbState.records.push({id:'mb-rec-a1',projectId:mbProjA.id,nodeId:'mb-n1',pavilionId:'cultivation',title:'A悬赏专属打卡',date:today,validated:true,outcome:'passed',reflection:'只属于悬赏A'});
    window.selectDomainBounty(mbB.id);
    window.openBountyModal();
    const switcherVisible=document.getElementById('bounty-multi-switcher')?.hidden===false&&document.querySelectorAll('#bounty-multi-switcher .bounty-switch-pill').length>=2;
    const homeShowsMultiCount=(document.getElementById('home-bounty-timer')?.textContent||'').includes('项悬赏待处理');
    const duplicateBindRejected=window.linkProjectToBounty(mbB.id,mbProjA.id)===false&&!mbB.linkedProjectId;
    const mbBRecords=window.bountyPeriodRecords(mbB);
    const noCrossLeakToB=!mbBRecords.some(r=>r.id==='mb-rec-a1');
    // Unlinked parent email (missing bountyId) must NOT fall back to currently open mbB!
    const orphanMail={id:'orphan-mail-1',remoteMessageId:'<orphan@mail>',threadId:'t-orphan',direction:'inbound',status:'received',category:'share',bountyId:'',from:'parent@test.local',to:'kid@test.local',senderName:'爸爸',subject:'随口夸奖',body:'做得很好！',date:today,createdAt:new Date().toISOString()};
    mbState.growth.mailbox.messages.push(orphanMail);
    const orphanAchievedBlocked=window.markBountyAchievedFromMail(orphanMail.id)===false&&mbB.status==='accepted';
    const orphanUnmetBlocked=window.markBountyUnmetFromMail(orphanMail.id)===false&&mbB.status==='accepted';
    window.closeBountyModal();
    out.multiBountyIsolationAndSwitcherWorks=switcherVisible&&homeShowsMultiCount&&duplicateBindRejected&&noCrossLeakToB&&orphanAchievedBlocked&&orphanUnmetBlocked;

    // 40. v2.1.0 audit fixes: quoted approval mail + submittedAt gate, unmet evaluate re-evaluation, unmet home CTA, starter nodes synced to PROJECT_CANVAS_STORE, deleted custom module isolation
    const v21State=window.getDomainState();
    const v21Bounty={id:'v21-b1',title:'防误判悬赏测试',criteria:'坚持打卡',reward:'书本',days:3,createdDate:today,acceptedDate:today,endDate:window.domainShift(today,2),pavilionId:'study',pavilionLabel:'校史馆',status:'accepted',evidence:[]};
    v21State.bounties.unshift(v21Bounty);
    const quotedApproveMail={id:'v21-mail-1',remoteMessageId:'<v21-q@mail>',threadId:'t-v21',direction:'inbound',status:'received',category:'bounty',bountyId:v21Bounty.id,from:'parent@test.local',to:'kid@test.local',senderName:'爸爸',subject:'Re: 悬赏成果汇报',body:'已达标，奖励：精装绘本\\n\\n------------------ 原始邮件 ------------------\\n如果未达标请回复未达标',date:today,createdAt:new Date().toISOString()};
    v21State.growth.mailbox.messages.push(quotedApproveMail);
    const blockedBeforeSubmit=window.markBountyAchievedFromMail(quotedApproveMail.id)===false&&v21Bounty.status==='accepted';
    v21Bounty.submittedAt=new Date().toISOString();
    const approvedAfterSubmit=window.markBountyAchievedFromMail(quotedApproveMail.id)===true&&v21Bounty.status==='achieved';
    // Home top-right billboard only displays in-progress bounties (never unmet/redeemed), and hides when all bounties are finished
    const v21UnmetBounty={id:'v21-b2',title:'未达标CTA测试',criteria:'测试',reward:'奖励',days:2,createdDate:today,acceptedDate:today,endDate:today,pavilionId:'study',pavilionLabel:'校史馆',status:'unmet',evidence:[]};
    v21State.bounties.unshift(v21UnmetBounty);
    window.selectDomainBounty(v21UnmetBounty.id);
    const billboardEl=document.getElementById('home-bounty-billboard');
    const billboardShowsActiveNotUnmet=!!billboardEl&&billboardEl.hidden===false&&billboardEl.dataset.activeBountyId===v21Bounty.id&&!(document.getElementById('home-bounty-title')?.textContent||'').includes('未达标CTA测试');
    const savedBountiesBackup=[...v21State.bounties];
    v21State.bounties=[{...v21UnmetBounty},{...v21Bounty,status:'redeemed'}];
    window.selectDomainBounty(v21UnmetBounty.id);
    const billboardHiddenWhenAllDone=!!billboardEl&&billboardEl.hidden===true&&billboardEl.style.display==='none';
    v21State.bounties=savedBountiesBackup;
    window.selectDomainBounty(v21Bounty.id);
    const unmetHomeCtaHonest=billboardShowsActiveNotUnmet&&billboardHiddenWhenAllDone;
    // Strict single-submission evaluate closed loop: once evaluated (even unmet), task becomes completed & locked, never stays pending or accepts duplicate check-ins
    const reProj={id:'v21-re-proj',title:'单次评估闭环项目',pavilion:'dojo',category:'体能',startDate:today,endDate:today,status:'active',completedDays:[]};
    const reGoal=window.domainNode({id:'v21-re-goal',nodeType:'goal',title:'跳绳100次目标',plannedDate:today,frequency:'once',isCheckinNode:false,cardPayload:{metrics:[{id:'v21-m1',name:'跳绳次数',targetValue:'>=100次'}]}},reProj);
    const reDaily=window.domainNode({id:'v21-re-daily',nodeType:'habit',title:'每日跳绳练一练',plannedDate:today,endDate:window.domainShift(today,6),frequency:'daily',isCheckinNode:true,cardPayload:{checklist:[{id:'v21-c1',title:'完成热身与跳绳',required:true}]}},reProj);
    const reEval=window.domainNode({id:'v21-re-eval',nodeType:'evaluate',title:'期末跳绳评估',plannedDate:today,frequency:'once',isCheckinNode:true,dependencies:[reDaily.id],cardPayload:{targetGoalId:reGoal.id}},reProj);
    v21State.projects.push(reProj);
    v21State.nodesByProject[reProj.id]=[reGoal,reDaily,reEval];
    window.PROJECT_CANVAS_STORE[reProj.id]={nodes:[reGoal,reDaily,reEval],edges:[]};
    const evalBlockedBeforePractice=window.openGoalAcceptance(reEval.id)===false;
    v21State.records.push({id:'v21-rec-d1',projectId:reProj.id,nodeId:reDaily.id,taskInstanceId:reDaily.id+'@'+today,scheduledDate:today,date:today,validated:true,outcome:'passed'});
    const openedFirstEval=window.openGoalAcceptance(reEval.id)===true;
    document.querySelector('#exec-popup-task-view .domain-metric-value').value='95';
    document.getElementById('island-real-reflection').value='第一次实测95个，还没到100个';
    const firstEvalUnmet=window.submitRealExecution()===true;
    window.closeExecCardPopupView();
    const evalCompletedAfterUnmet=window.domainTasks().find(t=>t.nodeId===reEval.id)?.status==='completed';
    const evalLockedAfterUnmet=window.isNodeCheckinLocked(reEval)===true;
    const progressAfterUnmet=window.computeProjectProgressAndStatus(reProj).complete===false;
    // Re-opening evaluated card opens read-only (submit button disabled) and cannot add a second record
    window.openGoalAcceptance(reEval.id);
    const reopenIsReadonly=document.getElementById('island-real-submit')?.disabled===true;
    const duplicateBlocked=window.submitRealExecution()===false&&v21State.records.filter(r=>r.nodeId===reEval.id).length===1;
    window.closeExecCardPopupView();
    window.refreshDomainProjections();
    const homeEvalCardText=document.getElementById('exec-sync-'+reEval.id+'@'+today)?.textContent||'';
    const homeEvalShowsDoneNotPending=homeEvalCardText.includes('已评估')&&homeEvalCardText.includes('未达成')&&!homeEvalCardText.includes('待打卡');
    // Deleted custom module excluded from principlePlanningPavilions & achievement kept out of study
    window.PAVILION_META['custom-deleted-test']={name:'已删音乐馆',icon:'🎵',cat:'音乐',isDeleted:true};
    window.ACHIEVEMENT_STATE.cultivationItems.unshift({id:'ach-del-mod',date:today,title:'旧音乐馆奖状',projectType:'custom-deleted-test',projectTypeLabel:'已删音乐馆',achievementKind:'manual'});
    const deletedFilteredFromPrinciples=!window.principlePlanningPavilions().some(p=>p.id==='custom-deleted-test');
    const deletedAchNotInStudy=window.allHallAchievements().find(a=>a.id==='ach-del-mod')?.category==='custom-deleted-test';
    delete window.PAVILION_META['custom-deleted-test'];
    window.ACHIEVEMENT_STATE.cultivationItems=window.ACHIEVEMENT_STATE.cultivationItems.filter(a=>a.id!=='ach-del-mod');
    out.v210AuditLogicAndDataFixesWork=blockedBeforeSubmit&&approvedAfterSubmit&&unmetHomeCtaHonest&&evalBlockedBeforePractice&&openedFirstEval&&firstEvalUnmet&&evalCompletedAfterUnmet&&evalLockedAfterUnmet&&progressAfterUnmet&&reopenIsReadonly&&duplicateBlocked&&homeEvalShowsDoneNotPending&&deletedFilteredFromPrinciples&&deletedAchNotInStudy;

    // 41. v2.2.0 card-derived project start/end dates: modal hides manual pickers, recurring card endDate & once card plannedDate freely drive project span
    window.enterSecondaryWorkspace('study','gantt');
    window.openAddProjectModal();
    const modalHidesManualDates=document.getElementById('input-proj-start')?.type==='hidden'&&document.getElementById('input-proj-end')?.type==='hidden'&&!!document.getElementById('proj-auto-cycle-box');
    document.getElementById('input-proj-title').value='卡片自动周期项目';
    const createdAutoProjOk=window.confirmAddNewProject()===true;
    const autoP=window.getDomainState().projects.find(p=>p.title==='卡片自动周期项目');
    const autoInitialDerived=!!autoP&&autoP.startDate===today&&autoP.endDate===today;
    window.enterTertiaryWorkspace(autoP.id);
    window.openNodeCreator();
    window.selectNodeCreatorType('habit');
    document.querySelector('#node-creator-card [data-creator-field="title"]').value='十日循环小习惯';
    document.querySelector('#node-creator-card [data-creator-field="plannedDate"]').value=window.domainShift(today,1);
    const endFieldEl=document.querySelector('#node-creator-card [data-creator-field="endDate"]');
    const creatorShowsEndDate=!!endFieldEl;
    if(endFieldEl)endFieldEl.value=window.domainShift(today,10);
    const createdHabitOk=window.submitNodeCreator(false)===true;
    const expandedByHabit=autoP.startDate===today&&autoP.endDate===window.domainShift(today,10);
    // Extending a once card's plannedDate beyond old endDate freely updates project.endDate without rejection
    const autoDrill=(window.getDomainState().nodesByProject[autoP.id]||[]).find(n=>n.nodeType==='drill');
    window.updateDomainNode(autoDrill.id,'plannedDate',window.domainShift(today,15));
    const expandedByOnceCard=autoP.endDate===window.domainShift(today,15);
    // Edit modal displays card-derived cycle in read-only box
    window.enterSecondaryWorkspace('study','gantt');
    window.openEditProjectModal(autoP.id);
    const editShowsDerivedRange=(document.getElementById('proj-auto-cycle-text')?.textContent||'').includes(window.domainShift(today,15));
    window.closeAddProjectModal();
    out.v220CardDerivedProjectDatesWork=modalHidesManualDates&&createdAutoProjOk&&autoInitialDerived&&creatorShowsEndDate&&createdHabitOk&&expandedByHabit&&expandedByOnceCard&&editShowsDerivedRange;

    // 42. v2.3.0 second-audit fixes: billboard hidden after full renderBountyModalAndBillboard, pre-submission mail blocked, empty bounty project not ended, history date onchange & status names, journal media snapshot isolation, creator edge sync & isCheckinNode dep cleanup, evaluate forced once
    const s23=window.getDomainState();
    const bBackup23=[...s23.bounties];
    s23.bounties=[{id:'v23-done',title:'已完结悬赏',criteria:'完成',reward:'书',days:3,createdDate:today,endDate:today,pavilionId:'study',status:'redeemed',evidence:[]}];
    window.BOUNTY_STATE=s23.bounties[0];
    window.renderBountyModalAndBillboard();
    const billboardReallyHidden=document.getElementById('home-bounty-billboard')?.hidden===true;
    // Pre-submission encouragement reply must NOT approve a later submission
    const subTime=new Date(Date.now()+10000).toISOString();
    const earlyTime=new Date(Date.now()-60000).toISOString();
    const bPre={id:'v23-pre',title:'交卷前回复防误判',criteria:'测试',reward:'玩具',days:5,createdDate:today,acceptedDate:today,endDate:window.domainShift(today,4),pavilionId:'study',status:'accepted',submittedAt:subTime,evidence:[]};
    s23.bounties=[bPre,...bBackup23];
    const earlyMsg={id:'v23-early-msg',remoteMessageId:'<v23-early@mail>',threadId:'t-v23',direction:'inbound',status:'received',category:'bounty',bountyId:bPre.id,from:'parent@test.local',to:'kid@test.local',senderName:'爸爸',subject:'Re: 接受挑战',body:'加油宝贝！',date:today,receivedAt:earlyTime,createdAt:earlyTime};
    s23.growth.mailbox.messages.push(earlyMsg);
    const earlyApproveBlocked=window.markBountyAchievedFromMail(earlyMsg.id)===false&&bPre.status==='accepted';
    // Empty project linked to bounty must NOT be treated as projectEnded on Day 1
    const emptyLinkedProj={id:'v23-empty-proj',title:'待脑图排期空项目',pavilion:'study',category:'学业攻坚',startDate:'',endDate:'',status:'active',completedDays:[]};
    s23.projects.push(emptyLinkedProj);s23.nodesByProject[emptyLinkedProj.id]=[];
    bPre.linkedProjectId=emptyLinkedProj.id;
    const emptyProjNotEnded=window.bountyProjectExecutionReport(bPre).projectEnded===false;
    // History date filters have onchange & unmet/manual status names exist
    window.openGrowthHistory();
    const histDateBound=document.getElementById('history-from')?.getAttribute('onchange')?.includes('applyHistoryFilters')&&document.getElementById('history-to')?.getAttribute('onchange')?.includes('applyHistoryFilters')&&!!document.querySelector('#history-status option[value="unmet"]')&&!!document.querySelector('#history-status option[value="manual"]');
    window.closeGrowthDialog('growth-history-dialog');
    // Journal media snapshot isolation (appending to NOTE_STATE.mediaList does not mutate sealed entry)
    window.openGrowthJournalDate(today);
    const jEditor=document.getElementById('note-journal-textarea');
    if(jEditor)jEditor.value='今天学会了新知识！';
    window.NOTE_STATE.mediaList=[{id:'jm-1',name:'a.jpg',path:'a.jpg',type:'image'}];
    const sealed1=window.sealDomainJournal(false);
    window.NOTE_STATE.mediaList.unshift({id:'jm-2',name:'b.jpg',path:'b.jpg',type:'image'});
    const journalMediaIsolated=!!sealed1&&sealed1.media.length===1&&window.NOTE_STATE.mediaList.length===2;
    // Node creation with dependencies creates '前置' edge; unchecking isCheckinNode cleans downstream dependency; evaluate forced once
    const depProj={id:'v23-dep-proj',title:'依赖连线测试',pavilion:'study',category:'学业攻坚',startDate:today,endDate:today,status:'active',completedDays:[]};
    const depA=window.domainNode({id:'v23-dep-a',nodeType:'drill',title:'前置节点A',plannedDate:today,frequency:'once',isCheckinNode:true},depProj);
    s23.projects.push(depProj);s23.nodesByProject[depProj.id]=[depA];window.PROJECT_CANVAS_STORE[depProj.id]={nodes:[depA],edges:[]};
    window.enterTertiaryWorkspace(depProj.id);
    window.createTertiaryCustomPlanningCard({id:'v23-dep-b',nodeType:'evaluate',title:'后续评估B',plannedDate:today,frequency:'weekly',dependencies:[depA.id]});
    const depB=window.getDomainNode('v23-dep-b');
    const creatorAddedEdge=(window.PROJECT_CANVAS_STORE[depProj.id]?.edges||[]).some(e=>e.sourceId===depA.id&&e.targetId===depB.id&&e.type==='前置');
    const evalForcedOnce=depB?.frequency==='once';
    window.updateDomainNode(depA.id,'isCheckinNode',false);
    const uncheckCleanedDep=!depB.dependencies.includes(depA.id);
    out.v230SecondAuditFixesWork=billboardReallyHidden&&earlyApproveBlocked&&emptyProjNotEnded&&histDateBound&&journalMediaIsolated&&creatorAddedEdge&&evalForcedOnce&&uncheckCleanedDep;

    return out;
  })()`);

  for(const [k,v] of Object.entries(res))check(v===true,k+'='+JSON.stringify(v));
  console.log('Passed '+checks.length+' audit-fix verification checks!');
  return {checks};
}
