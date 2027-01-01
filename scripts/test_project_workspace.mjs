import fs from 'node:fs';
import path from 'node:path';
export default async function({evaluate,send,designMode}){
  const checks=[],check=(ok,label)=>{if(!ok)throw Error(label);checks.push(label);},pause=(ms=120)=>new Promise(r=>setTimeout(r,ms));
  if(!designMode)await evaluate(`(async()=>{const root=document.querySelector('.youth-island-plugin-root');root.innerHTML=Harness.ISLAND_UI_HTML;root.style.width='100vw';root.style.height='100vh';document.body.style.margin='0';const files=new Map();window.__projectFiles=files;const adapter={exists:async p=>files.has(p),read:async p=>files.get(p),readBinary:async p=>files.get(p),write:async(p,t)=>files.set(p,t),writeBinary:async(p,b)=>files.set(p,b),remove:async p=>files.delete(p),getResourcePath:p=>p};window.__projectApp={vault:{adapter,createFolder:async p=>files.set(p,'folder')}};window.__projectSettings={vaultRootFolder:'projects',autoSyncVaultMarkdown:true};window.__projectStorage=new Harness.VaultStorageAdapter(window.__projectApp,()=>window.__projectSettings);window.__saveIslandAttachment=f=>window.__projectStorage.saveAttachment(f);window.__islandAttachmentUrl=p=>p;window.__projectDispose=Harness.bootPrototypeRuntime();await window.__projectStorage.hydrateRuntimeFromVault();window.restoreBusinessViews();})()`);
  await evaluate(`window.growthData().interfaceMode='full';window.installChildExperience()`);
  const facts=await evaluate(`(async()=>{const s=window.getDomainState(),d=window.domainDate(),base={pavilion:'study',category:'学业攻坚',startDate:d,endDate:window.domainShift(d,2),completedDays:[]},values=[['planned',{}],['pending',{}],['future',{startDate:window.domainShift(d,40),endDate:window.domainShift(d,43)}],['exec',{}],['done',{}],['paused',{status:'paused'}],['ended',{status:'ended'}],['adjustment',{startDate:window.domainShift(d,-5),endDate:window.domainShift(d,-1)}],['archived',{}],['long',{startDate:window.domainShift(d,-900),endDate:window.domainShift(d,900)}],...Array.from({length:12},(_,i)=>['filler-'+i,{}]),['other',{pavilion:'dojo'}],['custom',{pavilion:'custom-project-scope'}]];
  PAVILION_META['custom-project-scope']={...PAVILION_META.study,name:'另一个同分类模块',cat:'学业攻坚',hasGantt:true};
  for(const [id,extra]of values){const p={...base,...extra,id:'projects-'+id,title:'探索 '+id,desc:'来自各自模块的真实规划说明'};s.projects.push(p);const nodes=id==='planned'?[]:[window.domainNode({id:p.id+'-node',nodeType:'drill',duration:0,evidenceType:'none',frequency:id==='exec'?'daily':'once',plannedDate:id==='adjustment'?p.startDate:id==='future'?p.startDate:d},p)];s.nodesByProject[p.id]=nodes;window.PROJECT_CANVAS_STORE[p.id]={nodes,edges:[]};}
  const longTitle=s.projects.find(p=>p.id==='projects-adjustment');longTitle.title='长项目名称'.repeat(10);longTitle.desc='标题与说明很长时，仍能查看进度、状态并使用每个操作按钮。'.repeat(5);
  const png=Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a1ioAAAAASUVORK5CYII='),c=>c.charCodeAt(0)),media=await window.persistDomainMedia(new File([png],'探索过程.png',{type:'image/png'}));
  for(const id of ['exec','done','archived']){const r=window.triggerGlobalCheckinClosedLoop({taskInstanceId:'projects-'+id+'-node@'+d,reflection:'记录了亲自尝试的过程',focusSeconds:0,media:id==='exec'?[media]:[]});if(!r?.validated)throw Error('invalid fixture '+id);}
  window.toggleProjectArchive('projects-archived');window.closeGrowthDialog('project-archive-bridge');window.enterSecondaryWorkspace('study','gantt');window.__projectFacts=JSON.stringify(s.records);return {record:s.records.find(r=>r.projectId==='projects-exec').id,media:media.path};})()`);await pause();
  const click=async selector=>{await evaluate(`document.querySelector(${JSON.stringify(selector)}).scrollIntoView({block:'nearest',inline:'nearest'})`);await pause();const point=await evaluate(`(()=>{const r=document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};})()`);await send('Input.dispatchMouseEvent',{type:'mousePressed',...point,button:'left',clickCount:1});await send('Input.dispatchMouseEvent',{type:'mouseReleased',...point,button:'left',clickCount:1});await pause();};
  const row=id=>'#gantt-table-rows [data-project-id="projects-'+id+'"]',action=(id,code)=>row(id)+' button[onclick^="'+code+'"]';
  check(await evaluate(`[...document.querySelectorAll('.project-row-actions button')].every(b=>b.querySelector('svg[aria-hidden=true]')&&b.getAttribute('aria-label')&&b.title&&b.querySelector('.project-action-label').getBoundingClientRect().width<=1)`),'row actions show compact SVG icons with accessible names and complete tooltips');
  check(await evaluate("document.querySelectorAll('.gantt-project-row').length===22&&!document.querySelector('.gantt-project-row[data-project-id=projects-other]')&&!document.querySelector('.gantt-project-row[data-project-id=projects-custom]')&&document.getElementById('count-all').textContent==='22'"),'module list and all-count exclude other module IDs even when their categories are identical');
  check(await evaluate("document.getElementById('gantt-category-filters').getBoundingClientRect().height===0&&document.querySelector('#gantt-table-col .gantt-table-header').children.length===4&&[...document.querySelectorAll('.gantt-project-row')].every(r=>r.children.length===4)"),'category filter and category column are removed from the visible project workbench');
  const expected={planned:'planned',pending:'pending',future:'pending',exec:'exec',done:'done',paused:'paused',ended:'ended',adjustment:'adjustment',archived:'archived'};
  for(const [id,state]of Object.entries(expected))check(await evaluate(`document.querySelector(${JSON.stringify(row(id))}).dataset.projectState===${JSON.stringify(state)}`),'project '+id+' has the correct unified '+state+' state');
  check(await evaluate("document.getElementById('count-pending').textContent==='15'&&document.getElementById('count-exec').textContent==='1'&&document.getElementById('count-paused').textContent==='1'&&document.getElementById('count-ended').textContent==='1'&&document.getElementById('count-adjustment').textContent==='1'"),'status counters use module scope and distinguish execution, pause, end and expired planning');
  for(const [id,state]of Object.entries(expected)){await click('#gantt-status-filters [data-status-key="'+state+'"]');check(await evaluate(`[...document.querySelectorAll('.gantt-project-row')].every(r=>r.dataset.projectState===${JSON.stringify(state)})&&!!document.querySelector(${JSON.stringify(row(id))})`),'native '+state+' status filter shows matching projects');}
  await evaluate("window.filterGanttStatus('进行中')");check(await evaluate("document.querySelectorAll('.gantt-project-row').length===1&&document.getElementById('count-all').textContent==='22'"),'Chinese status API and stable counters agree with the active filter');
  await evaluate("window.enterSecondaryWorkspace('dojo','gantt')");check(await evaluate("document.querySelectorAll('.gantt-project-row').length===1&&document.querySelector('.gantt-project-row').dataset.projectId==='projects-other'&&document.getElementById('count-all').textContent==='1'&&document.querySelector('[data-status-key=all]').getAttribute('aria-pressed')==='true'"),'switching modules clears the old status filter and shows only the new module');
  await evaluate("window.enterSecondaryWorkspace('custom-project-scope','gantt')");check(await evaluate("document.querySelectorAll('.gantt-project-row').length===1&&document.querySelector('.gantt-project-row').dataset.projectId==='projects-custom'"),'custom modules with a duplicate category retain their own project identity');await evaluate("window.enterSecondaryWorkspace('study','gantt')");
  await click('#batch-project-launcher');check(await evaluate("document.querySelectorAll('#batch-project-list [data-batch-project]').length===22&&!document.querySelector('#batch-project-list [value=projects-other]')"),'module batch controls list only projects belonging to the current module');
  await evaluate("window.toggleBatchProject('projects-other',true);window.previewBatchProjects()");check(await evaluate("document.getElementById('batch-project-preview').textContent.includes('不属于当前模块')&&!window.applyBatchProjects()"),'a forged cross-module batch selection cannot change another module');await evaluate("window.closeGrowthDialog('batch-project-dialog')");
  await click(action('exec','setGrowthProjectStatus'));check(await evaluate("window.computeProjectProgressAndStatus(window.getDomainState().projects.find(p=>p.id==='projects-exec')).key==='paused'&&!window.domainTasks().some(t=>t.projectId==='projects-exec')&&document.getElementById('count-paused').textContent==='2'"),'row pause stops dispatch and atomically updates list status and counters');
  await click(action('exec','setGrowthProjectStatus'));check(await evaluate("window.domainTasks().some(t=>t.projectId==='projects-exec'&&t.date>window.domainDate())&&document.getElementById('count-exec').textContent==='1'&&JSON.stringify(window.getDomainState().records)===window.__projectFacts"),'resume restores eligible future instances without duplicating prior records');
  await click(action('exec','openGrowthProjectEnd'));await evaluate("document.getElementById('growth-project-end-reason').value='先把注意力放到另一件事'");await click('#growth-project-end .growth-button:not(.is-secondary)');
  check(await evaluate("window.getDomainState().projects.find(p=>p.id==='projects-exec').status==='ended'&&!window.domainTasks().some(t=>t.projectId==='projects-exec')&&document.getElementById('count-ended').textContent==='2'&&JSON.stringify(window.getDomainState().records)===window.__projectFacts"),'ending an exploration records its reason, stops dispatch and preserves facts');
  await click(action('exec','setGrowthProjectStatus'));check(await evaluate("document.querySelector('.gantt-project-row[data-project-id=projects-exec]').dataset.projectState==='exec'"),'continuing an ended exploration derives its state from real records');
  await evaluate("window.openGrowthProjectEnd('projects-pending');window.setGrowthProjectStatus('projects-pending','paused')");check(await evaluate("!window.confirmGrowthProjectEnd('projects-pending')&&window.getDomainState().projects.find(p=>p.id==='projects-pending').status==='paused'"),'a stale or closed end confirmation cannot overwrite a newer pause');await evaluate("window.setGrowthProjectStatus('projects-pending','active')");
  check(await evaluate("!window.setGrowthProjectStatus('projects-done','paused')&&!window.setGrowthProjectStatus('projects-archived','active')&&!window.toggleProjectArchive('projects-pending')"),'completed and archived lifecycle rules reject misleading pause/resume and premature archive');
  await click(action('archived','toggleProjectArchive'));check(await evaluate("document.querySelector('.gantt-project-row[data-project-id=projects-archived]').dataset.projectState==='done'&&document.getElementById('count-archived').textContent==='0'"),'unarchiving recomputes completion instead of claiming execution has restarted');await click(action('archived','toggleProjectArchive'));await evaluate("window.closeGrowthDialog('project-archive-bridge')");
  await click(action('adjustment','setGrowthProjectStatus'));await click(action('adjustment','setGrowthProjectStatus'));check(await evaluate("document.querySelector('.gantt-project-row[data-project-id=projects-adjustment]').dataset.projectState==='adjustment'&&!window.domainTasks().some(t=>t.projectId==='projects-adjustment'&&t.date===window.domainDate())"),'resuming a past-end project keeps it awaiting adjustment and does not fabricate a current task');
  const out=path.resolve('scratch/projects-validation'),mode=designMode?'design':'plugin';fs.mkdirSync(out,{recursive:true});const geometry=[];
  for(const [width,height]of [[1366,900],[1024,768],[768,1024]]){
    await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});await evaluate("window.filterGanttStatus('all');document.getElementById('gantt-table-rows').scrollTop=0;document.getElementById('gantt-timeline-col').scrollTop=0");await pause();
    const layout=await evaluate(`(()=>{const read=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,right:r.right,bottom:r.bottom};};return {width:${width},list:read(document.getElementById('gantt-table-col')),timeline:read(document.getElementById('gantt-timeline-col')),leftFirst:read(document.querySelector('.gantt-project-row')),rightFirst:read(document.querySelector('.gantt-timeline-row'))};})()`);geometry.push(layout);
    check(await evaluate("[...document.querySelectorAll('.gantt-project-row')].every(row=>[...row.querySelectorAll('button')].every(b=>{const a=b.getBoundingClientRect(),r=row.getBoundingClientRect();return a.left>=r.left&&a.right<=r.right+1&&a.top>=r.top&&a.bottom<=r.bottom+1&&a.width===34&&a.height===34}))"),width+'px keeps every 34px icon inside its project row horizontally and vertically');
    check(layout.leftFirst.height===104&&await evaluate(`Array.from(document.querySelectorAll('.gantt-project-row')).every(row=>{
      const bottom=row.getBoundingClientRect().bottom;
      return Array.from(row.children).every(column=>column.getBoundingClientRect().bottom<bottom);
    })`),width+'px compact rows contain project titles, progress, status details and actions');
    check(layout.timeline.width>200&&layout.timeline.right<=width&&Math.abs(layout.leftFirst.y-layout.rightFirst.y)<2&&Math.abs(layout.leftFirst.height-layout.rightFirst.height)<2,width+'px layout leaves a visible timeline and aligns row geometry');
    const point={x:layout.list.x+layout.list.width/2,y:layout.leftFirst.y+60};await send('Input.dispatchMouseEvent',{type:'mouseWheel',...point,deltaY:420,deltaX:0});await pause(250);
    check(await evaluate("Math.abs(document.getElementById('gantt-table-rows').scrollTop-document.getElementById('gantt-timeline-col').scrollTop)<2&&document.getElementById('gantt-table-rows').scrollTop>0"),width+'px native list scrolling keeps the gantt rows synchronized');
    await send('Input.dispatchMouseEvent',{type:'mouseWheel',x:layout.timeline.x+layout.timeline.width/2,y:layout.timeline.y+100,deltaY:0,deltaX:10000});await pause(250);
    check(await evaluate("(()=>{const col=document.getElementById('gantt-timeline-col'),last=document.querySelector('#gantt-timeline-header .gantt-day-cell:last-child').getBoundingClientRect(),r=col.getBoundingClientRect();return col.scrollLeft>0&&last.right<=r.right+2&&last.left>=r.left})()"),width+'px horizontal scrolling reaches the final date with the header visible');
    let image=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(out,mode+'-'+width+'-end.png'),Buffer.from(image.data,'base64'));await evaluate("document.getElementById('gantt-table-rows').scrollTop=0;document.getElementById('gantt-timeline-col').scrollTop=0;window.scrollProjectTimelineToday(false)");await pause();image=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(out,mode+'-'+width+'.png'),Buffer.from(image.data,'base64'));
  }
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:false});await evaluate("window.setProjectWorkspaceView('list');document.getElementById('gantt-table-rows').scrollTop=0");await pause();
  check(await evaluate("(()=>{const e=document.getElementById('gantt-table-col'),r=e.getBoundingClientRect(),b=[...document.querySelectorAll('.gantt-project-row button')].filter(e=>e.getClientRects().length);return r.left>=0&&r.right<=innerWidth&&e.scrollWidth<=e.clientWidth&&b.every(e=>e.getBoundingClientRect().height===40&&e.getBoundingClientRect().width===40)})()"),'390px project list uses spaced 40px icon actions without horizontal clipping');
  check(await evaluate(`(() => {
    const row=document.querySelector('.gantt-project-row');
    const longTitle=document.querySelector('.gantt-project-row[data-project-id=projects-adjustment] .project-row-title strong');
    const titleStyle=getComputedStyle(longTitle);
    return row.getBoundingClientRect().height<176&&row.scrollHeight<=row.clientHeight+1
      &&longTitle.title==='长项目名称'.repeat(10)&&longTitle.title===longTitle.textContent
      &&titleStyle.webkitLineClamp==='2'&&longTitle.getBoundingClientRect().height<=2*parseFloat(titleStyle.lineHeight)+1;
  })()`),'390px project list uses less height and retains the full text of a long title');
  let image=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(out,mode+'-390-list.png'),Buffer.from(image.data,'base64'));await click('.project-mobile-views [data-project-view=timeline]');
  check(await evaluate("document.getElementById('gantt-table-col').getBoundingClientRect().width===0&&document.getElementById('gantt-timeline-col').getBoundingClientRect().width>300&&document.querySelector('.project-timeline-name').getBoundingClientRect().width===112"),'mobile timeline switch exposes the full viewport with sticky project labels');
  image=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(out,mode+'-390-timeline.png'),Buffer.from(image.data,'base64'));await send('Emulation.clearDeviceMetricsOverride');
  await evaluate("window.openProjectTimelinePeriod('projects-exec',window.domainDate(),window.domainDate())");check(await evaluate("document.getElementById('domain-day-records').textContent.includes('实际提交')&&document.getElementById('domain-day-records').textContent.includes('记录了亲自尝试')"),'timeline cells lead to real period records with separate planned and actual dates');await evaluate("window.closeGrowthDialog('domain-day-records')");
  const styles=await evaluate("(()=>{const read=e=>{const s=getComputedStyle(e);return {background:s.backgroundImage,border:s.borderTopColor,radius:s.borderRadius,shadow:s.boxShadow,height:e.getBoundingClientRect().height};};return [...document.querySelectorAll('.gantt-project-row[data-project-id=projects-exec] .project-row-action')].map(e=>({label:e.textContent,...read(e)}));})()");
  check(styles.length===5&&styles.every(s=>s.background===styles[0].background&&s.border===styles[0].border&&s.radius===styles[0].radius&&s.shadow===styles[0].shadow&&s.height===34),'compact pause and end icons share the same paper material and size as edit and mindmap');fs.writeFileSync(path.join(out,mode+'-layout.json'),JSON.stringify({geometry,styles},null,2));
  await send('Emulation.setDeviceMetricsOverride',{width:320,height:720,deviceScaleFactor:1,mobile:false});await evaluate("window.setProjectWorkspaceView('list');document.getElementById('gantt-table-rows').scrollTop=0");await pause();
  check(await evaluate(`[...document.querySelectorAll('.gantt-project-row')].every(row=>[...row.querySelectorAll('button')].every(b=>{const a=b.getBoundingClientRect(),r=row.getBoundingClientRect();return a.left>=r.left&&a.right<=r.right+1&&a.bottom<=r.bottom+1}))`),'320px list keeps all lifecycle icons inside their own rows');
  await evaluate(`window.growthData().interfaceMode='simple';window.installChildExperience();window.renderGanttChart()`);await pause();
  check(await evaluate(`[...document.querySelectorAll('.project-row-actions')].every(a=>a.children.length===2&&[...a.children].every(b=>b.querySelector('svg')&&b.getBoundingClientRect().width===40&&b.getBoundingClientRect().height===40))`),'simple mode also keeps its open-plan and more-actions buttons compact');
  await click(action('exec','openChildProjectActions'));check(await evaluate(`document.querySelector('#child-project-actions .project-action-label').getBoundingClientRect().width>1&&document.getElementById('child-project-actions').textContent.includes('暂停')`),'more-actions dialog retains readable names next to its icons');await evaluate(`window.closeGrowthDialog('child-project-actions');window.growthData().interfaceMode='full';window.installChildExperience();window.renderGanttChart()`);await send('Emulation.clearDeviceMetricsOverride');
  await evaluate("window.setGrowthProjectStatus('projects-exec','paused')");
  if(!designMode){check(await evaluate(`(async()=>{await window.__projectStorage.syncRuntimeToVault();const original=window.__projectFiles.has(${JSON.stringify(facts.media)});await window.__projectStorage.dispose();window.__projectDispose();document.querySelector('.youth-island-plugin-root').innerHTML=Harness.ISLAND_UI_HTML;window.__projectDispose=Harness.bootPrototypeRuntime();window.__projectStorage=new Harness.VaultStorageAdapter(window.__projectApp,()=>window.__projectSettings);await window.__projectStorage.hydrateRuntimeFromVault();window.restoreBusinessViews();window.enterSecondaryWorkspace('study','gantt');return original&&document.querySelector('.gantt-project-row[data-project-id=projects-exec]').dataset.projectState==='paused'&&!document.querySelector('.gantt-project-row[data-project-id=projects-other]')&&window.getDomainState().records.some(r=>r.id===${JSON.stringify(facts.record)});})()`),'a full Vault restart retains module isolation, pause status, records and original attachment');}
  else{await evaluate('window.notifyIslandStateChanged();new Promise(r=>setTimeout(r,600))');await send('Page.reload');let ready=false;for(let i=0;i<80;i++){await pause();try{if(await evaluate('window.__YOUTH_ISLAND_DESIGN_READY__===true')){ready=true;break;}}catch{}}await evaluate("window.enterSecondaryWorkspace('study','gantt')");check(ready&&await evaluate(`document.querySelector('.gantt-project-row[data-project-id=projects-exec]').dataset.projectState==='paused'&&!document.querySelector('.gantt-project-row[data-project-id=projects-other]')&&window.getDomainState().records.some(r=>r.id===${JSON.stringify(facts.record)})`),'an IndexedDB reload preserves module isolation, paused exploration and historical records');}
  check(await evaluate(`(() => {
    const state=window.getDomainState(), today=window.domainDate(), shift=days=>window.domainShift(today,days);
    const project={id:'project-reschedule-test',title:'循环改期验证',pavilion:'study',startDate:shift(-2),endDate:shift(4),completedDays:[]};
    const node=window.domainNode({id:'project-reschedule-node',nodeType:'habit',frequency:'daily',plannedDate:shift(-2),endDate:shift(4),checklistItems:['记录行动'],evidenceType:'none'},project);
    state.projects.push(project);
    state.nodesByProject[project.id]=[node];
    window.PROJECT_CANVAS_STORE[project.id]={nodes:[node],edges:[]};
    window.enterTertiaryWorkspace(project.id);
    const record=window.triggerGlobalCheckinClosedLoop({taskInstanceId:node.id+'@'+today,checklistResults:{[node.cardPayload.checklist[0].id]:true}});
    const input=document.querySelector('#project-reschedule-node [data-node-field=plannedDate]');
    input.value=shift(1);
    input.dispatchEvent(new Event('change',{bubbles:true}));
    const moved=window.getDomainNode(node.id), summary=window.computeProjectProgressAndStatus(project);
    const preserved=record?.validated&&moved.plannedDate===shift(1)&&moved.scheduleVersions.length===2&&summary.completedInstances===1&&summary.key==='exec';
    const restored=window.handleTertiaryUndo()&&window.computeProjectProgressAndStatus(project).completedInstances===1
      &&window.handleTertiaryRedo()&&window.computeProjectProgressAndStatus(project).completedInstances===1;
    window.enterSecondaryWorkspace('study','gantt');
    return preserved&&restored&&document.querySelector('.gantt-project-row[data-project-id=project-reschedule-test]').dataset.projectState==='exec';
  })()`),'normal date edits and undo/redo retain accepted check-ins and the project state');
  check(await evaluate(`(() => {
    const state=window.getDomainState(), today=window.domainDate();
    const project={id:'project-retest-test',title:'同一目标复评验证',pavilion:'study',startDate:today,endDate:today,completedDays:[]};
    const goal=window.domainNode({id:'project-retest-goal',nodeType:'goal',metrics:[{id:'retest-score',name:'正确率',targetValue:'≥80%'}]},project);
    const evaluations=['initial','retry'].map(id=>window.domainNode({id:'project-retest-'+id,nodeType:'evaluate',evidenceType:'none',cardPayload:{targetGoalId:goal.id,inheritGoalMetrics:true}},project));
    const nodes=[goal,...evaluations];
    state.projects.push(project);state.nodesByProject[project.id]=nodes;
    window.PROJECT_CANVAS_STORE[project.id]={nodes,edges:[]};
    const submit=(node,value)=>window.triggerGlobalCheckinClosedLoop({taskInstanceId:node.id+'@'+today,metricValues:{'retest-score':value}});
    const first=submit(evaluations[0],'70%');
    const second=submit(evaluations[1],'90%');
    const row=document.querySelector('.gantt-project-row[data-project-id=project-retest-test]');
    return first?.outcome==='unmet'&&second?.outcome==='passed'&&row?.dataset.projectState==='done'&&row.textContent.includes('验收 100%')&&row.textContent.includes('1 项已由复评替代')
      &&row.querySelector('.project-row-dates small').getBoundingClientRect().bottom<row.getBoundingClientRect().bottom
      &&state.records.find(record=>record.id===first.id).outcome==='unmet';
  })()`),'successful reassessment updates the visible project without rewriting the old result');
  check(await evaluate(`(async()=>{
    const state=window.getDomainState(), date=window.domainDate(), project=state.projects.find(item=>item.id==='project-retest-test');
    const media=Array.from({length:12},(_,i)=>({id:'report-media-'+i,path:'test/attachment-'+i,name:'物证-'+i+'.jpg',type:'image',mime:'image/jpeg'}));
    const reflection='这一段需要完整发送。'.repeat(60)+'心得末尾';
    const records=Array.from({length:24},(_,i)=>({id:'report-record-'+i,nodeId:'report-node-'+i,projectId:project.id,pavilionId:'study',date,validated:true,title:'报告条目-'+i+'-结束',media:i===0?media:[],reflection:i===0?reflection:'',
      sourceSnapshot:{nodeType:'custom',cardPayload:{checklist:[{id:'check',title:'按顺序检查'}],customFieldsSchema:[{key:'seconds',label:'实测秒数'}]}},
      checklistResults:{check:false},customFieldValues:{seconds:0},improvementList:i===0?[{actionItem:'复盘后重新排练'}]:[]}));
    state.records.push(...records,{...records[0],id:'report-private',projectId:'other-project',title:'其他项目私有记录'});
    const bounty={id:'summary-bounty-test',title:'核验完整汇总',linkedProjectId:project.id,pavilionId:'study',status:'accepted',createdDate:date,endDate:date,evidence:[media[0]]};
    state.bounties.push(bounty);
    window.BOUNTY_STATE=bounty;
    const payloads=[];
    window.__islandMailRelay={getConfig:()=>({configured:true,childEmail:'child@example.test',parentEmail:'parent@example.test'}),send:async data=>{payloads.push(data);return {ok:true,remoteMessageId:'<mock-'+payloads.length+'@example.test>'};}};
    window.__readIslandAttachment=async()=>Uint8Array.of(1,2,3);
    const expected=text=>records.every(record=>text.includes(record.title))&&text.includes('心得末尾')&&text.includes('按顺序检查：未完成')&&text.includes('实测秒数：0')
      &&text.includes('复盘后重新排练')&&text.includes('目标达成情况')&&!text.includes('其他项目私有记录');
    if(!window.openBountySubmissionMail())return false;
    const preview=document.getElementById('family-mail-body').value;
    const mail=await window.submitComposeFamilyMail();
    const sent=payloads[0];
    const complete=expected(preview)&&expected(sent?.text||'')&&sent.attachments.length===12
      &&sent.attachments.every(item=>item.contentBase64==='AQID')&&mail.sourceRefs.length===26&&mail.status==='sent';
    window.openProjectCompletionMail(project.id);
    const archive=expected(document.getElementById('family-mail-body').value)&&document.querySelectorAll('#family-mail-draft-media .mail-attachment-pill').length===12;
    window.closeGrowthDialog('family-mail-compose');
    const selected=window.buildHistoryMailDraft(records.slice(0,2).map(record=>({kind:'record',id:record.id,date,title:record.title,data:record,body:record.reflection})));
    const history=selected.body.includes('心得末尾')&&selected.media.length===12;
    window.__readIslandAttachment=async()=>{throw Error('missing');};
    window.openProjectCompletionMail(project.id);
    const failed=await window.submitComposeFamilyMail();
    const noPartial=failed.status==='failed'&&payloads.length===1&&failed.errorMessage.includes('物证-0.jpg');
    window.__readIslandAttachment=async()=>Uint8Array.of(1,2,3);
    window.editQueuedFamilyMail(failed.id);
    const retried=await window.submitComposeFamilyMail();
    const recovery=retried.id===failed.id&&retried.status==='sent'&&expected(payloads[1]?.text||'')&&payloads[1]?.attachments.length===12;
    delete window.__islandMailRelay;
    window.closeGrowthDialog('family-mailbox-dialog');
    return complete&&archive&&history&&noPartial&&recovery;
  })()`),'parent email previews and submits all 26 linked records with original evidence and can retry one failed draft');
  return {suite:'projects',checks,screenshot:true};
}
