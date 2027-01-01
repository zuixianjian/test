import fs from 'node:fs';
import path from 'node:path';
export default async function({evaluate,send,designMode}){
  const version=JSON.parse(fs.readFileSync('manifest.json','utf8')).version,checks=[],check=(ok,label)=>{if(!ok)throw Error(label);checks.push(label);};
  if(!designMode)await evaluate(`(async()=>{
    const root=document.querySelector('.youth-island-plugin-root');root.innerHTML=Harness.ISLAND_UI_HTML;root.style.width='100vw';root.style.height='100vh';document.body.style.margin='0';
    const files=new Map();window.__batchFiles=files;
    const adapter={exists:async p=>files.has(p),read:async p=>files.get(p),readBinary:async p=>{if(!files.has(p))throw Error('missing original');return files.get(p);},write:async(p,t)=>files.set(p,t),writeBinary:async(p,b)=>files.set(p,b),remove:async p=>files.delete(p),getResourcePath:p=>p};
    window.__batchApp={vault:{adapter,createFolder:async p=>files.set(p,'folder')}};window.__batchSettings={vaultRootFolder:'batch',autoSyncVaultMarkdown:true};
    window.__batchStorage=new Harness.VaultStorageAdapter(window.__batchApp,()=>window.__batchSettings);
    window.__saveIslandAttachment=f=>window.__batchStorage.saveAttachment(f);window.__islandAttachmentUrl=p=>p;window.__readIslandAttachment=p=>window.__batchStorage.readAttachment(p);
    window.__exportIslandArchive=(p,b)=>window.__batchStorage.exportArchive(p,b);
    window.__batchDispose=Harness.bootPrototypeRuntime();await window.__batchStorage.hydrateRuntimeFromVault();window.restoreBusinessViews();
  })()`);
  const observed=await evaluate(String.raw`(async()=>{
    const checks=[],check=(ok,label)=>{if(!ok)throw Error(label);checks.push(label);};
    const state=window.getDomainState(),today=window.domainDate(),shift=window.domainShift,close=()=>document.querySelectorAll('.growth-modal').forEach(e=>window.closeGrowthDialog(e.id));
    const base64='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a1ioAAAAASUVORK5CYII=',png=Uint8Array.from(atob(base64),c=>c.charCodeAt(0));
    window.openRegisterAccidentalAchievementModal();const input=document.querySelector('#register-accidental-achievement-modal [data-media-source="gallery"]');
    Object.defineProperty(input,'files',{value:[new File([png],'first.png',{type:'image/png'}),new File([png],'second.png',{type:'image/png'})],configurable:true});await window.handleNativeMediaFiles(input);
    check(window.getHighlightDraftMedia().length===2&&document.getElementById('achieve-acc-image-preview').textContent.includes('first.png')&&document.getElementById('achieve-acc-image-preview').textContent.includes('second.png'),'a multi-file highlight attaches and displays every chosen original');
    const firstId=window.getHighlightDraftMedia()[0].id;window.moveHighlightDraftMedia(firstId,1);check(window.getHighlightDraftMedia()[1].id===firstId,'highlight originals keep the chosen order');
    const second=window.getHighlightDraftMedia()[0];window.removeHighlightDraftMedia(second.id);check(window.getHighlightDraftMedia().length===1&&window.getHighlightDraftMedia()[0].id===firstId,'removing one draft attachment leaves the other original attached');
    Object.defineProperty(input,'files',{value:[new File([png],'third.png',{type:'image/png'})],configurable:true});await window.handleNativeMediaFiles(input);
    document.getElementById('achieve-acc-title').value='完整的多附件高光';document.getElementById('achieve-acc-desc').value='两份原件都属于这次经历';document.getElementById('achieve-acc-date').value=today;
    const highlight=window.submitRegisterAccidentalAchievement();check(highlight.media.length===2&&highlight.media[0].name==='first.png'&&highlight.media[1].name==='third.png'&&highlight.image===highlight.media[0].path,'saving a highlight preserves its full ordered array and legacy cover');
    check(window.getHighlightDraftMedia().length===0&&highlight.media.length===2,'closing the draft does not clear the saved attachment array');
    window.openAchievementDetailModal('accidental',highlight.id);check(document.getElementById('achievement-modal-backdrop')?.textContent?.includes('third.png')||Array.from(document.querySelectorAll('button')).some(b=>b.textContent==='third.png'),'saved highlight details expose the complete original list');window.closeAchievementDetailModal();
    const p={id:'batch-p',pavilion:'study',category:'学业攻坚',title:'批量计划甲',startDate:shift(today,-2),endDate:shift(today,14),completedDays:[],isArchived:false},q={...p,id:'batch-q',title:'批量计划乙',startDate:shift(today,1)};
    for(const project of [p,q]){state.projects.push(project);state.nodesByProject[project.id]=[];window.PROJECT_CANVAS_STORE[project.id]={nodes:[],edges:[],cardsHtml:''};}
    window.enterTertiaryWorkspace(p.id);window.openNodeCreator();window.selectNodeCreatorType('habit');window.addNodeCreatorRow();
    document.querySelector('[data-creator-field="title"]').value='连续新增第一项';document.querySelector('[data-row-field="title"]').value='观察一小步';window.captureNodeCreatorDraft();
    check(window.submitNodeCreator(true)&&document.getElementById('modal-tertiary-add-node').classList.contains('open'),'add-and-continue creates a real node while keeping the form open');
    const created=state.nodesByProject[p.id].at(-1);check(document.querySelector('[data-creator-field="title"]').value===''&&document.querySelector('[data-row-field="title"]').value==='观察一小步','continuous entry clears the title and reuses planning settings');
    document.querySelector('[data-creator-field="title"]').value='连续新增第二项';check(window.submitNodeCreator(true),'a second continuous submission creates the next independent node');
    const created2=state.nodesByProject[p.id].at(-1);check(created.id!==created2.id&&created.cardPayload.checklist[0].id!==created2.cardPayload.checklist[0].id,'continuous nodes and their checklist entries have fresh identities');
    check(!window.submitNodeCreator(true)&&state.nodesByProject[p.id].length===2,'repeated click with a cleared title cannot create a duplicate');
    window.openSaveNodeTemplate();document.getElementById('node-template-name').value='日常观察模板';const template=window.saveNodeTemplate();
    check(template?.plan.nodeType==='habit'&&!template.plan.executionRecords&&!template.plan.achievementId&&!template.plan.dependencies,'templates contain planning standards without execution state or foreign dependencies');
    window.closeNodeCreator();window.enterTertiaryWorkspace(q.id);window.openNodeCreator();document.querySelector('[data-creator-field="title"]').value='乙项目自己的名称';window.openNodeTemplateLibrary();check(window.applyNodeTemplate(template.id),'a saved template can be applied in another project');
    check(document.querySelector('[data-creator-field="title"]').value==='乙项目自己的名称'&&document.querySelector('[data-creator-field="plannedDate"]').value===q.startDate,'template reuse keeps the typed title and chooses a date inside the new project');
    window.submitNodeCreator();const reused=state.nodesByProject[q.id][0];check(reused.executionRecords.length===0&&!reused.achievementId&&reused.cardPayload.checklist[0].id!==created.cardPayload.checklist[0].id,'applied templates never inherit completed facts or row IDs');
    window.enterTertiaryWorkspace(p.id);
    const daily=window.domainNode({id:'batch-daily',title:'保护历史的每日行动',nodeType:'habit',plannedDate:p.startDate,frequency:'daily',evidenceType:'none'},p);state.nodesByProject[p.id].push(daily);window.renderDomainCanvas(p.id);
    const record=window.triggerGlobalCheckinClosedLoop({taskInstanceId:daily.id+'@'+today,reflection:'今天实际完成了观察',focusSeconds:0,media:[]});check(record?.validated,'scheduling fixture has an actual verified occurrence to protect');
    const factBefore=JSON.stringify(state.records),completed=window.projectProgress(p,[daily],state.records).completedInstances;
    window.openBatchScheduleManager();window.toggleBatchScheduleNode(daily.id,true);document.getElementById('batch-schedule-days').value='2';let preview=window.previewBatchSchedule();
    check(preview.changes[0].effectiveFrom===shift(today,1)&&preview.errors.length===0,'batch preview moves the effective boundary beyond an already recorded day');
    window.updateDomainNode(daily.id,'title','预览后改过名称');check(!window.applyBatchSchedule(),'a stale schedule preview cannot overwrite a later node change');
    preview=window.previewBatchSchedule();check(window.applyBatchSchedule(),'a reviewed schedule batch applies as one planning operation');
    check(JSON.stringify(state.records)===factBefore&&window.projectProgress(p,[window.getDomainNode(daily.id)],state.records).completedInstances===completed,'bulk scheduling preserves raw facts and completed occurrence counts');
    check(window.occurrenceDates(window.getDomainNode(daily.id),p).includes(today)&&window.getDomainNode(daily.id).scheduleVersions.length===2,'future schedule segments preserve the old occurrence calendar');
    window.handleTertiaryUndo();check(window.getDomainNode(daily.id).scheduleVersions.length===0&&JSON.stringify(state.records)===factBefore,'one canvas undo restores the whole scheduling batch without undoing effort');
    window.openBatchScheduleManager();window.toggleBatchScheduleNode(daily.id,true);document.getElementById('batch-schedule-days').value='-999';check(window.previewBatchSchedule().errors.length>0&&!window.applyBatchSchedule(),'moving a batch before its effective date blocks the entire apply');
    document.getElementById('batch-schedule-days').value='999999999';check(window.previewBatchSchedule().errors.length>0&&!window.applyBatchSchedule(),'moving outside the supported calendar rejects the entire batch');
    document.getElementById('batch-schedule-days').value='1';document.getElementById('batch-schedule-days').dispatchEvent(new Event('input',{bubbles:true}));check(!window.applyBatchSchedule(),'editing request fields invalidates an earlier schedule preview');
    window.previewBatchSchedule();window.applyBatchSchedule();
    check(window.updateDomainNode(daily.id,'plannedDate',shift(today,4))&&window.occurrenceDates(window.getDomainNode(daily.id),p,shift(today,1),p.endDate)[0]===shift(today,4),'single date editing after a batch updates the real future occurrence schedule');
    check(window.updateDomainNode(daily.id,'frequency','weekly')&&window.occurrenceDates(window.getDomainNode(daily.id),p,shift(today,1),p.endDate).length===2&&JSON.stringify(state.records)===factBefore,'single frequency editing retains protected facts after segmented scheduling');
    window.handleTertiaryUndo();window.handleTertiaryUndo();const scheduleExpected=JSON.stringify(window.getDomainNode(daily.id).scheduleVersions);close();
    const ended={...p,id:'batch-ended',title:'批量已结束',status:'ended'},archived={...p,id:'batch-archived',title:'批量已归档',isArchived:true};
    for(const project of [ended,archived]){state.projects.push(project);state.nodesByProject[project.id]=[];window.PROJECT_CANVAS_STORE[project.id]={nodes:[],edges:[]};}
    window.openBatchProjectManager();for(const id of [p.id,q.id,ended.id,archived.id])window.toggleBatchProject(id,true);let pp=window.previewBatchProjects();check(pp.changes.length===2&&pp.skipped.length===2,'project preview distinguishes eligible changes from ended and archived projects');
    check(window.applyBatchProjects()&&p.status==='paused'&&q.status==='paused'&&!window.domainTasks().some(t=>t.projectId===p.id||t.projectId===q.id),'bulk pause atomically stops task dispatch');
    check(JSON.stringify(state.records)===factBefore&&window.undoBatchProjects()&&p.status==='active'&&q.status==='active','project batch undo restores statuses while retaining all facts');
    window.toggleBatchProject(p.id,true);window.toggleBatchProject(q.id,true);window.previewBatchProjects();window.applyBatchProjects();window.setGrowthProjectStatus(p.id,'active');check(!window.undoBatchProjects()&&q.status==='paused','undo cannot overwrite a project changed after the batch');
    window.toggleBatchProject(q.id,true);document.getElementById('batch-project-action').value='active';window.previewBatchProjects();window.applyBatchProjects();check(q.status==='active'&&ended.status==='ended'&&archived.isArchived,'bulk resume only resumes paused projects');close();
    const shared=highlight.media[0];for(let i=0;i<27;i++)state.growth.observations.push({id:'batch-observation-'+i,date:i===0?today:shift(today,-1),kind:'world',event:i<2?'松树观察 '+i:'其他观察 '+i,sourceKind:'observed',createdAt:new Date().toISOString(),followups:[],media:i<2?[shared]:[]});
    window.NOTE_STATE.historyEntries.push({id:'private-journal',date:today,text:'不应导出的私密随记',mood:null,energy:null,media:[],versions:[]});
    window.openGrowthHistory();check(!document.querySelector('#history-results input[type=checkbox]'),'history initially remains a browsing view without selection checkboxes');
    document.getElementById('history-kind').value='observation';window.applyHistoryFilters();window.enterHistorySelection();window.selectHistoryPage();check(document.querySelectorAll('#history-results input:checked').length===20,'select current page has an explicit 20-row scope');
    window.setHistoryPage(1);window.selectHistoryPage();check(document.getElementById('history-selection-count').textContent.includes('27'),'selection is retained across pages within one filter');
    document.getElementById('history-search').value='松树';window.applyHistoryFilters();check(document.querySelectorAll('#history-results .history-result').length===2&&document.getElementById('history-selection-count').textContent.includes('0'),'search filters real contents and clears selections from the previous scope');
    window.selectFilteredHistory();check(window.previewHistoryExport().entries.length===2,'export preview contains exactly the selected filtered entries');
    const originalArchive=window.__exportIslandArchive;window.__batchExports=[];
    if(originalArchive)window.__exportIslandArchive=async(path,bytes)=>{const result=await originalArchive(path,bytes);window.__batchExports.push({path:result,bytes:Array.from(bytes)});return result;};
    else{const originalURL=URL.createObjectURL.bind(URL),originalClick=HTMLAnchorElement.prototype.click;URL.createObjectURL=blob=>{if(blob.type==='application/zip')window.__batchZipCapture=blob.arrayBuffer().then(b=>window.__batchExports.push({path:'browser-download',bytes:Array.from(new Uint8Array(b))}));return originalURL(blob);};HTMLAnchorElement.prototype.click=function(){if(this.download.endsWith('.zip'))window.__batchDownloadRequested=true;else originalClick.call(this);};}
    const docs=await window.exportSelectedHistory();if(window.__batchZipCapture)await window.__batchZipCapture;check(docs&&window.__batchExports.length===1,'selected documents generate an actual ZIP artifact');
    window.previewHistoryExport();document.getElementById('history-export-media').checked=true;const withMedia=await window.exportSelectedHistory();if(window.__batchZipCapture)await window.__batchZipCapture;check(withMedia?.includeMedia&&window.__batchExports.length===2,'selected originals can be included in a separate portable archive');
    const parse=bytes=>{const b=Uint8Array.from(bytes),v=new DataView(b.buffer),result={};let offset=0;while(v.getUint32(offset,true)===0x04034b50){const length=v.getUint32(offset+18,true),nl=v.getUint16(offset+26,true),extra=v.getUint16(offset+28,true),name=new TextDecoder().decode(b.slice(offset+30,offset+30+nl)),start=offset+30+nl+extra;result[name]=b.slice(start,start+length);offset=start+length;}return result;};
    const docsFiles=parse(window.__batchExports[0].bytes),mediaFiles=parse(window.__batchExports[1].bytes),manifest=JSON.parse(new TextDecoder().decode(mediaFiles['sources.json']));
    check(Object.keys(mediaFiles).filter(p=>p.startsWith('media/')).length===1&&manifest.selection.length===2&&manifest.items.every(i=>i.kind==='observation'),'archives deduplicate originals and include only the reviewed source IDs');
    check(!new TextDecoder().decode(mediaFiles['sources.json']).includes('不应导出的私密随记')&&!Object.keys(docsFiles).some(p=>p.startsWith('media/')),'unselected journal content stays out and documents-only export does not claim original files');
    check(Object.keys(mediaFiles).filter(p=>p.startsWith('items/')).every(p=>new TextDecoder().decode(mediaFiles[p]).includes('../media/')),'included media links point to packaged relative paths');
    window.previewHistoryExport();state.growth.observations.find(o=>o.id==='batch-observation-0').event='松树后来更新过';check(!await window.exportSelectedHistory()&&window.__batchExports.length===2,'an export preview invalidates when a selected source changes');
    window.previewHistoryExport();document.getElementById('history-export-media').checked=true;const reader=window.__readIslandAttachment;window.__readIslandAttachment=async()=>{throw Error('missing')};check(!await window.exportSelectedHistory()&&window.__batchExports.length===2,'missing originals stop the archive instead of falsely reporting a complete export');window.__readIslandAttachment=reader;
    const retry=await window.exportSelectedHistory();if(window.__batchZipCapture)await window.__batchZipCapture;check(retry&&window.__batchExports.length===3,'failed export can be retried without changing selection or creating facts');
    close();window.enterTertiaryWorkspace(p.id);
    return {checks,ids:{highlight:highlight.id,template:template.id,daily:daily.id,record:record.id,p:p.id,q:q.id},scheduleExpected};
  })()`);
  checks.push(...observed.checks);
  const out=path.resolve('scratch/batch-validation');fs.mkdirSync(out,{recursive:true});
  const archives=await evaluate('window.__batchExports');for(let i=0;i<archives.length;i++)fs.writeFileSync(path.join(out,(designMode?'design':'plugin')+'-export-'+i+'.zip'),Buffer.from(archives[i].bytes));
  if(!designMode){
    const recovered=await evaluate(`(async()=>{let blocked=false;try{await window.__batchStorage.readAttachment('../outside')}catch{blocked=true;}await window.__batchStorage.syncRuntimeToVault();await window.__batchStorage.dispose();window.__batchDispose();document.querySelector('.youth-island-plugin-root').innerHTML=Harness.ISLAND_UI_HTML;window.__batchDispose=Harness.bootPrototypeRuntime();window.__batchStorage=new Harness.VaultStorageAdapter(window.__batchApp,()=>window.__batchSettings);await window.__batchStorage.hydrateRuntimeFromVault();window.restoreBusinessViews();const s=window.getDomainState();return {blocked,highlight:window.ACHIEVEMENT_STATE.accidentalItems.find(i=>i.id===${JSON.stringify(observed.ids.highlight)})?.media.length,template:s.management.templates.some(t=>t.id===${JSON.stringify(observed.ids.template)}),schedule:JSON.stringify(window.getDomainNode(${JSON.stringify(observed.ids.daily)}).scheduleVersions),record:s.records.some(r=>r.id===${JSON.stringify(observed.ids.record)})};})()`);
    check(recovered.blocked&&recovered.highlight===2&&recovered.template&&recovered.schedule===observed.scheduleExpected&&recovered.record,'Vault restart preserves multi-media, templates, segmented schedules and original facts; attachment reads stay within the current root');
  }else{
    await evaluate(`window.notifyIslandStateChanged();new Promise(r=>setTimeout(r,500))`);await send('Page.reload');let ready=false;for(let i=0;i<70;i++){if(await evaluate('window.__YOUTH_ISLAND_DESIGN_READY__===true')){ready=true;break;}await new Promise(r=>setTimeout(r,100));}
    check(ready&&await evaluate(`window.ACHIEVEMENT_STATE.accidentalItems.find(i=>i.id===${JSON.stringify(observed.ids.highlight)}).media.length===2&&window.getDomainState().management.templates.some(t=>t.id===${JSON.stringify(observed.ids.template)})&&JSON.stringify(window.getDomainNode(${JSON.stringify(observed.ids.daily)}).scheduleVersions)===${JSON.stringify(observed.scheduleExpected)}`),'standalone reload restores ordered media, templates and schedule segments from IndexedDB');
  }
  await evaluate(`window.enterTertiaryWorkspace(${JSON.stringify(observed.ids.p)});window.openNodeCreator();window.openNodeTemplateLibrary()`);
  const target=await evaluate(`(()=>{const e=document.querySelector('#node-template-library button[onclick^="applyNodeTemplate"]'),r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};})()`);
  await send('Input.dispatchMouseEvent',{type:'mousePressed',...target,button:'left',clickCount:1});await send('Input.dispatchMouseEvent',{type:'mouseReleased',...target,button:'left',clickCount:1});
  check(await evaluate(`!document.getElementById('node-template-library')&&document.getElementById('node-creator-tab-habit').getAttribute('aria-selected')==='true'`),'native pointer input applies a visible planning template');
  await evaluate(`window.closeNodeCreator();document.querySelectorAll('.growth-modal').forEach(e=>window.closeGrowthDialog(e.id));window.enterTertiaryWorkspace(${JSON.stringify(observed.ids.p)})`);
  const clickButton=async selector=>{const point=await evaluate(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});e.scrollIntoView({block:'center',inline:'center'});const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};})()`);await send('Input.dispatchMouseEvent',{type:'mousePressed',...point,button:'left',clickCount:1});await send('Input.dispatchMouseEvent',{type:'mouseReleased',...point,button:'left',clickCount:1});};
  await clickButton('#batch-schedule-launcher');check(await evaluate(`!!document.getElementById('batch-schedule-dialog')`),'native pointer opens batch scheduling from the planning toolbar');
  await evaluate(`window.closeGrowthDialog('batch-schedule-dialog');window.enterSecondaryWorkspace('study')`);
  await clickButton('#batch-project-launcher');check(await evaluate(`!!document.getElementById('batch-project-dialog')`),'native pointer opens project batch management from the Gantt toolbar');
  await evaluate(`window.closeGrowthDialog('batch-project-dialog');window.openGrowthHistory()`);
  for(const [width,height]of [[768,1024],[390,844]]){
    await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
    check(await evaluate(`(()=>{const sheet=document.querySelector('#growth-history-dialog .growth-sheet'),r=sheet.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&sheet.scrollWidth<=sheet.clientWidth+1;})()`),width+'px history filters and batch selection stay within the viewport');
    check(await evaluate(`(()=>{const more=document.querySelector('.history-more-filters'),row=document.querySelector('#history-results .history-result');return !more.open&&row.getBoundingClientRect().top<innerHeight-80;})()`),width+'px default history shows records before expanding advanced filters');
    const shot=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(out,(designMode?'design':'plugin')+'-history-'+width+'.png'),Buffer.from(shot.data,'base64'));
  }
  fs.writeFileSync(path.join(out,(designMode?'design':'plugin')+'-results.json'),JSON.stringify({version,checks},null,2));return {version,suite:'batch',checks};
}
