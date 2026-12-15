import fs from 'node:fs';
import path from 'node:path';
export default async function({evaluate,send,designMode}){
  const checks=[],check=(ok,label)=>{if(!ok)throw Error(label);checks.push(label);};
  if(!designMode)await evaluate(`(async()=>{
    const root=document.querySelector('.youth-island-plugin-root');root.innerHTML=Harness.ISLAND_UI_HTML;root.style.width='100vw';root.style.height='100vh';document.body.style.margin='0';
    const files=new Map();window.__growthFiles=files;
    const adapter={exists:async p=>files.has(p),read:async p=>files.get(p),write:async(p,t)=>files.set(p,t),writeBinary:async(p,b)=>files.set(p,b),remove:async p=>files.delete(p),getResourcePath:p=>p};
    const app={vault:{adapter,createFolder:async p=>files.set(p,'folder')}};
    window.__growthApp=app;window.__growthSettings={vaultRootFolder:'growth',autoSyncVaultMarkdown:true};
    window.__growthStorage=new Harness.VaultStorageAdapter(app,()=>window.__growthSettings);
    window.__saveIslandAttachment=file=>window.__growthStorage.saveAttachment(file);window.__islandAttachmentUrl=p=>p;
    window.__growthDispose=Harness.bootPrototypeRuntime();await window.__growthStorage.hydrateRuntimeFromVault();window.restoreBusinessViews();
  })()`);
  const result=await evaluate(String.raw`(async()=>{
    const checks=[],check=(ok,label)=>{if(!ok)throw Error(label);checks.push(label);};
    const s=window.getDomainState(),today=window.domainDate(),yesterday=window.domainShift(today,-1);
    const closeDialogs=()=>document.querySelectorAll('.growth-modal').forEach(e=>e.id==='family-pact-modal'?window.closeFamilyPactModal():window.closeGrowthDialog(e.id));
    window.switchMainSection('island');window.switchHomeGlobalView('exec');
    check(!!document.querySelector('#growth-home-actions [onclick*=openGrowthObservation]'),'child recording is available directly from the home screen');
    check(window.NOTE_STATE.currentMood===null&&window.NOTE_STATE.currentEnergy===null,'fresh subjective state is unknown, never a positive default');
    const p={id:'growth-test',pavilion:'study',category:'学业攻坚',title:'真实成长项目',startDate:yesterday,endDate:window.domainShift(today,2),isArchived:false,completedDays:[]};s.projects.push(p);
    const n=window.domainNode({id:'growth-goal',nodeType:'goal',title:'逐步改进的观察',plannedDate:today,isCheckinNode:true,evidenceType:'none',metrics:[{id:'value',name:'实测值',targetValue:'>=90'}]},p);
    s.nodesByProject[p.id]=[n];window.PROJECT_CANVAS_STORE[p.id]={nodes:[n],edges:[],cardsHtml:''};window.refreshDomainProjections();
    window.openDomainTask(n.id+'@'+today);document.querySelector('.domain-metric-value').value='70';document.getElementById('island-real-reflection').value='换个方法再试';
    const attempt=window.saveExecutionAttempt();check(attempt?.outcome==='attempted'&&!attempt.validated,'an under-target result can be explicitly saved as a real attempt');
    check(window.projectProgress(p,[n],s.records).progress===0&&!window.ACHIEVEMENT_STATE.cultivationItems.some(a=>a.sourceRecordId===attempt.id),'attempts never satisfy progress or create awards');
    const count=s.records.length;window.saveExecutionAttempt();check(s.records.length===count,'repeated attempt save is idempotent');
    window.NOTE_STATE.dateKey=yesterday;window.ensureBusinessDate();document.querySelector('.domain-metric-value').value='92';check(window.submitRealExecution(),'a visible execution remains usable through a business-day rollover');
    const approved=s.records.find(r=>r.nodeId===n.id&&r.validated);check(approved.metrics[0].actual==='92'&&s.records.find(r=>r.id===attempt.id).metrics[0].actual==='70','passing keeps the original unsuccessful measurement unchanged');
    window.closeExecCardPopupView();window.enterTertiaryWorkspace(p.id);window.updateDomainNode(n.id,'plannedDate',window.domainShift(today,1));
    check(window.getRecordsForDate(today).some(r=>r.sourceNodeId===n.id),'rescheduling does not remove the completed historical occurrence');
    check(window.openDomainRecord(approved.id)&&document.getElementById('growth-record-dialog').textContent.includes('92'),'completed instances retain a readable record after attempted planning changes');closeDialogs();
    p.isArchived=true;check(window.getRecordsForDate(today).some(r=>r.sourceNodeId===n.id),'archiving preserves historical calendar access');
    s.nodesByProject[p.id]=[];window.PROJECT_CANVAS_STORE[p.id].nodes=[];
    check(window.openDomainRecord(approved.id)&&document.getElementById('growth-record-dialog').textContent.includes('>=90'),'deleted source nodes retain their original standards in a read-only record');closeDialogs();
    window.enterSecondaryWorkspace('note','specialized');document.getElementById('note-journal-textarea').value='今天看到了雨后的小虫。';check(window.saveNoteDailyEntry(),'a short journal is a formal saved record');
    check(window.NOTE_STATE.historyEntries.find(e=>e.date===today).mood===null,'saving text does not invent a mood');
    window.switchNoteMood('难过');document.getElementById('note-journal-textarea').value='今天有点难过。';window.saveNoteDailyEntry();
    check(window.NOTE_STATE.historyEntries.find(e=>e.date===today).versions.some(v=>v.text==='今天看到了雨后的小虫。'&&v.mood===null),'journal versions preserve earlier text and subjective state');
    // Simulate an open editor through local midnight without changing the host clock.
    const note=window.NOTE_STATE;note.historyEntries=note.historyEntries.filter(e=>e.date!==today&&e.date!==yesterday);note.dateKey=yesterday;note.journalText='昨天的未完随记';note.currentMood='难过';note.currentEnergy=2;
    const editor=document.getElementById('note-journal-textarea');editor.dataset.journalDate=yesterday;editor.value='昨天输入框里最新的一句';window.ensureBusinessDate();
    check(note.historyEntries.find(e=>e.date===yesterday).text==='昨天输入框里最新的一句','midnight preserves the most recent text under the old date');
    check(document.getElementById('note-journal-textarea').value===''&&note.currentMood===null&&note.currentEnergy===null,'midnight resets the editor, mood and energy together');
    check(!window.saveNoteDailyEntry()&&!note.historyEntries.some(e=>e.date===today),'empty new day cannot accidentally seal yesterday text');
    window.openGrowthJournalDate(yesterday);document.getElementById('note-journal-textarea').value='我明确选择补记昨天';check(window.saveNoteDailyEntry(),'an explicitly selected past date can be supplemented');
    check(note.historyEntries.find(e=>e.date===yesterday).text==='我明确选择补记昨天','backdated journal update targets the chosen date');
    window.openGrowthJournalDate(today);
    window.setGrowthMode('simple');window.openGrowthObservation('world');document.getElementById('growth-event').value='树叶背面有小点';document.getElementById('growth-source').value='observed';
    const bytes=new ArrayBuffer(16044),view=new DataView(bytes),str=(offset,s)=>{for(let i=0;i<s.length;i++)view.setUint8(offset+i,s.charCodeAt(i));};str(0,'RIFF');view.setUint32(4,16036,true);str(8,'WAVEfmt ');view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);view.setUint32(24,8000,true);view.setUint32(28,16000,true);view.setUint16(32,2,true);view.setUint16(34,16,true);str(36,'data');view.setUint32(40,16000,true);
    const audioInput=document.querySelector('[data-picker-context="observation"] [data-media-source="audio"]');Object.defineProperty(audioInput,'files',{value:[new File([bytes],'my-observation.wav',{type:'audio/wav'})],configurable:true});await window.handleNativeMediaFiles(audioInput);
    const obs=window.saveGrowthObservation();check(obs?.event==='树叶背面有小点'&&obs.sourceKind==='observed','one-sentence world observations retain their information source');
    check(obs.media[0]?.type==='audio'&&obs.media[0].path&&obs.media[0].size===16044,'observation audio writes an original file and stays bound to its draft');await window.openDomainMedia(obs.media[0].id);check(!!document.querySelector('#note-preview-modal-body audio[controls]')&&document.getElementById('note-media-preview-modal').style.zIndex==='31000','a saved observation audio original opens above its record dialog');window.closeNoteMediaPreviewModal();
    window.openGrowthFollowup(obs.id);document.getElementById('growth-result').value='第二天的小点变大了';document.getElementById('growth-understanding').value='以前以为是灰尘，现在还需要继续观察';window.saveGrowthFollowup(obs.id);
    check(obs.event==='树叶背面有小点'&&obs.followups[0].understanding.includes('继续观察'),'a new understanding is linked without rewriting the original observation');closeDialogs();
    window.openGrowthObservation('self');document.getElementById('growth-event').value='尚未写完的观察';document.getElementById('growth-event').dispatchEvent(new Event('input',{bubbles:true}));window.closeGrowthDialog('growth-observation-dialog');
    window.openGrowthObservation();check(document.getElementById('growth-event').value==='尚未写完的观察','closing and reopening an observation preserves its draft');closeDialogs();
    window.openInquiryModal();document.getElementById('inquiry-new-cat').value='同伴交往';document.getElementById('inquiry-new-text').value='同学一直拿我的东西，我已经说不愿意。';const inquiry=window.submitNewInquiry();
    check(inquiry.guide.includes('边界')&&inquiry.guide.includes('大人'),'peer questions include boundaries and support, without a moral verdict');
    const inquiryProjectId=window.convertInquiryToPlan(inquiry.id),inquiryProject=s.projects.find(p=>p.id===inquiryProjectId),inquiryNode=s.nodesByProject[inquiryProjectId][0];
    check(inquiryNode.cardPayload.plannedMinutes===0&&inquiryNode.cardPayload.evidenceType==='none','a question creates a lightweight chosen action, not compulsory timed moral practice');
    const done=window.triggerGlobalCheckinClosedLoop({taskInstanceId:inquiryNode.id+'@'+today,focusSeconds:0,reflection:'',media:[],customFieldValues:{observation:'试了，但问题还没有解决'}});check(done?.validated,'the question action can record an actual observation');
    window.openInquiryModal();window.renderInquiryPoolList();check(inquiry.resolutionStatus!=='resolved'&&window.computeProjectProgressAndStatus(inquiryProject).complete,'finishing an action never automatically resolves the child question');
    document.getElementById('growth-inquiry-status-'+inquiry.id).value='resolved';document.getElementById('growth-inquiry-feedback-'+inquiry.id).value='这次我觉得解决了';window.saveInquiryFeedback(inquiry.id);
    check(inquiry.resolutionStatus==='resolved','only explicit child feedback resolves a question');document.getElementById('growth-inquiry-status-'+inquiry.id).value='unresolved';window.saveInquiryFeedback(inquiry.id);check(inquiry.resolutionStatus==='unresolved'&&inquiry.followups.length===2,'questions can be reopened without losing previous feedback');window.closeInquiryModal();
    window.openFamilyProfile();document.getElementById('domain-child').value='孩子';document.getElementById('domain-guardians').value='家长';document.getElementById('domain-clauses').value='家长：先听完孩子的话\n一起：发生分歧先休息';document.getElementById('domain-family-signed').checked=true;window.saveFamilyProfile();
    check(s.family.clauses[0].actor==='guardian'&&s.family.clauses[1].actor==='together','pact clauses retain reciprocal responsibility');
    document.getElementById('pact-violation-reason').value='讨论时没有听完';document.getElementById('pact-remedy-action').value='今天留出时间听完彼此的想法';document.getElementById('pact-remedy-days').value='1';document.getElementById('pact-violation-confirm-chk').checked=true;const repair=window.submitPactViolationAdjudication();
    check(repair?.actor==='guardian'&&window.domainTasks().filter(t=>t.projectId===repair.remedyProjectId).length===1,'family repairs retain actor and use the agreed duration');
    check(!window.confirmFamilyRepair(repair.id),'an unfinished repair cannot be falsely confirmed');
    const rn=s.nodesByProject[repair.remedyProjectId][0];window.triggerGlobalCheckinClosedLoop({taskInstanceId:rn.id+'@'+today,focusSeconds:0,reflection:'听完了彼此的想法',media:[],checklistResults:{[rn.cardPayload.checklist[0].id]:true}});
    window.openFamilyPactModal();document.getElementById('repair-child-'+repair.id).checked=true;document.getElementById('repair-guardian-'+repair.id).checked=true;document.getElementById('repair-note-'+repair.id).value='双方都说完了自己的需要，商量下次先轮流说';check(window.confirmFamilyRepair(repair.id)?.repairStatus==='confirmed','completed repairs close only after both confirmations and a repair explanation');
    const rate=window.refreshBusinessMetrics(),streak=window.USER_PROFILE_STATE.continuousDays;window.USER_PROFILE_STATE.violationCount+=20;check(window.refreshBusinessMetrics()===rate,'historical violations do not permanently reduce current daily progress');check(window.USER_PROFILE_STATE.continuousDays===streak&&streak>0,'family repair facts do not invalidate a day with real verified effort');window.closeFamilyPactModal();
    check(!window.setGrowthProjectStatus(inquiryProjectId,'paused')&&window.computeProjectProgressAndStatus(inquiryProject).key==='done','completed exploration remains completed instead of being paused');const nextInquiryNode=window.domainNode({id:'growth-followup-action',title:'自己选择的下一次尝试',nodeType:'drill',duration:0,evidenceType:'none',plannedDate:today},inquiryProject);s.nodesByProject[inquiryProjectId].push(nextInquiryNode);window.PROJECT_CANVAS_STORE[inquiryProjectId].nodes=s.nodesByProject[inquiryProjectId];
    const beforePause=window.domainTasks().filter(t=>t.projectId===inquiryProjectId).length;window.setGrowthProjectStatus(inquiryProjectId,'paused');check(beforePause>0&&!window.domainTasks().some(t=>t.projectId===inquiryProjectId),'pausing stops task dispatch');check(window.openDomainRecord(done.id),'paused projects keep their recorded history');closeDialogs();window.setGrowthProjectStatus(inquiryProjectId,'active');check(window.domainTasks().some(t=>t.projectId===inquiryProjectId),'resuming restores the plan without recreating facts');
    window.setGrowthProjectStatus(inquiryProjectId,'ended');check(!window.domainTasks().some(t=>t.projectId===inquiryProjectId),'ending exploration stops the remaining tasks');
    window.openGrowthReview();check(document.getElementById('growth-week-dialog').textContent.includes('树叶背面有小点'),'weekly review references real current-week experiences');document.getElementById('growth-week-noticed').value='我愿意承认还不知道';document.getElementById('growth-week-changed').value='我发现猜测需要观察来验证';const weekly=window.saveGrowthWeekReview();check(weekly.sourceRefs.some(r=>r.id===obs.id),'weekly review retains stable source references');
    closeDialogs();window.openRegisterAccidentalAchievementModal();document.getElementById('achieve-acc-title').value='第一次主动问问题';document.getElementById('achieve-acc-desc').value='今天勇敢地问了';document.getElementById('achieve-acc-date').value=today;check(window.submitRegisterAccidentalAchievement(),'a text-only life highlight does not require a photograph');
    return {checks,ids:{observation:obs.id,attempt:attempt.id,approved:approved.id,inquiry:inquiry.id,repair:repair.id,weekly:weekly.id}};
  })()`);
  checks.push(...result.checks);
  if(!designMode){
    const restored=await evaluate(String.raw`(async()=>{
      await window.__growthStorage.syncRuntimeToVault();const files=window.__growthFiles;
      const observationPath=Array.from(files.keys()).find(p=>p.includes('observation-'+${JSON.stringify(result.ids.observation)}));
      const observation=files.get(observationPath),index=JSON.parse(files.get('growth/00_Island_Core/notes_index.json'));
      const exported=!!observation&&observation.includes('现在还需要继续观察')&&index.growth.some(n=>n.id===${JSON.stringify(result.ids.observation)});
      const md=Array.from(files.entries()).filter(([p])=>p.endsWith('.md')).map(([,t])=>t).join('\n');
      const attempted=md.includes('真实尝试，未验收通过')&&md.includes(${JSON.stringify(result.ids.attempt)});
      await window.__growthStorage.hydrateRuntimeFromVault();window.restoreBusinessViews();
      const s=window.getDomainState();return {exported,attempted,observations:s.growth.observations.length,followups:s.growth.observations[0].followups.length,attempt:s.records.find(r=>r.id===${JSON.stringify(result.ids.attempt)})?.outcome,repair:window.USER_PROFILE_STATE.violationRecords.find(r=>r.id===${JSON.stringify(result.ids.repair)})?.repairStatus,feedback:window.INQUIRY_POOL_STATE.find(i=>i.id===${JSON.stringify(result.ids.inquiry)})?.followups.length};
    })()`);
    check(restored.exported&&restored.attempted,'Markdown and note indexes export observations, evolving understanding and attempts');
    check(restored.observations===1&&restored.followups===1&&restored.attempt==='attempted'&&restored.repair==='confirmed'&&restored.feedback===2,'canonical save and hydration preserve every new growth lifecycle');
    const rebooted=await evaluate(`(async()=>{await window.__growthStorage.dispose();window.__growthDispose();document.querySelector('.youth-island-plugin-root').innerHTML=Harness.ISLAND_UI_HTML;window.__growthDispose=Harness.bootPrototypeRuntime();window.__growthStorage=new Harness.VaultStorageAdapter(window.__growthApp,()=>window.__growthSettings);await window.__growthStorage.hydrateRuntimeFromVault();window.restoreBusinessViews();return window.getDomainState().growth.observations.some(o=>o.id===${JSON.stringify(result.ids.observation)}&&o.followups.length===1);})()`);
    check(rebooted,'a complete runtime restart restores observation IDs and changing understanding');
  }else{
    const saved=await evaluate(`(async()=>{window.notifyIslandStateChanged();await new Promise(r=>setTimeout(r,500));const saved=await window.designData('state');return saved.domain.growth.observations.some(o=>o.id===${JSON.stringify(result.ids.observation)}&&o.followups.length===1);})()`);
    check(saved,'standalone IndexedDB saves actual observations and their follow-ups');
    await send('Page.reload');
    let ready=false;for(let i=0;i<60;i++){if(await evaluate('window.__YOUTH_ISLAND_DESIGN_READY__===true')){ready=true;break;}await new Promise(r=>setTimeout(r,100));}
    const retained=ready&&await evaluate(`window.getDomainState().growth.observations.some(o=>o.id===${JSON.stringify(result.ids.observation)}&&o.followups.length===1)&&window.getDomainState().records.some(r=>r.id===${JSON.stringify(result.ids.attempt)}&&r.outcome==='attempted')`);
    check(retained,'a full standalone page reload preserves original attempt and observation facts');
  }
  await evaluate(`document.querySelectorAll('.growth-modal').forEach(e=>e.id==='family-pact-modal'?window.closeFamilyPactModal():window.closeGrowthDialog(e.id));window.switchMainSection('island');window.switchHomeGlobalView('exec');window.switchExecSubView('day');`);
  await evaluate(`window.openChildMoreTools();const details=document.querySelector('#child-more-tools details');if(details)details.open=true`);
  const target=await evaluate(`(()=>{const el=[...document.querySelectorAll('#child-more-tools button')].find(b=>b.getAttribute('onclick')==="openChildTool('history')"),r=el.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};})()`);
  await send('Input.dispatchMouseEvent',{type:'mousePressed',...target,button:'left',clickCount:1});await send('Input.dispatchMouseEvent',{type:'mouseReleased',...target,button:'left',clickCount:1});
  check(await evaluate(`!!document.getElementById('growth-history-dialog')`),'native mouse input opens the home history action');
  await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
  check(await evaluate(`!document.getElementById('growth-history-dialog')`),'Escape closes the growth dialog');
  await evaluate(`document.querySelectorAll('.growth-modal').forEach(e=>e.id==='family-pact-modal'?window.closeFamilyPactModal():window.closeGrowthDialog(e.id));window.openGrowthJournalDate(window.domainDate());`);
  const dir=path.resolve('scratch/growth-validation');fs.mkdirSync(dir,{recursive:true});
  for(const [width,height,name] of [[1366,1000,'landscape'],[768,1024,'portrait']]){
    await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
    const layout=await evaluate(`(()=>{const root=document.getElementById('growth-journal-root'),field=document.getElementById('note-journal-textarea'),r=field.getBoundingClientRect();return {overflow:root.scrollWidth>root.clientWidth+2,width:r.width,visible:r.bottom>0&&r.top<innerHeight};})()`);
    check(!layout.overflow&&layout.width>200&&layout.visible,name+' journal keeps the child text field visible without horizontal overflow');
    const shot=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(dir,(designMode?'design-':'plugin-')+name+'.png'),Buffer.from(shot.data,'base64'));
  }
  fs.writeFileSync(path.join(dir,(designMode?'design':'plugin')+'.json'),JSON.stringify({checks,ids:result.ids},null,2));
  return {version:'1.3.0',suite:'growth',checks};
}
