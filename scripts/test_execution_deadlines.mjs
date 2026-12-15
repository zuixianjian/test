export default async function({evaluate,send,designMode}){
  const checks=[],check=(ok,label)=>{if(!ok)throw Error(label);checks.push(label);};
  if(!designMode)await evaluate(`(async()=>{
    const root=document.querySelector('.youth-island-plugin-root');root.innerHTML=Harness.ISLAND_UI_HTML;root.style.width='100vw';root.style.height='100vh';document.body.classList.add('youth-island-tablet-fullscreen');
    const files=new Map(),adapter={exists:async p=>files.has(p),read:async p=>files.get(p),write:async(p,t)=>files.set(p,t),writeBinary:async(p,b)=>files.set(p,b),remove:async p=>files.delete(p),getResourcePath:p=>p};
    window.__deadlineStorage=new Harness.VaultStorageAdapter({vault:{adapter,createFolder:async p=>files.set(p,'folder')}},()=>({vaultRootFolder:'deadline',autoSyncVaultMarkdown:true}));Harness.bootPrototypeRuntime();await window.__deadlineStorage.hydrateRuntimeFromVault();window.restoreBusinessViews();
  })()`);
  const fixture=await evaluate(`(()=>{
    const s=window.getDomainState(),today=window.domainDate(),past=window.domainShift(today,-1),future=window.domainShift(today,1),p={id:'deadline-project',pavilion:'study',title:'过期不可补卡',startDate:past,endDate:future,completedDays:[]};s.projects.push(p);
    const configs=['drill','habit','review','custom','evaluate','goal'].map(type=>({id:'expired-'+type,nodeType:type,title:'昨日'+type,plannedDate:past,isCheckinNode:true}));
    configs.push({id:'expired-goal-direct',nodeType:'goal',title:'昨日独立目标验收',plannedDate:past,isCheckinNode:false},{id:'expired-blocked',nodeType:'habit',title:'昨日未解锁',plannedDate:past,dependencies:['expired-habit']},
      {id:'deadline-daily',nodeType:'habit',title:'每日计划',plannedDate:past,endDate:future,frequency:'daily'},{id:'deadline-weekly',nodeType:'habit',title:'每周计划',plannedDate:past,endDate:window.domainShift(today,8),frequency:'weekly'},
      {id:'deadline-today',nodeType:'habit',title:'当天仍可打卡',plannedDate:today},{id:'deadline-midnight',nodeType:'habit',title:'跨日未提交',plannedDate:today},{id:'deadline-future',nodeType:'habit',title:'尚未开始',plannedDate:future},
      {id:'deadline-history',nodeType:'habit',title:'保留历史原件',plannedDate:past});
    const nodes=configs.map(c=>window.domainNode({...c,evidenceType:'none',duration:0,checklistItems:['完成真实行动'],metrics:[{name:'实测数',targetValue:'>=1'}],fields:[{key:'result',label:'结果',type:'text'}],improvements:['下一步行动'],canvasPosition:{x:80,y:80}},p));s.nodesByProject[p.id]=nodes;window.PROJECT_CANVAS_STORE[p.id]={nodes,edges:[]};
    s.records.push({id:'deadline-legacy-record',taskInstanceId:'deadline-history@'+past,nodeId:'deadline-history',projectId:p.id,pavilionId:p.pavilion,title:'保留历史原件',date:past,scheduledDate:past,validated:true,reflection:'以前已经保存的真实内容',focusSeconds:60,media:[],sourceSnapshot:JSON.parse(JSON.stringify(nodes.find(n=>n.id==='deadline-history')))});
    window.__deadlineInput=(id,date)=>{const n=window.getDomainNode(id);return {taskInstanceId:id+'@'+date,reflection:'这是本次真实执行留下的具体说明和发现。',focusSeconds:60,media:[],checklistResults:Object.fromEntries(n.cardPayload.checklist.map(c=>[c.id,true])),metricValues:Object.fromEntries(n.cardPayload.metrics.map(m=>[m.id,'100'])),customFieldValues:{result:'实际观察'},improvementList:[{actionItem:'落实下一步行动'}]};};
    window.__deadlineFacts=()=>JSON.stringify({records:s.records,events:s.events,nodes:nodes.map(n=>({id:n.id,status:n.status,records:n.executionRecords})),awards:window.ACHIEVEMENT_STATE});
    window.__deadlineOriginal=window.__deadlineFacts();window.__deadlineToday=today;return {today,past,future};
  })()`);
  const {today,past,future}=fixture;
  for(const type of ['drill','habit','review','custom','evaluate','goal']){
    check(await evaluate(`!window.openDomainTask('expired-${type}@${past}')`),type+' expired entry cannot open an editable execution');
    check(await evaluate(`window.triggerGlobalCheckinClosedLoop({...window.__deadlineInput('expired-${type}','${past}'),acceptance:true})===false`),type+' direct transaction rejects late completion even with an acceptance flag');
  }
  check(await evaluate(`!window.openGoalAcceptance('expired-goal-direct')&&!window.openGoalAcceptance('expired-evaluate')&&!window.openGoalAcceptance('expired-goal')`),'goal acceptance and evaluation shortcuts also enforce the plan date');
  check(await evaluate(`window.triggerGlobalCheckinClosedLoop({...window.__deadlineInput('expired-goal-direct','${past}'),acceptance:true})===false`),'unscheduled direct goal acceptance cannot manufacture an expired record');
  check(await evaluate(`window.domainTasks().find(t=>t.nodeId==='expired-blocked').status==='overdue'&&!window.openDomainTask('expired-blocked@${past}')`),'past blocked tasks are expired even before their prerequisites are released');
  check(await evaluate(`!window.openDomainTask('deadline-daily@${past}')&&!window.openDomainTask('deadline-weekly@${past}')`),'daily and weekly plans expire each original occurrence separately');
  check(await evaluate(`window.resolveDomainTask('deadline-daily').date==='${today}'&&window.openDomainTask('deadline-daily')`),'a legacy node-ID shortcut chooses today without reopening the missed recurring occurrence');await evaluate(`window.closeExecCardPopupView()`);
  check(await evaluate(`window.__deadlineFacts()===window.__deadlineOriginal`),'rejected entries and writes leave records, progress sources, events and awards unchanged');
  await evaluate(`window.showWeekTaskDetail({dataset:{taskInstanceId:'expired-habit@${past}'}})`);
  check(await evaluate(`document.querySelector('#td-modal-actions-right button').disabled&&document.getElementById('td-modal-actions-right').textContent.includes('不可补卡')&&document.getElementById('td-modal-status-pill').textContent.includes('已过期')`),'week and month shared detail shows the real expired badge and disabled expiry action');
  await evaluate(`window.closeTaskDetailModal();window.inspectMonthDate(${Number(past.slice(0,4))},${Number(past.slice(5,7))},${Number(past.slice(8,10))})`);
  check(await evaluate(`window.getRecordsForDate('${past}').some(t=>t.sourceNodeId==='expired-habit'&&t.domainStatus==='overdue')`),'expired occurrences remain visible on their original calendar date');await evaluate(`window.closeDayInspector()`);
  await evaluate(`window.inspectMonthDate(${Number(past.slice(0,4))},${Number(past.slice(5,7))},${Number(past.slice(8,10))})`);check(await evaluate(`document.querySelector('#inspector-list-overdue [data-task-instance-id="expired-habit@${past}"]').disabled`),'month inspector also disables the original expired occurrence');await evaluate(`window.closeDayInspector()`);
  check(await evaluate(`window.openDomainRecord('deadline-legacy-record')&&document.getElementById('growth-record-dialog').textContent.includes('以前已经保存')`),'existing historical records stay readable');await evaluate(`window.closeGrowthDialog('growth-record-dialog')`);
  check(await evaluate(`!window.openDomainTask('deadline-future@${future}')`),'ordinary future tasks remain unavailable');
  const todayRecord=await evaluate(`window.triggerGlobalCheckinClosedLoop(window.__deadlineInput('deadline-today','${today}'))?.id`);
  check(!!todayRecord,'today check-in still saves through the canonical transaction');
  check(await evaluate(`!!window.triggerGlobalCheckinClosedLoop(window.__deadlineInput('deadline-daily','${today}'))&&window.projectProgress(window.getDomainState().projects.find(p=>p.id==='deadline-project'),[window.getDomainNode('deadline-daily')],window.getDomainState().records).completedInstances===1`),'today recurring completion does not fill the missed prior day');
  await evaluate(`window.openDomainTask('deadline-midnight@${today}');document.querySelector('.domain-check-result').checked=true;document.getElementById('island-real-reflection').value='跨日前输入的内容必须作为原草稿保留。';window.saveExecutionDraft();
    window.__deadlineDate=window.Date;const epoch=new window.__deadlineDate('${future}T00:00:01').getTime();window.Date=class extends window.__deadlineDate{constructor(...args){if(args.length)super(...args);else super(epoch);}static now(){return epoch;}};
  `);
  check(await evaluate(`!window.submitRealExecution()&&!window.saveExecutionAttempt()`),'an editor left open through midnight rejects both completion and attempted submission');
  const lock=await evaluate(`(()=>{const submit=document.getElementById('island-real-submit'),attempt=document.querySelector('button[onclick="saveExecutionAttempt()"]');return {submit:submit.disabled,attempt:attempt?.disabled,error:document.getElementById('domain-exec-errors').textContent,attemptParent:attempt?.parentElement.outerHTML.slice(0,900)};})()`);
  check(lock.submit&&lock.attempt&&lock.error.includes('过期'),'expired open editor locks submit and attempt controls with an explanation'+(lock.submit&&lock.attempt&&lock.error.includes('过期')?'':JSON.stringify(lock)));
  await evaluate(`window.refreshMediaBusy('execution','deadline-midnight@${today}')`);check(await evaluate(`document.getElementById('island-real-submit').disabled&&[...document.querySelectorAll('#exec-popup-task-view .island-native-media-input')].every(input=>input.disabled)`),'finishing an asynchronous media job cannot re-enable an expired submit or picker');
  check(await evaluate(`!window.triggerGlobalCheckinClosedLoop(window.__deadlineInput('deadline-midnight','${today}'))&&!window.getDomainState().records.some(r=>r.nodeId==='deadline-midnight')`),'direct stale transactions cannot bypass midnight expiry');
  check(await evaluate(`window.getDomainState().drafts['deadline-midnight@${today}'].reflection.includes('跨日前输入')`),'expiry preserves the original draft without inventing a completed fact');
  await evaluate(`window.dispatchEvent(new Event('focus'));window.closeExecCardPopupView()`);
  check(await evaluate(`window.domainTasks().find(t=>t.nodeId==='deadline-midnight').status==='overdue'&&window.domainTasks().find(t=>t.id==='deadline-daily@${future}').status==='ready'`),'foreground refresh expires yesterday while retaining the next daily occurrence');
  check(await evaluate(`window.openDomainTask('deadline-today@${today}')&&document.getElementById('island-real-submit').disabled`),'a previously completed occurrence remains viewable read-only after midnight');await evaluate(`window.closeExecCardPopupView()`);
  check(await evaluate(`(()=>{const before=window.getDomainState().records.length,r=window.triggerGlobalCheckinClosedLoop(window.__deadlineInput('deadline-today','${today}'));return r?.id===${JSON.stringify(todayRecord)}&&window.getDomainState().records.length===before;})()`),'replaying an existing completion is idempotent and creates no late record');
  check(await evaluate(`window.triggerGlobalCheckinClosedLoop({...window.__deadlineInput('expired-goal-direct','${future}'),acceptance:true})===false`),'forged acceptance IDs cannot change the canonical planned date');
  await evaluate(`window.Date=window.__deadlineDate;window.refreshDomainProjections()`);
  if(!designMode){await evaluate(`window.__deadlineStorage.syncRuntimeToVault()`);await evaluate(`window.__deadlineStorage.hydrateRuntimeFromVault().then(()=>window.restoreBusinessViews())`);check(await evaluate(`!window.openDomainTask('expired-habit@${past}')&&window.getDomainState().records.some(r=>r.id==='deadline-legacy-record')&&!window.getDomainState().records.some(r=>r.nodeId==='deadline-midnight')`),'Vault hydration preserves expiry, the old record and absence of a fabricated late completion');}
  return {suite:'deadlines',checks,screenshot:true,capturePages:[{name:designMode?'expired-detail-design':'expired-detail-plugin',code:`window.showWeekTaskDetail({dataset:{taskInstanceId:'expired-habit@${past}'}})`}]};
}
