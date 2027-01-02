export default async function ({evaluate, send, designMode}) {
  const checks = [];
  async function check(expression, label) {
    if (!await evaluate(expression)) throw Error(label);
    checks.push(label);
  }
  if (!designMode) await evaluate(`(async()=>{
    const root=document.querySelector('.youth-island-plugin-root');root.innerHTML=Harness.ISLAND_UI_HTML;
    root.style.width='100vw';root.style.height='100vh';document.body.classList.add('youth-island-tablet-fullscreen');
    const files=new Map(),adapter={exists:async p=>files.has(p),read:async p=>files.get(p),write:async(p,t)=>files.set(p,t),writeBinary:async(p,b)=>files.set(p,b),remove:async p=>files.delete(p),getResourcePath:p=>p};
    window.__indicatorStorage=new Harness.VaultStorageAdapter({vault:{adapter,createFolder:async p=>files.set(p,'folder')}},()=>({vaultRootFolder:'indicator-test',autoSyncVaultMarkdown:true}));
    Harness.bootPrototypeRuntime();await window.__indicatorStorage.hydrateRuntimeFromVault();window.restoreBusinessViews();
  })()`);
  await evaluate(`(()=>{
    const state=window.getDomainState(),today=window.domainDate(),past=window.domainShift(today,-1),future=window.domainShift(today,3);
    window.__indicatorDates={today,past,future};
    const project={id:'indicator-a',title:'数学阶段一',pavilion:'study',startDate:past,endDate:future,completedDays:[]};
    const other={...project,id:'indicator-b',title:'数学阶段二'};
    state.projects.push(project,other);
    const seed=[{id:'indicator-practice',nodeType:'drill',title:'每日练习',plannedDate:today,duration:0,groupId:'indicator-group'},
      {id:'indicator-unused',nodeType:'text',title:'练习资料',plannedDate:future,groupId:'indicator-group'},
      {id:'indicator-late',nodeType:'evaluate',title:'已过期评估',plannedDate:past,dependencies:['indicator-practice']},
      {id:'indicator-unrelated',nodeType:'drill',title:'另一项练习',plannedDate:today,duration:0}];
    window.__indicatorSeed=(config,p=project)=>{const node=window.domainNode({evidenceType:'none',...config},p);state.nodesByProject[p.id].push(node);return node;};
    for(const p of [project,other]){const nodes=state.nodesByProject[p.id]=[];window.PROJECT_CANVAS_STORE[p.id]={nodes,edges:[]};}
    seed.forEach(config=>window.__indicatorSeed(config));window.enterTertiaryWorkspace(project.id);
    window.openNodeCreator();window.selectNodeCreatorType('goal');window.addNodeCreatorRow();
    document.querySelector('[data-creator-field="title"]').value='第一阶段月考目标';
    document.querySelector('.indicator-metric-binding button').click();
    document.getElementById('indicator-name').value='月考得分率';
    document.getElementById('indicator-subject').value='数学';
    document.getElementById('indicator-context').value='校内月考';
  })()`);
  await check(`document.getElementById('indicator-definition').getBoundingClientRect().width>0&&window.saveIndicatorDefinition()?.name==='月考得分率'`, 'goal creator opens and saves an indicator with its comparison context');
  await check(`document.querySelector('[data-indicator-choice]').value===window.growthData().indicators[0].id`, 'new library definition is selected back in the original goal field');
  await check(`(()=>{document.querySelector('[data-row-field="targetValue"]').value='≥80%';return window.submitNodeCreator()})()`, 'goal form saves a reusable indicator with a stage-specific target');
  await evaluate(`(()=>{
    const state=window.getDomainState(),{today,past,future}=window.__indicatorDates;
    const project=state.projects.find(p=>p.id==='indicator-a'),other=state.projects.find(p=>p.id==='indicator-b');
    const goal=state.nodesByProject[project.id].find(n=>n.nodeType==='goal');
    const metric=goal.cardPayload.metrics[0],indicator=window.growthData().indicators[0];window.__indicatorId=indicator.id;window.__indicatorGoal=goal.id;
    window.__indicatorSeed({id:'indicator-early',title:'第一阶段月考评估',nodeType:'evaluate',plannedDate:future,dependencies:['indicator-practice'],cardPayload:{targetGoalId:goal.id,inheritGoalMetrics:true}});
    window.__indicatorSeed({id:'indicator-goal-b',title:'第二阶段月考目标',nodeType:'goal',plannedDate:today,metrics:[{...metric,id:'other-local-id',name:'七年级数学月考成绩',targetValue:'≥90%'}]},other);
    window.__indicatorSeed({id:'indicator-eval-b',title:'第二阶段月考评估',nodeType:'evaluate',plannedDate:today,cardPayload:{targetGoalId:'indicator-goal-b',inheritGoalMetrics:true}},other);
    window.__indicatorSeed({id:'indicator-plan-b',title:'下一阶段月考目标',nodeType:'goal',plannedDate:future,metrics:[{...metric,id:'next-local-id',targetValue:'≥95%'}]},other);
    window.__indicatorSeed({id:'indicator-legacy',title:'同名旧指标',nodeType:'goal',plannedDate:past,metrics:[{name:metric.name,targetValue:'≥70%'}]},other);
    window.enterTertiaryWorkspace(project.id);
  })()`);
  await check(`(()=>{const button=document.querySelector('#tertiary-unified-topbar [onclick="openIndicatorTrends()"]');button.click();return button.getBoundingClientRect().width>0&&!!document.getElementById('indicator-trends')})()`, 'mindmap toolbar has a visible working trend entry');
  await evaluate(`window.closeGrowthDialog('indicator-trends');window.openChildToday()`);
  await check(`(()=>{const button=document.querySelector('#growth-home-actions [onclick="openIndicatorTrends()"]');button.click();return button.getBoundingClientRect().width>0&&!!document.getElementById('indicator-trends')})()`, 'today toolbar opens the same library directly');
  await evaluate(`window.closeGrowthDialog('indicator-trends');window.enterTertiaryWorkspace('indicator-b')`);
  await check(`(()=>{document.querySelector('#indicator-legacy [onclick*="openNodeIndicatorTrends"]').click();const dialog=document.getElementById('indicator-card-choice');return dialog.textContent.includes('还没有关联')&&!!dialog.querySelector('[onclick*="editDomainList"]')})()`, 'an unbound card shows the trend control and provides a path to bind a real indicator');
  await evaluate(`window.closeGrowthDialog('indicator-card-choice');document.querySelector('#indicator-legacy .node-library-button').click()`);
  await check(`(()=>{const modal=document.getElementById('indicator-library');modal.querySelector('.growth-sheet-body button').click();document.querySelector('#indicator-name').value='课文朗读流畅度';document.querySelector('#indicator-kind').value='number';document.querySelector('#indicator-unit').value='分';const indicator=window.saveIndicatorDefinition();window.__newLibraryId=indicator.id;return !!document.getElementById('indicator-library')&&window.growthData().indicators.length===2})()`, 'goal card opens the library and can create a reusable definition');
  await check(`(()=>{const row=Array.from(document.querySelectorAll('#indicator-library .indicator-library-row')).find(el=>el.textContent.includes('课文朗读流畅度'));row.querySelector('[onclick*="openGoalIndicatorBinding"]').click();const binding=document.querySelector('#domain-list-editor [data-indicator-choice] option:checked[value="'+window.__newLibraryId+'"]')?.closest('select');
    const parent=binding?.closest('.domain-list-row');parent.querySelector('.domain-item-target').value='≥12';document.getElementById('domain-list-save').click();
    return window.getDomainNode('indicator-legacy').cardPayload.metrics.some(m=>m.indicatorId===window.__newLibraryId&&m.targetValue==='≥12')&&document.querySelector('#indicator-legacy .node-library-reference')?.textContent.includes('课文朗读流畅度')})()`, 'library selection opens the card-specific target editor and persists the selected library ID');
  await check(`(()=>{document.querySelector('#indicator-legacy .node-library-button').click();const row=Array.from(document.querySelectorAll('#indicator-library .indicator-library-row')).find(el=>el.textContent.includes('课文朗读流畅度'));row.querySelector('[onclick*="openIndicatorDefinition"]').click();
    const locked=document.querySelector('#indicator-kind').disabled&&document.querySelector('#indicator-unit').disabled;document.querySelector('#indicator-subject').value='语文';const saved=window.saveIndicatorDefinition();
    return locked&&saved.id===window.__newLibraryId&&document.querySelector('#indicator-legacy .node-library-reference').textContent.includes('语文')})()`, 'edit keeps the stable indicator ID and protects the measurement method and unit after binding');
  await check(`(()=>{window.closeGrowthDialog('indicator-library');window.editDomainList('indicator-legacy','metrics');const row=document.querySelector('#domain-list-editor .domain-list-row');row.querySelector('[onclick*="openIndicatorDefinition"]').click();return row.isConnected&&!!document.getElementById('indicator-definition')})()`, 'new indicator in the existing card editor opens its form without removing the metric row');
  await evaluate(`window.closeGrowthDialog('indicator-definition');document.getElementById('domain-list-editor').remove();window.enterTertiaryWorkspace('indicator-a')`);
  await check(`(()=>{document.querySelector('#indicator-early [onclick*="openNodeIndicatorTrends"]').click();return document.getElementById('indicator-trend-choice')?.value===window.__indicatorId})()`, 'evaluation trend entry opens the indicator inherited from its goal');
  await evaluate(`window.closeGrowthDialog('indicator-trends');window.openDomainTask('indicator-practice@'+window.__indicatorDates.today)`);
  await check(`!!document.querySelector('.execution-card-shortcuts .early-evaluation-launcher')`, 'early evaluation is visible before submitting the practice form');
  await evaluate(`window.closeExecCardPopupView();window.enterTertiaryWorkspace('indicator-a')`);
  await check(`(()=>{const s=window.getDomainState(),p=s.projects.find(p=>p.id==='indicator-a'),d=window.__indicatorDates,from=window.__indicatorSeed({id:'indicator-graph-source',nodeType:'habit',title:'未来的前序练习',plannedDate:window.domainShift(d.today,1)},p),to=window.__indicatorSeed({id:'indicator-graph-eval',nodeType:'evaluate',title:'从包含关系识别的评估',plannedDate:d.future},p);
    const store=window.PROJECT_CANVAS_STORE[p.id];
    store.edges.push({id:'indicator-graph-route',type:'包含',sourceId:from.id,targetId:to.id});
    window.renderDomainCanvas(p.id);
    const button=document.querySelector('#indicator-graph-source .node-early-action button');
    const opens=button&&window.openEarlyEvaluation(from.id,to.id+'@'+d.future);
    const keepsSchedule=opens&&document.querySelector('#exec-popup-task-view').textContent.includes(d.future);
    window.closeExecCardPopupView();
    to.plannedDate=d.today;to.dependencies=['indicator-practice'];
    const sameDay=window.availableEarlyEvaluations('indicator-practice').some(item=>item.id===to.id+'@'+d.today);
    store.edges.splice(store.edges.findIndex(e=>e.id==='indicator-graph-route'),1);
    s.nodesByProject[p.id].splice(-2);window.enterTertiaryWorkspace(p.id);
    return keepsSchedule&&sameDay&&!s.records.some(record=>record.nodeId===from.id||record.nodeId===to.id);
  })()`, 'early evaluation covers future check-ins on a hierarchy and same-day evaluations blocked by prerequisites');
  await check(`(()=>{const button=document.querySelector('#indicator-unrelated .early-evaluation-launcher');button.click();return !!document.querySelector('#indicator-practice .early-evaluation-launcher')&&document.getElementById('early-evaluation-choice').textContent.includes('没有可提前提交')})()`, 'all check-in cards show early evaluation and an unrelated card explains why no target matches');
  await check(`(()=>{window.closeGrowthDialog('early-evaluation-choice');const button=document.querySelector('#tertiary-unified-topbar [onclick="showEarlyEvaluationChoices()"]');button.click();return document.getElementById('early-evaluation-choice')?.textContent.includes('第一阶段月考评估')})()`, 'project toolbar offers the eligible evaluation even without selecting a card');
  await evaluate(`window.closeGrowthDialog('early-evaluation-choice')`);
  await check(`!window.openDomainTask('indicator-early@'+window.__indicatorDates.future)&&!window.openEarlyEvaluation('indicator-unrelated')`, 'ordinary task opening and an unrelated node cannot bypass the schedule');
  await check(`(()=>{document.querySelector('#indicator-practice .early-evaluation-launcher').click();return !!document.querySelector('.domain-metric-maximum')&&document.getElementById('exec-popup-task-view').textContent.includes('提前评估')})()`, 'the card button opens the original evaluation with inherited score and maximum fields');
  for (const [width,height] of [[1024,600],[768,1024],[390,460]]) {
    await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
    await check(`(()=>{
      const scroll=document.querySelector('.early-evaluation-scroll'), header=scroll?.querySelector('.early-evaluation-header');
      const panel=document.getElementById('exec-task-workspace'), actions=document.querySelector('.compact-execution-actions');
      const hit=element=>{const r=element.getBoundingClientRect();return r.width>0&&r.height>=40&&element.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));};
      if(!scroll||!header||!hit(actions.querySelector('#island-real-submit'))||!hit(actions.querySelector('[onclick*="saveExecutionAttempt"]'))||!hit(header.querySelector('button')))return false;
      const panelBounds=panel.getBoundingClientRect();
      if(actions.getBoundingClientRect().bottom>panelBounds.bottom||scroll.getBoundingClientRect().bottom>actions.getBoundingClientRect().top||scroll.scrollWidth>scroll.clientWidth+1)return false;
      const details=scroll.querySelector('details.early-evaluation-standard');
      details.open=true;
      const readable=details.querySelector('#island-execution-standard').getBoundingClientRect().height>0;
      details.open=false;
      scroll.querySelectorAll('.child-input-details').forEach(el=>el.open=true);
      scroll.scrollTop=scroll.scrollHeight;
      const visible=Array.from(scroll.querySelectorAll('#island-real-reflection,.island-media-source'),e=>e.getBoundingClientRect()).every(r=>r.width>0&&r.left>=panelBounds.left&&r.right<=panelBounds.right&&r.bottom<=scroll.getBoundingClientRect().bottom+1);
      scroll.querySelectorAll('.child-input-details').forEach(el=>el.open=false);
      scroll.scrollTop=0;
      return readable&&visible;
    })()`,'early assessment layout stays usable at '+width+'×'+height);
  }
  await check(`(()=>{document.querySelector('.domain-metric-value').value=101;document.querySelector('.domain-metric-maximum').value=100;return !window.submitRealExecution()})()`, 'a score above the maximum is rejected in the real submission path');
  await check(`new Promise(resolve=>requestAnimationFrame(()=>{
    const alert=document.getElementById('domain-exec-errors'), scroll=document.querySelector('.early-evaluation-scroll');
    const bounds=alert.getBoundingClientRect(), viewport=scroll.getBoundingClientRect();
    resolve(alert.textContent.length>0&&bounds.top>=viewport.top&&bounds.bottom<=viewport.bottom+1);
  }))`, 'invalid results scroll the error into view at a short viewport');
  await check(`(()=>{document.querySelector('.domain-metric-value').value=78;document.getElementById('island-measurement-date').value=window.__indicatorDates.past;return window.submitRealExecution()})()`, 'early evaluation can formally submit a below-target measurement');
  await check(`(()=>{const actions=document.querySelector('.compact-execution-actions'),result=actions.querySelector('#island-real-submit'),r=result.getBoundingClientRect();return result.disabled&&result.textContent.includes('目标未达成')&&result.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})()`, 'the saved result remains visible in the footer at the short viewport');
  await send('Emulation.clearDeviceMetricsOverride');
  await check(`(()=>{const s=window.getDomainState(),r=s.records.find(r=>r.nodeId==='indicator-early'),d=window.__indicatorDates;return r?.date===d.today&&r.scheduledDate===d.future&&r.measurementDate===d.past&&r.earlySourceNodeId==='indicator-practice'&&r.outcome==='unmet'&&r.metrics[0].indicatorId===window.__indicatorId&&window.domainTasks().find(t=>t.nodeId==='indicator-early').status==='completed'&&!s.records.some(r=>r.nodeId==='indicator-practice')})()`, 'early result keeps measurement, submission and planned dates while leaving the prerequisite uncompleted');
  await evaluate(`window.closeExecCardPopupView();window.enterTertiaryWorkspace('indicator-a')`);
  await check(`(()=>{const state=window.getDomainState(),result=state.records.find(r=>r.nodeId==='indicator-early');return result.protectedPredecessorIds.includes('indicator-practice')&&result.protectedPredecessorIds.includes(window.__indicatorGoal)&&document.querySelector('#indicator-practice .planning-node-delete').disabled&&!window.deletePlanningNode('indicator-practice')})()`, 'early evaluation protects the unrecorded practice and its goal');
  await check(`!window.openEarlyEvaluation('indicator-practice')&&!window.openDomainTask('indicator-late@'+window.__indicatorDates.past)`, 'the completed early evaluation cannot repeat and expired evaluation stays blocked');
  await check(`(()=>{const d=window.__indicatorDates,r=window.triggerGlobalCheckinClosedLoop({taskInstanceId:'indicator-eval-b@'+d.today,metricValues:{'other-local-id':'135'},metricMaximums:{'other-local-id':'150'},measurementDate:d.today});return r?.goalAchieved===true&&r.metrics[0].measurement.value===90})()`, 'the same indicator in a second project normalizes 135 out of 150 to 90 percent');
  await check(`(()=>{const d=window.__indicatorDates,s=window.getDomainState(),p=s.projects.find(p=>p.id==='indicator-a');
    const evaluation=window.__indicatorSeed({id:'indicator-manual-eval',nodeType:'evaluate',title:'同日手动评估',plannedDate:d.today,isCheckinNode:false,metrics:[{id:'manual-score',name:'完成次数',targetValue:'≥1'}]},p);
    window.renderDomainCanvas(p.id);const key=evaluation.id+'@'+d.today;
    const hiddenFromQueue=!window.domainTasks().some(task=>task.id===key);
    const opens=window.openEarlyEvaluation('indicator-unrelated',key);
    if(!opens)return false;
    document.querySelector('.domain-metric-value').value='2';
    const submit=window.submitRealExecution(),r=s.records.find(record=>record.nodeId===evaluation.id);
    window.closeExecCardPopupView();window.enterTertiaryWorkspace(p.id);
    window.showEarlyEvaluationChoices('indicator-unrelated');
    const keepsButton=!!document.querySelector('#indicator-unrelated .early-evaluation-launcher');
    window.closeGrowthDialog('early-evaluation-choice');
    return hiddenFromQueue&&submit&&r?.validated&&r.scheduledDate===d.today&&r.earlySourceNodeId==='indicator-unrelated'&&!window.openEarlyEvaluation('indicator-unrelated',key)&&keepsButton;
  })()`, 'same-day manual evaluation can be opened and submitted once without adding it to the task queue');
  await evaluate(`window.getDomainNode('indicator-goal-b').cardPayload.metrics[0].targetValue='≥99%';window.openIndicatorTrends(window.__indicatorId)`);
  await check(`(()=>{const state=window.getDomainState(), series=window.collectIndicatorSeries(state,window.__indicatorId), d=window.__indicatorDates, first=series.points.find(p=>p.nodeId==='indicator-early'), second=series.points.find(p=>p.nodeId==='indicator-eval-b');
    return series.points.length===2&&first.value===78&&first.target===80&&first.date===d.today&&first.measurementDate===d.past&&first.time===Date.parse(state.records.find(r=>r.id===first.recordId).completedAt)&&second.target===90&&second.date===d.today&&series.plans.length===1&&series.plans[0].target===95&&!!document.querySelector('#indicator-trends canvas');
  })()`, 'trend uses submission time for historical target and result pairs across projects and keeps pending goals separate');
  await check(`(()=>{
    const fixture=window.getDomainState();
    const evaluation=fixture.records.find(record=>record.nodeId==='indicator-early');
    const goal={...evaluation,id:'direct-goal-result',nodeId:window.__indicatorGoal,sourceSnapshot:{nodeType:'goal'}};
    const paired=window.collectIndicatorSeries({...fixture,records:[goal,evaluation]},window.__indicatorId);
    return paired.points.length===1&&paired.points[0].recordId===evaluation.id;
  })()`, 'a submitted evaluation replaces the separate point for its linked goal on the same indicator');
  await check(`(()=>{
    const host=document.createElement('div');host.style.width='320px';document.body.append(host);
    const proto=CanvasRenderingContext2D.prototype;
    const originals={fillText:proto.fillText,arc:proto.arc};
    const ticks=[], xlabels=[], markers=[];
    proto.fillText=function(label,...args){(this.textAlign==='right'?ticks:xlabels).push(label);originals.fillText.call(this,label,...args);};
    proto.arc=function(x,y,...args){markers.push([x,y]);originals.arc.call(this,x,y,...args);};
    try {
      const points=[{date:'2026-05-01',time:Date.parse('2026-05-01T10:00:00'),target:2.6,value:2.4},{date:'2026-05-01',time:Date.parse('2026-05-01T12:00:00'),target:2.9,value:2.6}];
      const plans=[{date:'2026-05-09',target:23}];
      window.paintIndicatorChart(host,{points,plans},{kind:'number'});
      const aligned=markers.length===4&&markers[0][0]===markers[2][0]&&markers[1][0]===markers[3][0]&&markers[0][0]<markers[1][0]&&markers[0][1]!==markers[2][1];
      const integerTicks=ticks.join(',')==='2,3';
      const sameDay=xlabels.some(label=>label.includes('10:00'))&&xlabels.some(label=>label.includes('12:00'));
      host.replaceChildren();
      window.paintIndicatorChart(host,{points:[],plans},{kind:'number'});
      return aligned&&integerTicks&&sameDay&&!host.querySelector('canvas');
    }finally{Object.assign(proto,originals);host.remove();}
  })()`, 'both lines share each submission coordinate and integer axes preserve fractional point positions');
  await send('Emulation.setDeviceMetricsOverride', {width: 390, height: 844, deviceScaleFactor: 1, mobile: false});
  await evaluate(`window.openIndicatorTrends(window.__indicatorId)`);
  await check(`(()=>{const sheet=document.querySelector('#indicator-trends .growth-sheet'),chart=sheet.querySelector('canvas');return chart.width>0&&chart.getBoundingClientRect().right<=sheet.getBoundingClientRect().right+1})()`, 'chart remains inside the narrow trend dialog');
  await send('Emulation.clearDeviceMetricsOverride');
  await check(`(()=>{document.querySelectorAll('[data-indicator-record]').forEach(c=>c.checked=true);return window.openIndicatorReview(window.__indicatorId)})()`, 'two selected chart points open a contextual review');
  await check(`(()=>{
    const notice=document.getElementById('indicator-review-noticed'),action=document.getElementById('indicator-review-action');
    const projectCount=window.getDomainState().projects.length,taskCount=window.domainTasks().length;
    if(action.closest('details').open)return false;
    notice.value='得分提高了';
    if(!window.saveIndicatorReview())return false;
    const review=window.growthData().indicatorReviews[0];
    return review?.noticed===notice.value&&!review.actionNodeId&&!review.projectId&&review.points.length===2&&
      window.getDomainState().projects.length===projectCount&&window.domainTasks().length===taskCount&&
      document.getElementById('indicator-past-reviews').textContent.includes('安排下一步');
  })()`, 'a one-line review saves both selected points without requiring a next step or modifying the plan');
  await check(`(()=>{
    const first=window.growthData().indicatorReviews[0];
    if(!window.openIndicatorReview(first.indicatorId,'',first.id))return false;
    const action=document.getElementById('indicator-review-action');
    if(!action.closest('details').open||document.getElementById('indicator-review-project').value!==first.points.at(-1).projectId)return false;
    action.value='每道应用题先圈条件';
    return window.saveIndicatorReview()&&window.growthData().indicatorReviews.length===1&&first.actionNodeId&&first.noticed==='得分提高了';
  })()`, 'adding a next step later reuses the same review and defaults to its source project');
  await check(`(()=>{const r=window.growthData().indicatorReviews[0],node=window.getDomainNode(r.actionNodeId);return r.points.length===2&&node.cardPayload.indicatorReviewId===r.id&&window.domainTasks().some(t=>t.nodeId===node.id&&t.status==='ready')})()`, 'review and planned check-in retain both directions of the source connection');
  await check(`(()=>{const r=window.growthData().indicatorReviews[0],n=window.getDomainNode(r.actionNodeId),d=window.__indicatorDates;return window.triggerGlobalCheckinClosedLoop({taskInstanceId:n.id+'@'+d.today,checklistResults:{[n.cardPayload.checklist[0].id]:true}})?.validated===true&&!window.handleTertiaryUndo()&&!!window.getDomainNode(n.id)})()`, 'a completed generated action is protected from undo removing it');
  await check(`(()=>{window.openIndicatorTrends(window.__indicatorId);return document.getElementById('indicator-past-reviews').textContent.includes('已打卡 1 次')})()`, 'trend review history shows real follow-up check-in results');
  await check(`(()=>{
    const point=window.collectIndicatorSeries(window.getDomainState(),window.__indicatorId).points[1];
    if(!window.openIndicatorReview(window.__indicatorId,point.recordId))return false;
    document.getElementById('indicator-review-noticed').value='这一次达成了目标';
    document.getElementById('indicator-review-reason').value='可能是做完后检查了结果';
    document.getElementById('indicator-review-action').value='练习完成后检查答案';
    const select=document.getElementById('indicator-review-project');select.value='new';select.dispatchEvent(new Event('change',{bubbles:true}));
    document.getElementById('indicator-review-project-title').value='数学下一阶段';
    if(!window.saveIndicatorReview())return false;
    const review=window.growthData().indicatorReviews.at(-1),project=window.getDomainState().projects.find(p=>p.id===review.projectId);
    return project?.title==='数学下一阶段'&&window.getDomainNode(review.actionNodeId)?.projectId===project.id;
  })()`, 'one evaluation can start a new learning project with its first planned action');
  await evaluate(`window.closeGrowthDialog('indicator-trends');window.enterTertiaryWorkspace('indicator-a');const d=window.__indicatorDates;window.triggerGlobalCheckinClosedLoop({taskInstanceId:'indicator-practice@'+d.today,reflection:'我完成了今天的练习'});window.renderDomainCanvas('indicator-a')`);
  await check(`document.querySelector('#indicator-practice .planning-node-delete').disabled&&!window.deletePlanningNode('indicator-practice')&&!window.openPlanningNodeDeletion('indicator-practice')`, 'recorded nodes are protected at the card, preview and deletion transaction');
  await check(`window.openPlanningNodeDeletion('indicator-unused')&&!window.setPlanningNodeDeleteScope('group')&&document.querySelector('#planning-node-delete-dialog .module-delete-actions button:last-child').disabled&&!window.confirmPlanningNodeDeletion()`, 'group deletion cannot remove a recorded sibling');
  await check(`window.setPlanningNodeDeleteScope('node')&&window.confirmPlanningNodeDeletion()&&!window.getDomainNode('indicator-unused')&&!!window.getDomainNode('indicator-practice')`, 'the unrecorded sibling remains independently deletable');
  if (!designMode) {
    await evaluate(`window.__indicatorStorage.syncRuntimeToVault()`);
    await evaluate(`window.__indicatorStorage.hydrateRuntimeFromVault().then(()=>window.restoreBusinessViews())`);
    await check(`window.collectIndicatorSeries(window.getDomainState(),window.__indicatorId).points.length===2&&window.growthData().indicatorReviews.length===2&&!window.deletePlanningNode('indicator-practice')`, 'Vault reload preserves the library, results, reviews and deletion protection');
  }
  await evaluate(`window.openIndicatorTrends(window.__indicatorId)`);
  return {suite: 'indicators', checks, screenshot: true};
}
