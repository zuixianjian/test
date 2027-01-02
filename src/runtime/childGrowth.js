// Child-facing recording, factual history and optional reflection. Shared by both hosts.
const growthTopics={self:'认识自己',world:'观察世界',relationships:'和人相处',choice:'做个选择'};
const growthSources={observed:'我亲眼观察的',reported:'听别人说的',guess:'我的猜测',unsure:'还不确定'};
const growthModes={simple:'一句话',guided:'想一想',reflective:'多角度'};
const growthFields={feeling:'我有什么感受？',interpretation:'我现在怎样理解？',evidence:'我知道的依据是什么？',alternative:'还有别的解释吗？',choice:'有哪些选择，会影响谁？',action:'我想试一个什么小行动？'};
function growthAction(label,action,secondary=false,danger=false){return '<button type="button" class="growth-button'+(secondary?' is-secondary':'')+(danger?' is-danger':'')+'" onclick="'+escapeIslandText(action)+'">'+escapeIslandText(label)+'</button>';}
function growthInput(id,label,value='',type='textarea'){
  return '<label class="growth-field" for="'+id+'">'+escapeIslandText(label)+(type==='textarea'?'<textarea id="'+id+'" rows="3">'+escapeIslandText(value)+'</textarea>':'<input id="'+id+'" type="'+type+'" value="'+escapeIslandText(value)+'">')+'</label>';
}
function growthDialog(id,title,content){
  closeGrowthDialog(id);
  const focus=document.activeElement,modal=document.createElement('div');modal.id=id;modal.className='growth-modal';modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.setAttribute('aria-labelledby',id+'-title');
  modal.innerHTML='<div class="growth-sheet"><header><h2 id="'+id+'-title">'+escapeIslandText(title)+'</h2>'+growthAction('关闭','closeGrowthDialog('+JSON.stringify(id)+')',true)+'</header><div class="growth-sheet-body">'+content+'</div></div>';
  modal.__returnFocus=focus;
  modal.onkeydown=event=>{event.stopPropagation();if(event.key==='Escape'){event.preventDefault();closeGrowthDialog(id);}if(event.key==='Tab'){const list=Array.from(modal.querySelectorAll('button,input,select,textarea,summary,a[href]')).filter(e=>!e.disabled&&e.getClientRects().length),first=list[0],last=list[list.length-1];if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}}};
  (document.querySelector('.youth-island-plugin-root')||document.body).appendChild(modal);
  modal.querySelector('textarea,input,button')?.focus();return modal;
}
function closeGrowthDialog(id){
  const modal=document.getElementById(id);if(!modal)return;
  modal.disposeBoardReader?.();
  if(id==='growth-observation-dialog')captureGrowthObservationDraft();
  modal.remove();modal.__returnFocus?.isConnected&&modal.__returnFocus.focus({preventScroll:true});
}
function growthData(){const state=getDomainState();if(!state.growth||state.growth.schemaVersion!==1)state.growth=normalizeGrowthState(state.growth);return state.growth;}
function childInputDetails(label,content,open=false){
  return '<details class="child-input-details"'+(open?' open':'')+'><summary>'+escapeIslandText(label)+'</summary>'+content+'</details>';
}
function openGrowthObservation(kind='self'){
  const data=growthData(),draft=data.draft||{id:domainId('observation'),date:domainDate(),kind,event:'',sourceKind:'',media:[]};data.draft=draft;
  const simple=isChildSimpleMode(),mode=data.mode,visible=simple?[]:mode==='simple'?[]:mode==='guided'?['feeling','interpretation','action']:Object.keys(growthFields);
  const fields=keys=>keys.map(key=>growthInput('growth-'+key,growthFields[key]+'（可跳过）',draft[key]||'')).join('');
  const extra=Object.keys(growthFields).filter(key=>!visible.includes(key));
  const context='<div class="growth-two-col"><label class="growth-field">想记在哪一类？<select id="growth-kind">'+Object.entries(growthTopics).map(([key,label])=>'<option value="'+key+'"'+(draft.kind===key?' selected':'')+'>'+label+'</option>').join('')+'</select></label>'+growthInput('growth-date','发生在哪一天？',draft.date,'date')+'</div><label class="growth-field">这是从哪里知道的？（选填）<select id="growth-source"><option value="">先不选</option>'+Object.entries(growthSources).map(([key,label])=>'<option value="'+key+'"'+(draft.sourceKind===key?' selected':'')+'>'+label+'</option>').join('')+'</select></label>';
  const media=mediaPickerControls('observation','image/*,video/*,audio/*')+'<div id="growth-observation-media">'+renderGrowthDraftMedia()+'</div>';
  const modal=growthDialog('growth-observation-dialog','记一件事',
    '<p class="growth-muted">写一句话，或加一张照片、一段录音，就能保存。</p>'+growthInput('growth-event','发生了什么？',draft.event)+
    (simple?childInputDetails('加照片、录音或画图',media,Boolean(draft.media?.length))+childInputDetails('改日期或分类',context):context)+fields(visible)+
    (extra.length?'<details><summary>还想说说我的感受（选填）</summary>'+fields(extra)+'</details>':'')+
    (simple?'':'<details><summary>加照片、视频或录音（选填）</summary>'+media+'</details>')+'<p id="growth-observation-error" role="alert"></p>'+growthAction('保存这件事','saveGrowthObservation()'));
  modal.addEventListener('input',captureGrowthObservationDraft);modal.addEventListener('change',captureGrowthObservationDraft);
  modal.querySelector('#growth-date').max=domainDate();modal.querySelector('#growth-event').focus();notifyIslandStateChanged();return true;
}
function captureGrowthObservationDraft(){
  const modal=document.getElementById('growth-observation-dialog'),draft=growthData().draft;if(!modal||!draft)return;
  for(const key of ['event',...Object.keys(growthFields)]){const input=modal.querySelector('#growth-'+key);if(input)draft[key]=input.value;}
  draft.date=modal.querySelector('#growth-date').value;draft.kind=modal.querySelector('#growth-kind').value;draft.sourceKind=modal.querySelector('#growth-source').value;notifyIslandStateChanged();
}
function renderGrowthDraftMedia(){return (growthData().draft?.media||[]).map(m=>growthAction(m.name,'openDomainMedia('+JSON.stringify(m.id)+')',true)).join('');}
function saveGrowthObservation(){
  captureGrowthObservationDraft();const data=growthData(),draft=data.draft;if(!draft)return false;
  if(mediaJobs.has('observation:'+draft.id)){showIslandToast('录音或照片还在保存，请稍等。');return false;}
  const errors=validateGrowthObservation(draft);if(errors.length){document.getElementById('growth-observation-error').textContent=errors.join(' ');return false;}
  const item={...JSON.parse(JSON.stringify(draft)),event:String(draft.event||'').trim(),createdAt:new Date().toISOString(),followups:[]};
  if(!data.observations.some(o=>o.id===item.id))data.observations.unshift(item);
  data.draft=null;document.getElementById('growth-observation-dialog')?.remove();
  domainEvent('observation.recorded',item.id,'留下了一件'+growthTopics[item.kind]+'的记录',{observationId:item.id});refreshGrowthHome();if(currentWsPavilion==='achieve'){resetSimpleHall();simpleHall.message='已保存：'+(item.event||'照片或录音记录').slice(0,40);updateAchieveWorkspaceLiveDOM();}openGrowthObservationDetail(item.id);return item;
}
function observationContent(item){
  return '<p class="growth-muted">'+escapeIslandText(item.date+' · '+(growthTopics[item.kind]||'成长记录'))+'</p><p class="growth-story">'+escapeIslandText(item.event||'这次用附件记录')+'</p>'+(item.sourceKind?'<p>信息来源：'+escapeIslandText(growthSources[item.sourceKind]||item.sourceKind)+'</p>':'')+
    Object.entries(growthFields).filter(([key])=>item[key]).map(([key,label])=>'<section><h3>'+label+'</h3><p>'+escapeIslandText(item[key])+'</p></section>').join('')+
    (item.media||[]).map(m=>growthAction(m.name,'openDomainMedia('+JSON.stringify(m.id)+')',true)).join('')+
    (item.followups||[]).map(f=>'<article class="growth-story-card"><h3>'+escapeIslandText(f.date)+' · 后来的发现</h3><p>'+escapeIslandText(f.result||'')+'</p>'+(f.understanding?'<p>现在我觉得：'+escapeIslandText(f.understanding)+'</p>':'')+(f.nextAction?'<p>我想接着试：'+escapeIslandText(f.nextAction)+'</p>':'')+growthReadOnlyMedia(f.media)+'</article>').join('');
}
function openGrowthObservationDetail(id){
  const item=growthData().observations.find(o=>o.id===id);if(!item)return false;
  growthDialog('growth-observation-detail','我的发现',observationContent(item)+growthAction('后来怎样了？','openGrowthFollowup('+JSON.stringify(id)+')'));return true;
}
function openGrowthFollowup(id){
  const item=growthData().observations.find(o=>o.id===id);if(!item)return false;
  const extra=growthInput('growth-understanding','我的想法有什么变化？')+growthInput('growth-next-action','还想试什么？');
  growthDialog('growth-followup-dialog','回看这件事','<blockquote>'+escapeIslandText(item.event||'之前的影像记录')+'</blockquote>'+
    growthInput('growth-result','后来发生了什么？')+recordDrawingControls('growth-followup-boards')+
    (isChildSimpleMode()?childInputDetails('补充想法或下一步（选填）',extra):extra)+
    '<p id="growth-followup-error" role="alert"></p>'+growthAction('留下新的发现','saveGrowthFollowup('+JSON.stringify(id)+')'));
}
function saveGrowthFollowup(id){
  const item=growthData().observations.find(o=>o.id===id);if(!item)return false;
  const result=document.getElementById('growth-result').value.trim(),understanding=document.getElementById('growth-understanding').value.trim(),nextAction=document.getElementById('growth-next-action').value.trim();
  const media=recordDraftBoards('growth-followup-boards');
  if(!result&&!understanding&&!nextAction&&!media.length){document.getElementById('growth-followup-error').textContent='留下一句话就可以，也可以先关闭，以后再想。';return false;}
  const followup={id:domainId('followup'),date:domainDate(),createdAt:new Date().toISOString(),result,understanding,nextAction,media};item.followups=item.followups||[];item.followups.push(followup);closeGrowthDialog('growth-followup-dialog');domainEvent('observation.revisited',item.id,'回看一件事，留下了新的发现',{observationId:item.id,followupId:followup.id});openGrowthObservationDetail(id);return followup;
}
function openGrowthReview(){
  saveGrowthJournalDraft();const data=growthData(),sources=growthWeekSources(getDomainState(),window.NOTE_STATE,domainDate(),window.ACHIEVEMENT_STATE),weekStart=growthWeekStart(),previous=data.weeklyReviews.find(r=>r.weekStart===weekStart);
  const rows=sources.map(s=>'<article class="growth-story-card"><small>'+escapeIslandText(s.date)+'</small><p>'+escapeIslandText(s.title.slice(0,160))+'</p>'+growthAction('看看这条记录','openManagedHistoryItem('+JSON.stringify(s.kind+':'+s.id)+')',true)+'</article>').join('');
  const extra=growthInput('growth-week-changed','哪个想法变了？（选填）',previous?.changed||'')
    +growthInput('growth-week-next','接下来想试什么？（选填）',previous?.next||'');
  growthDialog('growth-week-dialog','回看这一周','<p>从 '+weekStart+' 到今天。写一句话或画张图就好。</p>'
    +growthInput('growth-week-noticed','这一周，你想记住什么？',previous?.noticed||'')
    +childInputDetails('看看这一周的记录（'+sources.length+' 条）','<div class="growth-source-list">'+(rows||'<p>这一周还没有记录。可以先去记一件事。</p>')+'</div>')
    +(isChildSimpleMode()?childInputDetails('再想一想（选填）',extra,Boolean(previous?.changed||previous?.next)):extra)
    +growthReadOnlyMedia(previous?.media)+recordDrawingControls('growth-week-boards')+'<p id="growth-week-error" role="alert"></p>'+growthAction('保存这次回看','saveGrowthWeekReview()'));
}
function saveGrowthWeekReview(){
  const values=Object.fromEntries(['noticed','changed','next'].map(key=>[key,document.getElementById('growth-week-'+key).value.trim()]));
  const media=recordDraftBoards('growth-week-boards');
  const data=growthData(),weekStart=growthWeekStart(),index=data.weeklyReviews.findIndex(r=>r.weekStart===weekStart),previous=data.weeklyReviews[index],sources=growthWeekSources(getDomainState(),window.NOTE_STATE,domainDate(),window.ACHIEVEMENT_STATE);
  if(!Object.values(values).some(Boolean)&&!media.length&&!previous?.media?.length){document.getElementById('growth-week-error').textContent='可以写一句发现，或画一张图。';return false;}
  const item={id:previous?.id||domainId('week-review'),weekStart,date:domainDate(),updatedAt:new Date().toISOString(),...values,media:[...(previous?.media||[]),...media],sourceRefs:sources.map(s=>({kind:s.kind,id:s.id,date:s.date})),versions:[...(previous?.versions||[]),...(previous?[{...previous,versions:undefined}]:[])]};
  if(index>=0)data.weeklyReviews.splice(index,1,item);else data.weeklyReviews.unshift(item);
  domainEvent('growth.week-reviewed',item.id,'留下本周自己的发现');closeGrowthDialog('growth-week-dialog');showIslandToast('这次回看已记录。');
  growthDialog('growth-week-bridge','🌱 本周发现已存好 · 分享给爸爸妈妈？',
    '<p>你刚记录了这一周的真实发现。可以顺手寄一封信分享给爸爸妈妈，也可以直接关闭。</p>'
    +'<div class="mailbox-toolbar">'
    +growthAction('📮 把本周发现寄给爸爸妈妈','closeGrowthDialog(\'growth-week-bridge\');openShareItemByMail('+JSON.stringify({category:'share',dialogTitle:'📮 把本周成长发现寄给爸爸妈妈',subject:'这一周（'+weekStart+' 起）我的成长发现',media:item.media,body:'爸爸妈妈好！这是我这一周的真实发现：\n\n'+[values.noticed&&'我的发现：'+values.noticed,values.changed&&'想法的变化：'+values.changed,values.next&&'接下来想试：'+values.next].filter(Boolean).join('\n')})+')')
    +growthAction('不用啦，先关闭','closeGrowthDialog(\'growth-week-bridge\')',true)
    +'</div>');
  return item;
}
function setGrowthMode(mode){if(!growthModes[mode])return false;saveGrowthJournalDraft();growthData().mode=mode;notifyIslandStateChanged();refreshGrowthJournal();return true;}
function openGrowthHistory(){
  const data=growthData(),records=getDomainState().records;
  const observations=data.observations.map(o=>({date:o.date,html:'<p>'+escapeIslandText(o.event||'影像或录音记录')+'</p>'+growthAction('查看与回看','openGrowthObservationDetail('+JSON.stringify(o.id)+')',true)}));
  const facts=records.map(r=>({date:r.date,html:'<p>'+escapeIslandText(r.title)+' · '+(r.validated?'已达标':r.outcome==='attempted'?'一次尝试':'历史未核验')+'</p>'+growthAction('查看原始记录','openDomainRecord('+JSON.stringify(r.id)+')',true)}));
  const weeks=data.weeklyReviews.map(w=>({date:w.date,html:'<h3>这一周的发现</h3><p>'+escapeIslandText(w.noticed||'')+'</p><p>'+escapeIslandText(w.changed||'')+'</p><p>'+escapeIslandText(w.next||'')+'</p><details><summary>当时回看的来源</summary>'+(w.sourceRefs||[]).map(ref=>growthAction(ref.date+' · '+({record:'执行记录',observation:'观察发现',journal:'每日随记'}[ref.kind]||'记录'),ref.kind==='record'?'openDomainRecord('+JSON.stringify(ref.id)+')':ref.kind==='observation'?'openGrowthObservationDetail('+JSON.stringify(ref.id)+')':'closeGrowthDialog(\'growth-history-dialog\');openGrowthJournalDate('+JSON.stringify(ref.date)+')',true)).join('')+'</details>'}));
  const journals=window.NOTE_STATE.historyEntries.filter(e=>e.text||e.media?.length).map(e=>({date:e.date,html:'<h3>我的随记</h3><p>'+escapeIslandText(e.text||'影像或录音记录')+'</p>'+growthAction('查看这一天','closeGrowthDialog(\'growth-history-dialog\');openGrowthJournalDate('+JSON.stringify(e.date)+')',true)}));
  const rows=observations.concat(facts,weeks,journals).sort((a,b)=>b.date.localeCompare(a.date)).map(item=>'<article class="growth-story-card"><small>'+escapeIslandText(item.date)+'</small>'+item.html+'</article>').join('');
  growthDialog('growth-history-dialog','我的成长记录','<p>记录保留当时的想法和尝试。计划后来改变，也不会抹掉已经发生的事。</p>'+(rows||'<p>还没有记录。</p>'));
}
function growthReadOnlyFields(fields){
  const rows=fields.filter(([,value])=>value!=null&&String(value).trim()!=='');
  return rows.length?'<dl class="growth-readonly-fields">'+rows.map(([label,value])=>
    '<div><dt>'+escapeIslandText(label)+'</dt><dd>'+escapeIslandText(typeof value==='boolean'?(value?'是':'否'):value)+'</dd></div>'
  ).join('')+'</dl>':'';
}
function growthReadOnlySection(title,content){
  return content?'<section class="growth-readonly-section"><h3>'+escapeIslandText(title)+'</h3>'+content+'</section>':'';
}
function growthReadOnlyList(items){
  const rows=items.filter(item=>item!=null&&String(item).trim()!=='');
  return rows.length?'<ul class="growth-readonly-list">'+rows.map(item=>'<li>'+escapeIslandText(item)+'</li>').join('')+'</ul>':'';
}
function growthReadOnlyMedia(items){
  return items?.length?'<div class="growth-readonly-media">'+items.map(item=>growthAction(item.name||'查看附件','openDomainMedia('+JSON.stringify(item.id)+')',true)).join('')+'</div>':'';
}
function growthMetricValue(value,unit=''){
  if(value==null||value==='')return '未记录';
  const text=String(value);
  return text+(text.endsWith(unit)?'':unit);
}
function growthRecordMetricDetails(metrics){
  return (metrics||[]).map(metric=>{
    const score=metric.measurement,unit=metric.unit||'';
    return '<h4>'+escapeIslandText(metric.name||'指标')+'</h4>'+growthReadOnlyFields([
      ['目标',growthMetricValue(metric.targetValue??metric.target,unit)],
      ['实际结果',growthMetricValue(score?indicatorNumber(score.value):metric.actual,unit)],
      ['原始得分',score?.maxScore!=null?score.rawScore+' / '+score.maxScore:''],
      ['判定',typeof metric.passed==='boolean'?(metric.passed?'达标':'未达标'):'']
    ]);
  }).join('');
}
function growthRecordPlan(record){
  const snapshot=record.sourceSnapshot,plan=snapshot?.cardPayload;
  const cardNames={goal:'目标分解',drill:'攻坚实训',habit:'习惯践行',evaluate:'目标评估',review:'评估复盘',custom:'自定义配置',text:'简单文本',bounty:'悬赏契约'};
  const evidenceNames={none:'无需附件',text:'文字说明',photo:'照片',video:'视频',audio:'音频',drawing:'画图'};
  const fieldTypes={text:'文字',number:'数值',boolean:'是／否',date:'日期'};
  const standard=snapshot?growthReadOnlyFields([
    ['节点名称',snapshot.title],['卡片类型',cardNames[snapshot.nodeType]||snapshot.nodeType],
    ['规划说明',plan?.description],['计划专注',Number(plan?.plannedMinutes)>0?plan.plannedMinutes+' 分钟':''],
    ['物证要求',evidenceNames[plan?.evidenceType]||plan?.evidenceType],['验收标准',plan?.acceptanceCriteria],
    ['目标截止日',plan?.targetDeadline],['沿用目标指标',plan?.inheritGoalMetrics],
    ['文本内容',plan?.textContent!==plan?.description?plan?.textContent:'']
  ])+growthReadOnlySection('目标指标',growthReadOnlyFields((plan?.metrics||[]).map(metric=>
    [metric.name||'指标',growthMetricValue(metric.targetValue??metric.target,metric.unit)]
  )))+growthReadOnlySection('计划清单',growthReadOnlyList((plan?.checklist||[]).map(item=>
    item.title+(typeof item.required==='boolean'?(item.required?'（必做）':'（选做）'):'')
  )))
    +growthReadOnlySection('计划改进行动',growthReadOnlyList((plan?.improvementList||[]).map(item=>item.actionItem)))
    +growthReadOnlySection('自定义交付字段',(plan?.customFieldsSchema||[]).map(field=>
      '<h4>'+escapeIslandText(field.label||field.key||'自定义字段')+'</h4>'+growthReadOnlyFields([
        ['填写类型',fieldTypes[field.type]||field.type],['必填',field.required],['提示',field.placeholder],['默认值',field.defaultValue]
      ])
    ).join('')):'<p class="growth-muted">这条历史记录没有保存规划标准。</p>';
  const references=growthReadOnlyFields([
    ['记录编号',record.id],['任务实例编号',record.taskInstanceId||record.taskId],
    ['项目编号',snapshot?.projectId||record.sourceProjectSnapshot?.id||record.projectId],['节点编号',record.nodeId],
    ['目标节点编号',plan?.targetGoalId],['提前评估发起节点编号',record.earlySourceNodeId],
    ['指标复盘编号',plan?.indicatorReviewId],['派生来源节点编号',plan?.derivedFrom?.nodeId],
    ['派生来源记录编号',plan?.derivedFrom?.recordId],['悬赏编号',record.bountyId],
    ['关联规范编号',plan?.principleOrigin?.id],['规范版本编号',plan?.principleOrigin?.revisionId]
  ]);
  return '<details class="growth-readonly-details"><summary>当时的规划标准与来源</summary>'+standard+
    (references&&!isChildSimpleMode()?'<details class="growth-readonly-details"><summary>记录与来源编号</summary>'+references+'</details>':'')+'</details>';
}
function growthExecutionRecordDetails(record,projectTitle=''){
  const plan=record.sourceSnapshot?.cardPayload;
  const status=record.validated?'已打卡通过':record.outcome==='attempted'?'已记录尝试':'历史未核验';
  const goalResult=record.goalAchieved===false||record.outcome==='unmet'?'目标未达成':record.goalAchieved===true?'目标已达成':'';
  const focus=Number(record.focusSeconds);
  return growthReadOnlyFields([
    ['执行结果',goalResult||status],['来源项目',record.sourceProjectSnapshot?.title||projectTitle],
    ['计划日',record.scheduledDate],['打卡日期',record.date],['提交时间',formatLocalLedgerTime(record.completedAt)],['实际测量日',record.measurementDate],
    ['专注时间',Number.isFinite(focus)&&record.focusSeconds!=null?Math.floor(focus/60)+' 分钟 '+focus%60+' 秒':'']
  ])+growthReadOnlySection('打卡心得',record.reflection?'<p class="growth-story">'+escapeIslandText(record.reflection)+'</p>':'')
    +growthReadOnlySection('指标与实测',growthRecordMetricDetails(record.metrics))
    +growthReadOnlySection('清单完成情况',growthReadOnlyFields(Object.entries(record.checklistResults||{}).map(([key,value])=>
      [plan?.checklist?.find(item=>item.id===key)?.title||key,value?'已完成':'未完成']
    )))
    +growthReadOnlySection('自定义填写项',growthReadOnlyFields(Object.entries(record.customFieldValues||{}).map(([key,value])=>
      [plan?.customFieldsSchema?.find(field=>field.key===key)?.label||key,value]
    )))
    +growthReadOnlySection('下一步行动',growthReadOnlyList((record.improvementList||[]).map(item=>item.actionItem)))
    +growthReadOnlySection('验收提示',growthReadOnlyList(record.assessmentErrors||[]))
    +growthReadOnlySection('附件',growthReadOnlyMedia(record.media))
    +growthRecordPlan(record);
}
function openDomainRecord(id){
  const state=getDomainState(),record=state.records.find(item=>item.id===id);
  if(!record){showIslandToast('没有找到这条原始记录。');return false;}
  const projectTitle=state.projects.find(project=>project.id===record.projectId)?.title;
  growthDialog('growth-record-dialog',record.title||'当时的记录',growthExecutionRecordDetails(record,projectTitle));
  return true;
}
function saveExecutionAttempt(){
  const session=evidenceSession;if(!session||session.saved)return false;
  const submissionDate=domainDate();if(!requireExecutionDate({...session.task,date:session.date},submissionDate))return false;
  if(mediaJobs.has('execution:'+session.taskId)){showIslandToast('请等待附件保存。');return false;}
  const input=collectDomainExecution(),state=getDomainState(),source=getDomainNode(session.nodeId),standard=session.planningNode||source;
  if(!source||!standard||session.task.bountyId){showIslandToast('挑战交付请使用原来的提交入口。');return false;}
  const manual=session.task.acceptance&&!session.task.earlySourceId&&manualGoalAcceptanceTask(source,submissionDate);
  const currentTask=manual?.id===session.taskId?manual:resolveDomainTask(session.taskId);
  const early=session.task.earlySourceId&&availableEarlyEvaluations(session.task.earlySourceId,submissionDate).some(t=>t.id===session.taskId);
  if(session.task.earlySourceId?!early:currentTask?.status!=='ready'){showIslandToast('计划已暂停或调整，请先回到计划。');return false;}
  const hasContent=input.reflection||input.media.length||input.focusSeconds>=1||Object.values(input.metricValues).some(v=>String(v).trim())||Object.values(input.checklistResults).some(Boolean)||Object.values(input.customFieldValues).some(v=>v!==''&&v!==undefined);
  if(!hasContent){showIslandToast('先留下一点实际尝试的内容。');return false;}
  const signature=JSON.stringify({...input,focusSeconds:Math.floor(input.focusSeconds)}),existing=state.records.find(r=>r.taskInstanceId===session.taskId&&r.outcome==='attempted'&&r.submissionSignature===signature);if(existing){showIslandToast('这次尝试已经记录。');return existing;}
  const validation=validateDomainExecution(standard,input),record={...JSON.parse(JSON.stringify(input)),id:domainId('attempt'),taskInstanceId:session.taskId,nodeId:source.id,projectId:source.projectId,pavilionId:source.pavilionId,title:standard.title,date:submissionDate,scheduledDate:session.date,completedAt:new Date().toISOString(),validated:false,outcome:'attempted',assessmentErrors:validation.errors,metrics:validation.metrics,submissionSignature:signature,sourceSnapshot:JSON.parse(JSON.stringify({title:standard.title,nodeType:standard.nodeType,projectId:source.projectId,cardPayload:standard.cardPayload})),sourceProjectSnapshot:{id:source.projectId,title:state.projects.find(p=>p.id===source.projectId)?.title||'',pavilionId:source.pavilionId}};
  if(early)record.earlySourceNodeId=session.task.earlySourceId;
  appendNodeCheckinRecord(state,source,record);saveCurrentProjectCanvasSnapshot();saveExecutionDraft();domainEvent('execution.attempted',record.id,'留下《'+record.title+'》的一次真实尝试',{projectId:record.projectId,nodeId:record.nodeId,recordId:record.id});refreshGrowthAttemptHistory();showIslandToast('尝试已记录，可以继续练习，也可以先休息。');return record;
}
function refreshGrowthAttemptHistory(){
  const container=document.getElementById('growth-attempt-history');if(!container||!evidenceSession)return;
  const records=getDomainState().records.filter(r=>r.taskInstanceId===evidenceSession.taskId&&r.outcome==='attempted');
  const node=getDomainNode(evidenceSession.nodeId);
  const hasReview=['goal','evaluate'].includes(node?.nodeType)&&records.length&&(getDomainState().nodesByProject[node.projectId]||[]).some(n=>n.nodeType==='review'&&n.status!=='archived');
  container.innerHTML=(records.length?'<h4>之前的尝试</h4>'+records.map(r=>growthAction(r.date+' · '+(r.reflection?r.reflection.slice(0,25):'已记录实测结果'),'openDomainRecord('+JSON.stringify(r.id)+')',true)).join(''):'')+(hasReview?'<div style="margin-top:8px;">'+growthAction('📝 带着这次实测去项目复盘','openProjectReviewFromGoal('+JSON.stringify(node.projectId)+')',true)+'</div>':'');
}
const growthRenderExecution=renderDomainExecution;
renderDomainExecution=function(...args){growthRenderExecution(...args);const saved=args[1],entry=document.querySelector('.island-real-execution-entry');if(!entry)return;
  const isEval=evidenceSession?.planningNode?.nodeType==='evaluate';
  const submit=document.getElementById('island-real-submit');if(submit&&!saved)submit.textContent=isEval?'提交评估结果':'检查是否达标并完成';
  if(!saved&&evidenceSession?.nodeId){submit?.insertAdjacentHTML('beforebegin',growthAction(isEval?'暂存阶段实测':'保存这次尝试','saveExecutionAttempt()',true)+(evidenceSession.task.earlySourceId?'':'<p class="growth-muted">'+(isEval?'目标评估会如实记录「达成」或「未达成」，提交后自动解锁项目复盘。':'还没达标也值得记录。保存尝试不会变成已完成或成果。')+'</p>'));}
  entry.insertAdjacentHTML('beforeend','<div id="growth-attempt-history"></div>');refreshGrowthAttemptHistory();refreshExecutionDateAccess();
};
function refreshGrowthHome(){
  const host=document.getElementById('exec-subview-day');if(!host)return;
  let bar=document.getElementById('growth-home-actions');if(!bar){bar=document.createElement('section');bar.id='growth-home-actions';bar.setAttribute('aria-label','记录与回看');host.parentElement.insertBefore(bar,host);}
  const ongoing=getDomainState().bounties.filter(b=>['published','accepted','achieved'].includes(b.status));
  const trends=growthAction('📈 指标趋势','openIndicatorTrends()',true);
  bar.innerHTML=isChildSimpleMode()
    ?'<p class="child-home-hint">今天想做什么？选一件就好。</p><div class="growth-home-main">'+growthAction('✏️ 记一件事',"openGrowthObservation('self')")+trends+(ongoing.length?growthAction('⚔️ 亲子挑战 · '+ongoing.length,'openGrowthChallenges()',true):'')+'</div>'
    :'<div class="growth-home-main">'+growthAction('✏️ 记一件事',"openGrowthObservation('self')")+trends+growthAction('🌱 回看这一周','openGrowthReview()',true)+(ongoing.length?growthAction('⚔️ 待处理挑战 · '+ongoing.length,'openGrowthChallenges()',true):'')+'</div>';
}
function openGrowthChallenges(){
  const labels={published:'📩 待接受挑战',accepted:'⚔️ 进行中',achieved:'🎁 已达标 · 待收奖回信'};
  const list=getDomainState().bounties.filter(b=>['published','accepted','achieved'].includes(b.status));
  growthDialog('growth-challenges-dialog','待处理的亲子挑战',list.map(b=>'<article class="growth-story-card"><h3>'+escapeIslandText(b.title)+'</h3><p>'+escapeIslandText((labels[b.status]||b.status)+' · 约定到 '+b.endDate)+'</p>'+growthAction('打开悬赏契约','closeGrowthDialog(\'growth-challenges-dialog\');selectDomainBounty('+JSON.stringify(b.id)+');openBountyModal()',true)+'</article>').join('')||'<p>现在没有待处理的挑战。</p>');
}
const growthHomeQueue=renderHomeExecutionQueue;
renderHomeExecutionQueue=function(...args){growthHomeQueue(...args);refreshGrowthHome();};
const growthRestoreViews=restoreBusinessViews;
restoreBusinessViews=function(){growthRestoreViews();const note=window.NOTE_STATE;if(!note.subjectiveSchemaVersion){note.currentMood=null;note.currentEnergy=null;note.subjectiveSchemaVersion=1;}growthData();refreshGrowthHome();};
const growthMediaList=allDomainMedia;
allDomainMedia=function(){const data=growthData(),note=window.NOTE_STATE;return [...growthMediaList(),...getHighlightDraftMedia(),...(typeof manualAchievementMedia==='undefined'?[]:manualAchievementMedia),...(typeof familyMailDraft==='undefined'?[]:familyMailDraft?.media||[]),...(data.mailbox?.messages||[]).flatMap(m=>m.media||[]),...(data.draft?.media||[]),...(data.principleDraft?.media||[]),...(typeof principleEditorSession!=='undefined'&&principleEditorSession?.media?principleEditorSession.media:[]),...data.observations.flatMap(o=>[...(o.media||[]),...(o.followups||[]).flatMap(f=>f.media||[])]),...data.weeklyReviews.flatMap(w=>[...(w.media||[]),...(w.versions||[]).flatMap(v=>v.media||[])]),...(data.indicatorReviews||[]).flatMap(r=>r.media||[]),...(data.focusSessions||[]).flatMap(r=>r.media||[]),...(window.TREASURY_STATE?.ledger||[]).flatMap(r=>r.media||[]),...(window.USER_PROFILE_STATE?.violationRecords||[]).flatMap(r=>[...(r.media||[]),...(r.repairMedia||[])]),...(data.principles||[]).flatMap(p=>[...(p.media||[]),...(p.versions||[]).flatMap(v=>v.media||[])]),...(window.INQUIRY_POOL_STATE||[]).flatMap(i=>[...(i.media||[]),...(i.followups||[]).flatMap(f=>f.media||[])]),...(window.__inquiryDraftMedia||[]),...getDomainState().projects.flatMap(project=>(project.lifecycleHistory||[]).flatMap(event=>event.media||[])),...Object.values(getDomainState().nodesByProject||{}).flatMap(nodes=>nodes.flatMap(n=>n.cardPayload?.resourceMedia||[])),...Object.values(note.historyDrafts||{}).flatMap(d=>d.media||[]),...note.historyEntries.flatMap(e=>(e.versions||[]).flatMap(v=>v.media||[]))];};
const growthInspectDate=inspectMonthDate;
inspectMonthDate=function(...args){growthInspectDate(...args);const date=window.activeDomainInspectorDate,container=document.getElementById('domain-actual-deliveries');if(!container)return;
  const entries=currentHistoryEntries().filter(entry=>entry.date===date);
  container.innerHTML='<h4>当天留下的记录</h4>'+entries.map(entry=>growthAction((historyKindNames[entry.kind]||'记录')+' · '+entry.title,'openManagedHistoryItem('+JSON.stringify(entry.key)+')',true)).join('')+(entries.length?'':'<p>这一天还没有保存的记录。</p>');
};
const growthOriginalOpenMedia=openDomainMedia;
openDomainMedia=function(...args){const result=growthOriginalOpenMedia(...args);const raise=()=>{if(Array.from(document.querySelectorAll('.growth-modal')).some(e=>e.getClientRects().length)){const modal=document.getElementById('note-media-preview-modal');if(modal)modal.style.zIndex='31000';}};if(result?.then)return result.then(value=>{raise();return value;});raise();return result;};
openNoteMediaPreviewModal=openDomainMedia;
