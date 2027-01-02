// One visible planning card, with per-type drafts during this dialog session.
let nodeCreatorSession=null,nodeCreatorPreferredType='drill',nodeCreatorReturnFocus=null;
const nodeCreatorTypes=['goal','drill','habit','evaluate','review','custom','text'];
function freshNodeCreatorDraft(type,project){
  const goals=(getDomainState().nodesByProject?.[project.id]||[]).filter(n=>n.nodeType==='goal'&&n.status!=='archived');
  const plannedDate=domainDefaultNodeDate(project),frequency=type==='habit'?'daily':'once';
  const endDate=frequency==='once'?'':(domainValidDate(project.endDate)&&project.endDate>=plannedDate?project.endDate:domainShift(plannedDate,6));
  return {id:domainId('node'),title:'',description:'',plannedDate,endDate,frequency,isCheckinNode:!['goal','text'].includes(type),evidenceType:type==='drill'?'photo':type==='review'?'text':'none',plannedMinutes:20,acceptanceCriteria:'',targetDeadline:'',targetGoalId:type==='evaluate'&&goals.length===1?goals[0].id:'',textContent:'',dependencies:[],metrics:[],checklist:[],improvementList:[],customFieldsSchema:[]};
}
function nodeCreatorRow(key){
  if(key==='metrics')return {id:domainId('metric'),name:'',targetValue:''};
  if(key==='checklist')return {id:domainId('item'),title:'',required:true};
  if(key==='improvementList')return {id:domainId('improvement'),actionItem:'',isChecked:true};
  return {key:domainId('field'),label:'',type:'text',required:true};
}
function nodeCreatorField(key,label,value,{type='text',placeholder='',area=false,extra=''}={}){
  return '<label class="node-creator-field"><span>'+label+'</span>'+(area?'<textarea data-creator-field="'+key+'" rows="3" placeholder="'+escapeIslandText(placeholder)+'">'+escapeIslandText(value||'')+'</textarea>':'<input data-creator-field="'+key+'" type="'+type+'" value="'+escapeIslandText(value??'')+'" placeholder="'+escapeIslandText(placeholder)+'" '+extra+'>')+'</label>';
}
function nodeCreatorOptions(key,label,value,options,extra=''){
  return '<label class="node-creator-field"><span>'+label+'</span><select data-creator-field="'+key+'" '+extra+'>'+Object.entries(options).map(([k,v])=>'<option value="'+escapeIslandText(k)+'"'+(k===value?' selected':'')+'>'+escapeIslandText(v)+'</option>').join('')+'</select></label>';
}
function handleNodeCreatorFrequencyChange(){
  if(!nodeCreatorSession)return;
  captureNodeCreatorDraft();
  const d=nodeCreatorSession.drafts[nodeCreatorSession.type];
  d.settingsOpen=true;
  if(d.frequency==='once')d.endDate='';
  else if(!domainValidDate(d.endDate)||(domainValidDate(d.plannedDate)&&d.endDate<d.plannedDate))d.endDate=domainShift(d.plannedDate||domainDate(),6);
  renderNodeCreatorCard();
}
function captureNodeCreatorDraft(){
  if(!nodeCreatorSession)return;
  const d=nodeCreatorSession.drafts[nodeCreatorSession.type],panel=document.getElementById('node-creator-card');if(!panel)return;
  panel.querySelectorAll('[data-creator-field]').forEach(el=>d[el.dataset.creatorField]=el.multiple?Array.from(el.selectedOptions,o=>o.value):el.type==='checkbox'?el.checked:el.value);
  if(panel.querySelector('[data-creator-dependencies]'))d.dependencies=Array.from(panel.querySelectorAll('[data-creator-dependency]:checked'),el=>el.value);
  const settings=panel.querySelector('.node-creator-settings');d.settingsOpen=!!settings?.open;
  d.descriptionOpen=Boolean(panel.querySelector('[data-creator-field="description"]')?.closest('details')?.open);
  const dateSpan=d.frequency!=='once'&&d.endDate?(d.plannedDate+'～'+d.endDate):(d.plannedDate||'未排期');
  if(settings)settings.querySelector('summary span').textContent=dateSpan+' · '+({once:'一次性',daily:'每日',weekdays:'工作日',weekly:'每周'}[d.frequency]||'一次性');
  const list=panel.querySelector('[data-creator-list]');
  if(list)d[list.dataset.creatorList]=Array.from(list.children).map(row=>{const item={};for(const el of row.querySelectorAll('[data-row-field]'))item[el.dataset.rowField]=el.type==='checkbox'?el.checked:el.value;return {...JSON.parse(row.dataset.identity),...item};});
}
function renderNodeCreatorList(key,title,items){
  const text=(field,value,placeholder)=>'<input data-row-field="'+field+'" value="'+escapeIslandText(value||'')+'" placeholder="'+placeholder+'" aria-label="'+placeholder+'">';
  const checked=(field,value,label)=>'<label class="node-creator-row-check"><input type="checkbox" data-row-field="'+field+'"'+(value!==false?' checked':'')+'>'+label+'</label>';
  const rows=items.map((item,index)=>{
    let fields='';
    if(key==='metrics')fields=indicatorMetricEditor(item,'creator')+text('name',item.name,'指标名称')+text('targetValue',item.targetValue,'目标标准，例如 ≥90%');
    else if(key==='checklist')fields=text('title',item.title,'具体行动')+checked('required',item.required,'必需');
    else if(key==='improvementList')fields=text('actionItem',item.actionItem,'下一步提升行动')+checked('isChecked',item.isChecked,'可派生');
    else fields=text('label',item.label,'字段名称')+'<select data-row-field="type" aria-label="字段类型">'+Object.entries({text:'文字',number:'数字',boolean:'是 / 否',date:'日期'}).map(([v,label])=>'<option value="'+v+'"'+(item.type===v?' selected':'')+'>'+label+'</option>').join('')+'</select>'+checked('required',item.required,'必填');
    const identity=key==='customFieldsSchema'?{key:item.key}:{id:item.id};
    return '<div class="node-creator-list-row" data-kind="'+key+'" data-identity="'+escapeIslandText(JSON.stringify(identity))+'">'+fields+'<button type="button" class="node-creator-remove" aria-label="移除第'+(index+1)+'项" onclick="removeNodeCreatorRow('+index+')">✕</button></div>';
  }).join('');
  return '<section class="node-creator-list-section"><div class="node-creator-section-title"><span>'+title+'</span><button type="button" class="node-creator-add-row" onclick="addNodeCreatorRow()">＋ 添加一项</button></div><div data-creator-list="'+key+'">'+rows+'</div>'+(!items.length?'<p class="node-creator-empty">按需添加具体项目，也可以创建后继续完善。</p>':'')+'</section>';
}
function renderNodeCreatorCard(){
  const session=nodeCreatorSession;if(!session)return;
  const type=session.type,d=session.drafts[type],project=getDomainState().projects.find(p=>p.id===session.projectId),panel=document.getElementById('node-creator-card');if(!panel||!project)return;
  const meta={goal:['🎯','我的目标','项目起点：写下想做到什么，以及量化验收标准'],drill:['⚡','练一练','写下想练什么，再选择哪天做'],habit:['🌿','每天的小习惯','把每天要坚持的行动整理为清单'],evaluate:['🏁','目标评估','在执行计划之后，对照设定的目标指标评估是否达成'],review:['📝','回头想一想','结合日常打卡与目标评估结果，总结经验并形成下轮行动'],custom:['⚙️','自己安排','需要特别的填写内容时，可以和大人一起设置'],text:['📄','文本便签','记录想法或 Markdown 资料，不放到今天要做的事']}[type];
  let html='<header class="node-creator-card-heading"><span>'+meta[0]+' '+meta[1]+'</span><p>'+meta[2]+'</p></header>';
  html+=nodeCreatorField('title','这件事叫什么？',d.title,{placeholder:'填写 2～30 字名称',extra:'maxlength="30" required'});
  if(type==='text')html+=nodeCreatorField('textContent','正文 · 支持 Markdown',d.textContent,{area:true,placeholder:'写下资料、想法或备忘…'});
  else {
    const description=nodeCreatorField('description','想补充什么？（选填）',d.description,{area:true});
    const criteria=type==='goal'?nodeCreatorField('acceptanceCriteria','怎样算做到？（选填）',d.acceptanceCriteria,{area:true}):'';
    html+=isChildSimpleMode()?childInputDetails('补充说明（选填）',description+criteria,d.descriptionOpen??Boolean(d.description||d.acceptanceCriteria)):description+criteria;
  }
  if(type==='goal')html+=renderNodeCreatorList('metrics','🎯 想做到什么',d.metrics);
  if(type==='evaluate'){
    const goals=(getDomainState().nodesByProject?.[project.id]||[]).filter(n=>n.nodeType==='goal'&&n.status!=='archived');
    const goalOpts=Object.fromEntries([['','自己填写指标'],...goals.map(g=>[g.id,'🎯 '+g.title])]);
    if(goals.length)html+=nodeCreatorOptions('targetGoalId','这次评估哪一个目标？',d.targetGoalId||'',goalOpts,'onchange="captureNodeCreatorDraft();renderNodeCreatorCard()"');
    const linked=goals.find(goal=>goal.id===d.targetGoalId);
    html+=linked
      ? '<p class="node-creator-empty">评估将使用「'+escapeIslandText(linked.title)+'」的指标与目标值。</p>'
      : renderNodeCreatorList('metrics','🏁 独立评估指标',d.metrics);
  }
  if(type==='drill')html+=nodeCreatorField('plannedMinutes','⏱ 计划专注时长（分钟）',d.plannedMinutes,{type:'number',extra:'min="0" max="120" step="1"'});
  if(type==='habit')html+=renderNodeCreatorList('checklist','🌿 每次要做的小事',d.checklist);
  if(type==='review')html+=renderNodeCreatorList('improvementList','🚀 提升行动',d.improvementList);
  if(type==='custom')html+=renderNodeCreatorList('customFieldsSchema','📋 自定义字段',d.customFieldsSchema);
  if(type!=='text'){
    const options=(getDomainState().nodesByProject[project.id]||[]).filter(n=>n.isCheckinNode&&n.status!=='archived');
    const effEnd=d.frequency==='once'?'':(domainValidDate(d.endDate)&&d.endDate>=d.plannedDate?d.endDate:domainShift(d.plannedDate||domainDate(),6));
    const dateSpan=d.frequency!=='once'&&effEnd?(d.plannedDate+'～'+effEnd):(d.plannedDate||'未排期');
    const freqOptions=type==='evaluate'?{once:'一次性'}:{once:'一次性',daily:'每日',weekdays:'工作日',weekly:'每周'};
    html+='<details class="node-creator-settings"'+(d.settingsOpen?' open':'')+'><summary>哪天做、需要留下什么 <span>'+escapeIslandText(dateSpan)+' · '+({once:'一次性',daily:'每日',weekdays:'工作日',weekly:'每周'}[d.frequency])+'</span></summary><div class="node-creator-settings-body"><div class="node-creator-field-grid">'+nodeCreatorField('plannedDate',d.frequency==='once'?'计划日期':'开始日期',d.plannedDate,{type:'date'})+nodeCreatorOptions('frequency','多久做一次',type==='evaluate'?'once':d.frequency,freqOptions,'onchange="handleNodeCreatorFrequencyChange()"')+'</div>'+(type!=='evaluate'&&d.frequency!=='once'?'<div class="node-creator-field-grid">'+nodeCreatorField('endDate','循环结束日期',effEnd,{type:'date'})+'<span class="growth-muted" style="align-self:end;font-size:12px;">项目起止时间会自动同步卡片日期</span></div>':'')+'<div class="node-creator-field-grid"><label class="node-creator-execution"><input type="checkbox" data-creator-field="isCheckinNode"'+(d.isCheckinNode?' checked':'')+'>放到今天要做的事</label>'+nodeCreatorOptions('evidenceType','打卡方式',d.evidenceType,{none:'无需附件',text:'文字说明',photo:'照片',video:'视频',audio:'音频',drawing:'画图'})+'</div><fieldset class="node-creator-dependencies" data-creator-dependencies><legend>需要先做完哪些事（选填）</legend>'+[...options,...d.dependencies.filter(id=>!options.some(n=>n.id===id)).map(id=>({id,title:getDomainNode(id)?.title||'已经移除的安排'}))].map(n=>'<label><input type="checkbox" data-creator-dependency value="'+escapeIslandText(n.id)+'"'+(d.dependencies.includes(n.id)?' checked':'')+'>'+escapeIslandText(n.title)+'</label>').join('')+'<p>没有先后顺序，就不用选。</p></fieldset></div></details>';
  }
  panel.dataset.nodeType=type;panel.setAttribute('aria-labelledby','node-creator-tab-'+type);panel.innerHTML=html;
  document.querySelectorAll('#modal-tertiary-add-node [data-creator-type]').forEach(tab=>{const active=tab.dataset.creatorType===type;tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1;});
  document.getElementById('node-creator-error').textContent='';
  document.getElementById('node-creator-hint').textContent=type==='text'?'文本便签仅供记录与阅读。':'规划标准将在执行时使用，做了以后再到打卡页记录结果。';
  document.querySelector('.node-creator-body').scrollTop=0;
}
function openNodeCreator(){
  const project=getDomainState().projects.find(p=>p.id===window.currentTertiaryProjId);
  if(!project){showIslandToast('请先选择项目再新增节点');return false;}
  const modal=document.getElementById('modal-tertiary-add-node');if(!modal)return false;
  if(nodeCreatorSession&&modal.classList.contains('open'))return true;
  nodeCreatorReturnFocus=document.activeElement;
  nodeCreatorSession={projectId:project.id,type:nodeCreatorPreferredType,drafts:{},busy:false};
  nodeCreatorSession.drafts[nodeCreatorPreferredType]=freshNodeCreatorDraft(nodeCreatorPreferredType,project);
  document.getElementById('node-creator-project').textContent=project.title+' · 先写下想做的事，再选择哪天做';
  document.getElementById('node-creator-submit').disabled=false;
  renderNodeCreatorCard();modal.style.display='flex';modal.classList.add('open','is-open');
  document.getElementById('node-creator-tab-'+nodeCreatorPreferredType).focus();return true;
}
function closeNodeCreator(){
  const modal=document.getElementById('modal-tertiary-add-node');if(modal){modal.style.display='none';modal.classList.remove('open','is-open');}
  nodeCreatorSession=null;
  if(nodeCreatorReturnFocus?.isConnected)nodeCreatorReturnFocus.focus({preventScroll:true});nodeCreatorReturnFocus=null;
}
function selectNodeCreatorType(type){
  if(!nodeCreatorSession||!nodeCreatorTypes.includes(type)||nodeCreatorSession.type===type)return;
  captureNodeCreatorDraft();const project=getDomainState().projects.find(p=>p.id===nodeCreatorSession.projectId);if(!project)return;
  nodeCreatorSession.type=type;nodeCreatorPreferredType=type;
  nodeCreatorSession.drafts[type]??=freshNodeCreatorDraft(type,project);renderNodeCreatorCard();
}
function addNodeCreatorRow(){
  if(!nodeCreatorSession)return;captureNodeCreatorDraft();
  const key={goal:'metrics',evaluate:'metrics',habit:'checklist',review:'improvementList',custom:'customFieldsSchema'}[nodeCreatorSession.type];if(!key)return;
  const expanded=document.querySelector('.node-creator-settings')?.open;
  nodeCreatorSession.drafts[nodeCreatorSession.type][key].push(nodeCreatorRow(key));renderNodeCreatorCard();
  if(expanded)document.querySelector('.node-creator-settings').open=true;
  const last=document.querySelector('[data-creator-list]')?.lastElementChild;last?.querySelector('input')?.focus();
}
function removeNodeCreatorRow(index){
  if(!nodeCreatorSession)return;captureNodeCreatorDraft();const key={goal:'metrics',evaluate:'metrics',habit:'checklist',review:'improvementList',custom:'customFieldsSchema'}[nodeCreatorSession.type];if(!key)return;
  nodeCreatorSession.drafts[nodeCreatorSession.type][key].splice(index,1);renderNodeCreatorCard();document.querySelector('.node-creator-add-row')?.focus();
}
function submitNodeCreator(continueAdding=false){
  const session=nodeCreatorSession;if(!session||session.busy)return false;captureNodeCreatorDraft();
  const d=session.drafts[session.type],project=getDomainState().projects.find(p=>p.id===session.projectId),fail=(text,selector)=>{document.getElementById('node-creator-error').textContent=text;const field=document.querySelector(selector||'[data-creator-field="title"]');if(field?.closest('details'))field.closest('details').open=true;field?.focus();return false;};
  if(!project||window.currentTertiaryProjId!==project.id)return fail('项目已切换，请关闭后重新新增节点。');
  if(d.title.trim().length<2||d.title.trim().length>30)return fail('这件事叫什么？须为 2～30 字。');
  if(!domainValidDate(d.plannedDate))return fail('请选择有效的计划日期。','[data-creator-field="plannedDate"]');
  if(d.frequency!=='once'){
    const effEnd=d.endDate||domainShift(d.plannedDate,6);
    if(!domainValidDate(effEnd)||effEnd<d.plannedDate)return fail('循环结束日期不能早于开始日期。','[data-creator-field="endDate"]');
    d.endDate=effEnd;
  }
  if(session.type==='drill'&&(!Number.isFinite(Number(d.plannedMinutes))||Number(d.plannedMinutes)<0||Number(d.plannedMinutes)>120))return fail('专注时长须为 0～120 分钟。','[data-creator-field="plannedMinutes"]');
  const inheritGoalMetrics=session.type==='evaluate'&&Boolean(d.targetGoalId);
  if(inheritGoalMetrics)d.metrics=[];
  if(['goal','evaluate'].includes(session.type)){
    const error=prepareIndicatorMetrics(d.metrics);
    if(error)return fail(error,'[data-creator-list] input');
    if(d.metrics.some(m=>!!m.name.trim()!==!!m.targetValue.trim()))return fail('请为指标同时填写名称和目标标准。','[data-creator-list] input');
  }
  const allowed=new Set((getDomainState().nodesByProject[project.id]||[]).filter(n=>n.isCheckinNode&&n.status!=='archived').map(n=>n.id));
  if(d.dependencies.some(id=>!allowed.has(id)))return fail('前置节点已变化，请重新选择。');
  const config={id:d.id,title:d.title.trim(),nodeType:session.type,plannedDate:d.plannedDate,endDate:d.frequency!=='once'?(d.endDate||domainShift(d.plannedDate,6)):'',frequency:d.frequency,isCheckinNode:d.isCheckinNode,dependencies:d.dependencies,cardPayload:{description:d.description,plannedMinutes:session.type==='drill'?Number(d.plannedMinutes):0,evidenceType:d.evidenceType,acceptanceCriteria:d.acceptanceCriteria,targetDeadline:d.targetDeadline||null,targetGoalId:session.type==='evaluate'?(d.targetGoalId||''):'',textContent:d.textContent,metrics:d.metrics.filter(m=>m.name.trim()).map(m=>({...m,name:m.name.trim(),targetValue:m.targetValue.trim()})),checklist:d.checklist.filter(i=>i.title.trim()),improvementList:d.improvementList.filter(i=>i.actionItem.trim()),customFieldsSchema:d.customFieldsSchema.filter(f=>f.label.trim())}};
  if(session.type==='evaluate')config.cardPayload.inheritGoalMetrics=inheritGoalMetrics;
  session.busy=true;document.getElementById('node-creator-submit').disabled=true;
  const card=createTertiaryCustomPlanningCard(config);
  if(!card){session.busy=false;document.getElementById('node-creator-submit').disabled=false;return fail('节点未能创建，请重试。');}
  if(continueAdding){session.drafts[session.type]=instantiateNodePlan(reusableNodePlan(session.type,d),project,d);session.busy=false;document.getElementById('node-creator-submit').disabled=false;renderNodeCreatorCard();document.querySelector('[data-creator-field="title"]')?.focus();}
  else closeNodeCreator();selectPlanningNode(card);
  const stage=document.getElementById('tertiary-canvas-stage'),v=readMindmapViewport();
  if(stage)writeMindmapViewport({x:stage.clientWidth/2-(parseFloat(card.style.left)+card.offsetWidth/2)*v.zoom,y:Math.max(30,(stage.clientHeight-card.offsetHeight*v.zoom)/2)-parseFloat(card.style.top)*v.zoom,zoom:v.zoom});
  showIslandToast('已添加节点《'+config.title+'》');return true;
}
function handleNodeCreatorKeydown(event){
  if(event.isComposing)return;
  event.stopPropagation();
  if(event.key==='Escape'){event.preventDefault();event.stopPropagation();closeNodeCreator();return;}
  const modal=document.getElementById('modal-tertiary-add-node'),tab=event.target.closest?.('[data-creator-type]');
  if(tab&&['ArrowLeft','ArrowRight','Home','End'].includes(event.key)){
    const len=nodeCreatorTypes.length;
    event.preventDefault();const i=nodeCreatorTypes.indexOf(tab.dataset.creatorType),next=event.key==='Home'?0:event.key==='End'?len-1:(i+(event.key==='ArrowRight'?1:len-1))%len;
    selectNodeCreatorType(nodeCreatorTypes[next]);document.getElementById('node-creator-tab-'+nodeCreatorTypes[next]).focus();return;
  }
  if(event.key==='Tab'){
    const controls=Array.from(modal.querySelectorAll('button,input,textarea,select,[tabindex]')).filter(e=>!e.disabled&&e.tabIndex>=0&&e.getClientRects().length),first=controls[0],last=controls.at(-1);
    if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}
    else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}
  }
}
