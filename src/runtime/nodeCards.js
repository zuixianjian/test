// Type-specific planning cards. All controls write through the existing domain transactions.
function isNodeCheckinLocked(node){
  if(!node||node.nodeType==='text')return false;
  if(node.frequency!=='once'&&!['goal','evaluate'].includes(node.nodeType))return false;
  return (getDomainState().records||[]).some(r=>r.nodeId===node.id&&r.validated);
}
function planningCardAction(code){return escapeIslandText(code);}
let planningTitleLastTap=null,planningTitleTouchToggle=null;
function cancelPlanningTitleTap(){planningTitleLastTap=null;}
function handlePlanningTitleTap(id,event,target){
  if(!['touch','pen'].includes(event.pointerType)||!target.closest('.work-node-title'))return;
  const now=performance.now(),last=planningTitleLastTap;
  if(last&&last.id===id&&last.type===event.pointerType&&now-last.at<=360&&Math.hypot(event.clientX-last.x,event.clientY-last.y)<=24){
    planningTitleLastTap=null;planningTitleTouchToggle={id,at:now};
    event.preventDefault();toggleTertiaryCardMinimize(id,event);
  }else planningTitleLastTap={id,type:event.pointerType,at:now,x:event.clientX,y:event.clientY};
}
function handlePlanningTitleDoubleClick(id,event){
  event.preventDefault();event.stopPropagation();
  // A touch double tap can also synthesize dblclick; apply the gesture only once.
  if(planningTitleTouchToggle?.id===id&&performance.now()-planningTitleTouchToggle.at<700)return;
  cancelPlanningTitleTap();toggleTertiaryCardMinimize(id,event);
}
function handlePlanningTitleKeydown(id,event){
  if(!['Enter',' '].includes(event.key))return;
  event.preventDefault();event.stopPropagation();
  if(!event.repeat){cancelPlanningTitleTap();toggleTertiaryCardMinimize(id,event);}
}
function planningCardTitle(node){
  const expanded=!getDomainState().navigation?.projects?.[node.projectId]?.collapsedNodeIds?.includes(node.id);
  return '<span class="work-node-title" role="button" tabindex="0" aria-expanded="'+expanded+'" title="双击标题折叠或展开；拖动标题移动卡片" ondblclick="'+planningCardAction('handlePlanningTitleDoubleClick('+JSON.stringify(node.id)+',event)')+'" onkeydown="'+planningCardAction('handlePlanningTitleKeydown('+JSON.stringify(node.id)+',event)')+'">'+escapeIslandText(node.title)+'</span>';
}
function planningCardInput(node,key,value,type='text',extra='',locked=false){
  return '<input data-node-field="'+key+'" type="'+type+'" value="'+escapeIslandText(value??'')+'" '+extra+(locked?' disabled':'')+' onchange="'+planningCardAction('updateDomainNode('+JSON.stringify(node.id)+','+JSON.stringify(key)+',this.value)')+'">';
}
function planningCardArea(node,key,value,placeholder,locked=false){
  return '<textarea data-node-field="'+key+'" rows="2" placeholder="'+escapeIslandText(placeholder||'')+'"'+(locked?' disabled':'')+' onchange="'+planningCardAction('updateDomainNode('+JSON.stringify(node.id)+','+JSON.stringify(key)+',this.value)')+'">'+escapeIslandText(value||'')+'</textarea>';
}
function planningCardListButton(node,key,label,locked=false){return locked?'<span class="node-checkin-lock-mini">🔒 已锁定</span>':'<button type="button" class="node-section-edit" onclick="'+planningCardAction('editDomainList('+JSON.stringify(node.id)+','+JSON.stringify(key)+')')+'">'+label+'</button>';}
function planningCardSection(title,content,action='',className=''){
  return '<section class="node-card-section '+className+'"><div class="node-section-heading"><span>'+title+'</span>'+action+'</div>'+content+'</section>';
}
function planningCardCheckinLedger(node,records){
  if(!records.length)return '';
  const sorted=[...records].sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))||String(b.completedAt||'').localeCompare(String(a.completedAt||'')));
  const rows=sorted.slice(0,3).map(r=>{
    const bits=[];
    if(Number(r.focusSeconds)>0)bits.push('⏱ '+Math.max(1,Math.floor(r.focusSeconds/60))+'分');
    if(r.metrics?.length)bits.push(r.metrics.map(m=>m.name+':'+m.actual).join(' '));
    if(r.reflection)bits.push(String(r.reflection).slice(0,36)+(String(r.reflection).length>36?'…':''));
    const isUnmet=r.validated&&(r.goalAchieved===false||r.outcome==='unmet');
    return '<button type="button" class="node-checkin-row" onclick="'+planningCardAction('openDomainRecord('+JSON.stringify(r.id)+')')+'" title="点击查看这条只读打卡档案">'
      +'<span class="node-checkin-row-top"><strong>'+escapeIslandText(r.date)+'</strong><span class="node-checkin-tag '+(r.validated&&!isUnmet?'is-passed':'is-attempt')+'">'+(isUnmet?'📋 未达成':r.validated?'✓ 已打卡':'尝试')+'</span></span>'
      +(bits.length?'<span class="node-checkin-row-meta">'+escapeIslandText(bits.join(' · '))+'</span>':'')
      +'</button>';
  }).join('');
  const more=sorted.length>3?'<button type="button" class="node-checkin-more" onclick="'+planningCardAction('openProjectCheckinRecords('+JSON.stringify(node.id)+')')+'">查看本节点全部 '+sorted.length+' 条记录 →</button>':'';
  return '<section class="node-card-section node-checkin-ledger" aria-label="已打卡数据只读区">'
    +'<div class="node-section-heading"><span>🔒 已打卡数据（不可更改）</span><span class="node-checkin-count">'+sorted.length+' 条</span></div>'
    +rows+more+'</section>';
}
function planningCardSettings(node,locked=false,recordsCount=0){
  const p=node.cardPayload,frequencyNames={once:'一次性',daily:'每日',weekdays:'工作日',weekly:'每周'},evidenceNames={none:'无需附件',text:'文字说明',photo:'照片',video:'视频',audio:'音频',drawing:'画图'};
  const dis=locked?' disabled':'';
  const proj=getDomainState().projects.find(pr=>pr.id===node.projectId);
  const effEnd=node.frequency==='once'?'':domainNodeEndDate(node,proj);
  let fields=(locked?'<p class="node-lock-notice">🔒 该一次性节点已完成打卡，所有规划参数与打卡记录均已锁定，不可更改。</p>':(recordsCount?'<p class="node-lock-notice">🔒 历史 '+recordsCount+' 条已打卡记录已永久锁定，下方修改仅影响未来未执行日期。</p>':''))
    +'<label>节点名称'+planningCardInput(node,'title',node.title,'text','maxlength="30"',locked)+'</label>';
  if(node.nodeType!=='text'){
    const freqOpts=node.nodeType==='evaluate'?{once:'一次性'}:frequencyNames;
    fields+='<div class="node-setting-grid"><label>'+(node.frequency==='once'?'计划日期':'开始日期')+planningCardInput(node,'plannedDate',node.plannedDate,'date','',locked)+'</label><label>执行频次<select data-node-field="frequency"'+(locked||node.nodeType==='evaluate'?' disabled':'')+' onchange="'+planningCardAction('updateDomainNode('+JSON.stringify(node.id)+',"frequency",this.value)')+'">'+Object.entries(freqOpts).map(([key,name])=>'<option value="'+key+'"'+(key===node.frequency?' selected':'')+'>'+name+'</option>').join('')+'</select></label></div>';
    if(node.frequency!=='once'){
      fields+='<div class="node-setting-grid"><label>循环结束日期'+planningCardInput(node,'endDate',effEnd,'date','',locked)+'</label><small style="align-self:end;color:#78644d;">项目起止时间会自动同步卡片日期</small></div>';
    }
    fields+='<div class="node-setting-grid"><label class="node-execution-switch"><input data-node-field="isCheckinNode" type="checkbox"'+(node.isCheckinNode?' checked':'')+dis+' onchange="'+planningCardAction('updateDomainNode('+JSON.stringify(node.id)+',"isCheckinNode",this.checked)')+'"><span>加入执行任务</span></label><label>打卡方式<select data-node-field="evidenceType"'+dis+' onchange="'+planningCardAction('updateDomainNode('+JSON.stringify(node.id)+',"evidenceType",this.value)')+'">'+Object.entries(evidenceNames).map(([key,name])=>'<option value="'+key+'"'+(key===p.evidenceType?' selected':'')+'>'+name+'</option>').join('')+'</select></label></div>';
    const options=(getDomainState().nodesByProject[node.projectId]||[]).filter(n=>n.id!==node.id&&n.isCheckinNode);
    fields+='<label>前置节点<select data-node-field="dependencies" multiple size="'+Math.min(3,Math.max(2,options.length))+'"'+dis+' onchange="'+planningCardAction('updateDomainDependencies('+JSON.stringify(node.id)+',this)')+'">'+options.map(n=>'<option value="'+escapeIslandText(n.id)+'"'+(node.dependencies.includes(n.id)?' selected':'')+'>'+escapeIslandText(n.title)+'</option>').join('')+'</select><small>'+(options.length?'可多选；前置完成后才解锁执行。':'当前没有其他可执行节点。')+'</small></label>';
  }
  const startShort=node.plannedDate?node.plannedDate.slice(5).replace('-','/'):'未排期';
  const endShort=effEnd?effEnd.slice(5).replace('-','/'):'';
  const dateSummary=node.frequency!=='once'&&endShort?(startShort+'～'+endShort):startShort;
  const summary=node.nodeType==='text'?'便签设置':locked?'🔒 规划参数（已锁定）':'计划与交付要求',meta=node.nodeType==='text'?'编辑名称':(dateSummary+' · '+(frequencyNames[node.frequency]||'一次性'));
  return '<details class="node-plan-settings"><summary><span>'+summary+'</span><span class="node-setting-summary">'+escapeIslandText(meta)+'</span></summary><div class="node-settings-content">'+fields+'</div></details>';
}
function editPlanningCardTitle(id,event){event?.stopPropagation();const node=getDomainNode(id);if(isNodeCheckinLocked(node)){showIslandToast('该节点已完成打卡，已打卡数据不可更改。');return;}const card=document.getElementById(id),settings=card?.querySelector('.node-plan-settings');if(!settings)return;settings.open=true;const input=settings.querySelector('[data-node-field="title"]');input?.focus({preventScroll:true});input?.scrollIntoView({block:'nearest'});input?.select();}
function refreshPlanningCardSummary(id){
  const node=getDomainNode(id),card=document.getElementById(id);if(!node||!card?.classList.contains('domain-node-card'))return;
  const fresh=document.createElement('template');fresh.innerHTML=renderPlanningNodeCard(node);
  for(const selector of ['.work-node-title','.node-card-status','.node-setting-summary','.node-proof-note strong','.node-footer-chip']){
    const target=card.querySelector(selector),source=fresh.content.querySelector(selector);if(target&&source)target.textContent=source.textContent;
  }
  card.dataset.label=node.title;
}
function renderPlanningNodeCard(node,deleteProtection){
  const p=node.cardPayload,type=node.nodeType,legacy=type==='review'?'reflection':type;
  const captions={goal:['🎯','目标分解','设定目标 · 量化标准'],drill:['⚡','攻坚实训','聚焦难点 · 专项练习'],habit:['🌿','习惯践行','守住日常 · 逐项落实'],evaluate:['🏁','目标评估','对照目标 · 判定达成'],review:['📝','评估复盘','回看过程 · 形成行动'],custom:['⚙️','自定义配置','自主定义 · 按需交付'],text:['📄','简单文本','记录想法 · 沉淀资料']},meta=captions[type]||captions.text;
  const records=getDomainState().records.filter(r=>r.nodeId===node.id),locked=isNodeCheckinLocked(node);
  const latestValidEval=type==='evaluate'?[...records].reverse().find(r=>r.validated):null;
  const evalUnmet=Boolean(latestValidEval&&(latestValidEval.goalAchieved===false||latestValidEval.outcome==='unmet'));
  const status=type==='text'?'已读 '+(node.readCount||0)+' 次':locked?(type==='evaluate'?(evalUnmet?'🔒 已评估 · 目标未达成':'🔒 已评估 · 目标已达成'):'🔒 已打卡锁定 ('+records.length+'次)'):records.length?'已打卡 '+records.length+' 次':type==='goal'&&!node.isCheckinNode?'目标设定':!node.isCheckinNode?'信息沉淀':'尚未执行';
  const descriptionLabels={goal:'目标说明',drill:'核心攻坚要领',habit:'践行初衷',evaluate:'评估说明',review:'复盘标的与说明',custom:'任务说明'},descriptionHints={goal:'想达成什么？怎样才算真正掌握？',drill:'写下练习要点、关键步骤或易错提醒…',habit:'为什么坚持？在哪个场景落实？',evaluate:'说明本次对照目标如何实测判定…',review:'明确本次要回看的过程与问题…',custom:'说明任务背景和交付要求…'};
  let body='',footer='';
  const early=earlyEvaluationButton(node.id);
  if(early)body+='<div class="node-early-action">'+early+'</div>';
  if(records.length)body+=planningCardCheckinLedger(node,records);
  if(type!=='text')body+=planningCardSection(descriptionLabels[type]||'规划说明',planningCardArea(node,'description',p.description,descriptionHints[type],locked),'','node-card-description');
  if(type==='goal'){
    const library=new Map(growthData().indicators.map(item=>[item.id,item]));
    const metrics=p.metrics.map(m=>{
      const definition=library.get(m.indicatorId);
      return '<div class="node-metric-row"><span>'+escapeIslandText(m.name)+(definition?'<small class="node-library-reference">'+escapeIslandText(indicatorCaption(definition))+'</small>':'')+'</span><strong>'+escapeIslandText(m.targetValue||'待设标准')+'</strong></div>';
    }).join('')||'<p class="node-card-empty">从指标库选用指标后，为这张卡填写目标值。</p>';
    const libraryButton='<button type="button" class="node-trend-action node-library-button" onclick="'+planningCardAction('openIndicatorLibrary('+JSON.stringify(node.id)+')')+'">维护指标库</button>';
    body+=planningCardSection('🎯 量化通关指标',metrics,'<div class="node-indicator-actions">'+libraryButton+planningIndicatorTrendButton(node)+planningCardListButton(node,'metrics','编辑指标',locked)+'</div>','node-card-metrics');
    body+=planningCardSection('📋 验收标准',planningCardArea(node,'acceptanceCriteria',p.acceptanceCriteria,'写明成果与验收方式…',locked),'','node-card-acceptance');
    const linkedEval=(getDomainState().nodesByProject[node.projectId]||[]).find(n=>n.nodeType==='evaluate'&&n.status!=='archived'&&resolveEvaluateGoalSource(n)?.id===node.id);
    footer=locked
      ? '<span>🔒 已验收锁定 · 不可更改</span><button type="button" class="node-secondary-action" onclick="'+planningCardAction('openProjectCheckinRecords('+JSON.stringify(node.id)+')')+'">📋 查看记录</button>'
      : linkedEval
        ? '<span>由对应目标评估卡判定达成</span><button type="button" class="node-primary-action" onclick="'+planningCardAction('openGoalAcceptance('+JSON.stringify(linkedEval.id)+')')+'">🏁 前往目标评估</button>'
        : '<span>设定目标与实测验收</span><button type="button" class="node-primary-action" onclick="'+planningCardAction('openGoalAcceptance('+JSON.stringify(node.id)+')')+'">🎯 去目标判定</button>';
  }else if(type==='drill'){
    body+='<section class="node-focus-panel"><div><span class="node-focus-caption">⏱ 计划专注</span><div class="node-focus-value">'+planningCardInput(node,'plannedMinutes',p.plannedMinutes,'number','min="0" max="120" step="1" aria-label="计划专注分钟"',locked)+'<span>分钟</span></div></div><span class="node-focus-mark" aria-hidden="true">◷</span></section>';
    body+='<div class="node-proof-note"><span>📦 交付要求</span><strong>'+escapeIslandText({none:'完成规定练习',text:'执行时提交文字心得',photo:'执行时提交照片物证',video:'执行时提交视频物证',audio:'执行时提交音频物证',drawing:'执行时保存打卡画板'}[p.evidenceType]||'按要求提交物证')+'</strong></div>';
    footer=locked?'<span>🔒 已打卡完成 · 不可更改</span><button type="button" class="node-secondary-action" onclick="'+planningCardAction('openProjectCheckinRecords('+JSON.stringify(node.id)+')')+'">📋 查看记录</button>':'<span>在执行中心计时与交付</span><span class="node-footer-chip">专注 '+Number(p.plannedMinutes||0)+' 分钟</span>';
  }else if(type==='habit'){
    const list=p.checklist.map((item,i)=>'<li><span class="node-list-marker" aria-hidden="true">□</span><span>'+escapeIslandText(item.title)+'</span>'+(item.required?'<small>必需</small>':'')+'</li>').join('');
    body+=planningCardSection('🛡 防守清单','<ul class="node-checklist">'+list+'</ul>'+(!list?'<p class="node-card-empty">定义每天要落实的具体动作。</p>':''),planningCardListButton(node,'checklist','编辑清单',locked));
    footer=locked?'<span>🔒 已打卡完成 · 不可更改</span><button type="button" class="node-secondary-action" onclick="'+planningCardAction('openProjectCheckinRecords('+JSON.stringify(node.id)+')')+'">📋 查看记录</button>':'<span>执行时逐项核验</span><span class="node-footer-chip">'+p.checklist.length+' 项行动</span>';
  }else if(type==='evaluate'){
    const projGoals=(getDomainState().nodesByProject[node.projectId]||[]).filter(n=>n.nodeType==='goal'&&n.status!=='archived');
    const linkedGoal=resolveEvaluateGoalSource(node);
    const effectiveMetrics=linkedGoal&&(p.inheritGoalMetrics||!p.metrics?.length)?linkedGoal.cardPayload.metrics:(p.metrics||[]);
    const legacyAuto=!p.targetGoalId&&p.inheritGoalMetrics===undefined;
    const goalSelect='<select data-node-field="targetGoalId"'+(locked?' disabled':'')+' onchange="'+planningCardAction('updateDomainNode('+JSON.stringify(node.id)+',"targetGoalId",this.value);renderDomainCanvas('+JSON.stringify(node.projectId)+')')+'">'+
      (legacyAuto?'<option value="" selected disabled>沿用原有项目目标</option>':'')+
      '<option value="">自己填写指标</option>'+projGoals.map(g=>'<option value="'+escapeIslandText(g.id)+'"'+(p.targetGoalId===g.id?' selected':'')+'>🎯 '+escapeIslandText(g.title)+'</option>').join('')+'</select>';
    body+=planningCardSection('🎯 对应目标卡片',projGoals.length?goalSelect:'<p class="node-card-empty">项目里还没有目标卡片，可先创建「🎯 目标分解」或直接在下方维护指标。</p>','','node-card-goal-link');
    const metrics=effectiveMetrics.map(m=>'<div class="node-metric-row"><span>'+escapeIslandText(m.name)+'</span><strong>'+escapeIslandText(m.targetValue||'待设标准')+'</strong></div>').join('')||'<p class="node-card-empty">请先在左侧目标卡片或下方维护量化指标。</p>';
    const inherited=effectiveMetrics===linkedGoal?.cardPayload?.metrics;
    const edit=p.inheritGoalMetrics&&linkedGoal?'':planningCardListButton(node,'metrics','独立指标',locked);
    body+=planningCardSection('🏁 待评估指标'+(inherited?'（同步自目标）':''),metrics,'<div class="node-indicator-actions">'+planningIndicatorTrendButton(node)+edit+'</div>','node-card-metrics');
    const alreadyArchived=Boolean(node.achievementId&&window.ACHIEVEMENT_STATE?.cultivationItems?.some(a=>a.id===node.achievementId));
    footer=locked
      ? '<span>'+(evalUnmet?'🔒 评估结论：目标未达成':'🔒 评估结论：目标已达成')+'</span><div class="node-footer-actions">'+(!evalUnmet?'<button type="button" class="node-primary-action" onclick="'+planningCardAction('depositGoalToAchievement('+JSON.stringify(node.id)+',event)')+'">'+(alreadyArchived?'🏆 已沉淀 · 查看':'🏆 沉淀到成就馆')+'</button>':'')+'<button type="button" class="node-secondary-action" onclick="'+planningCardAction('openProjectCheckinRecords('+JSON.stringify(node.id)+')')+'">📋 查看记录</button></div>'
      : '<span>对照目标与实绩判定达成</span><button type="button" class="node-primary-action" onclick="'+planningCardAction('openGoalAcceptance('+JSON.stringify(node.id)+')')+'">🏁 开始目标评估</button>';
  }else if(type==='review'){
    const {record,target}=reviewFollowupSource(node);
    const applied=new Set(target?.cardPayload.derivedFrom?.actionIds||[]);
    const status=item=>item.isChecked===false?'未选择':applied.has(item.id)?'已纳入目标':'待纳入目标';
    const list=p.improvementList.map((item,i)=>'<li><span class="node-list-marker">'+(i+1)+'</span><span>'+escapeIslandText(item.actionItem)+'</span><small>'+(record?(item.isChecked===false?'未选择':'原计划'):status(item))+'</small></li>').join('');
    body+=planningCardSection('🚀 提升行动','<ol class="node-improvements">'+list+'</ol>'+(!list?'<p class="node-card-empty">把复盘结论变成下一次的具体行动。</p>':''),planningCardListButton(node,'improvementList','编辑行动',locked));
    if(record){
      const execList=(record.improvementList||[]).filter(i=>i.actionItem?.trim()).map((item,i)=>
        '<li><span class="node-list-marker">'+(i+1)+'</span><span>'+escapeIslandText(item.actionItem)+'</span><small>'+status(item)+'</small></li>').join('');
      if(execList)body+=planningCardSection('✨ 复盘已产出的提升行动','<ol class="node-improvements">'+execList+'</ol>','<span class="node-checkin-lock-mini">来自实测复盘</span>');
    }
    footer='<span>'+(locked?'🔒 已复盘锁定 · 可沉淀与派生':'复盘沉淀与后续规划')+'</span><div class="node-footer-actions"><button type="button" class="node-secondary-action" onclick="'+planningCardAction('openPrincipleFromReviewNode('+JSON.stringify(node.id)+',event)')+'">📜 沉淀到行为规范</button><button type="button" class="node-primary-action" onclick="'+planningCardAction('deriveNodesFromReflectionCard('+JSON.stringify(node.id)+',event)')+'">'+(target?'查看下一阶段目标':'🌱 派生下一阶段目标')+'</button></div>';
  }else if(type==='custom'){
    const names={text:'文字',number:'数字',boolean:'是 / 否',date:'日期'},list=p.customFieldsSchema.map(field=>'<div class="node-custom-field"><span>'+escapeIslandText(field.label)+'</span><span class="node-field-kind">'+escapeIslandText(names[field.type]||field.type)+(field.required?' · 必填':' · 选填')+'</span></div>').join('');
    body+=planningCardSection('📋 自定义字段',list||'<p class="node-card-empty">添加需要填报的项目与字段类型。</p>',planningCardListButton(node,'customFieldsSchema','维护字段',locked));
    footer=locked?'<span>🔒 已打卡完成 · 不可更改</span><button type="button" class="node-secondary-action" onclick="'+planningCardAction('openProjectCheckinRecords('+JSON.stringify(node.id)+')')+'">📋 查看记录</button>':'<span>执行时填写实际结果</span><span class="node-footer-chip">'+p.customFieldsSchema.length+' 个字段</span>';
  }else{
    body+='<div class="node-text-paper">'+planningCardArea(node,'textContent',p.textContent,'写下想法、资料或 Markdown 正文…')+growthReadOnlyMedia(p.resourceMedia)+'</div>';
    footer='<span>资料与想法 · 不计入履约</span><span class="node-footer-chip">规划便签</span>';
  }
  body+=planningCardSettings(node,locked,records.length);
  return '<article class="a-my-island-work-node-card tertiary-card tertiary-'+legacy+'-card domain-node-card'+(locked?' is-checkin-locked':'')+(getDomainState().navigation?.projects?.[node.projectId]?.collapsedNodeIds?.includes(node.id)?' is-minimized':'')+'" id="'+escapeIslandText(node.id)+'" data-domain-node="true" data-node-type="'+type+'" data-checkin-locked="'+locked+'" data-label="'+escapeIslandText(node.title)+'" data-group-id="'+escapeIslandText(node.groupId||'')+'" data-group-root="'+escapeIslandText(node.groupRoot||'')+'" style="position:absolute;left:'+Number(node.canvasPosition?.x||80)+'px;top:'+Number(node.canvasPosition?.y||90)+'px;width:340px;"><header class="work-node-card-header" title="拖动标题栏移动；双击折叠或展开"><div class="node-card-kicker"><span class="work-node-badge">'+meta[0]+' '+meta[1]+'</span><span class="node-card-status" id="status-text-'+escapeIslandText(node.id)+'">'+status+'</span><button type="button" class="modal-3d-btn parchment planning-node-delete"'+(deleteProtection?' disabled title="'+planningNodeDeleteMessage(deleteProtection)+'"':'')+' aria-label="删除节点《'+escapeIslandText(node.title)+'》" onpointerdown="event.stopPropagation()" ondblclick="event.stopPropagation()" onclick="'+planningCardAction('openPlanningNodeDeletion('+JSON.stringify(node.id)+',event)')+'">删除</button></div><div class="node-card-title-row">'+planningCardTitle(node)+(locked?'<span class="node-title-locked" title="已完成打卡，节点不可编辑">🔒</span>':'<button type="button" class="node-title-edit" aria-label="编辑节点名称" onclick="'+planningCardAction('editPlanningCardTitle('+JSON.stringify(node.id)+',event)')+'">✎</button>')+'</div><p class="node-card-subtitle">'+meta[2]+'</p></header><div class="work-node-body domain-planning-body">'+body+'</div><footer class="node-card-footer">'+footer+'</footer><button type="button" class="work-card-connect-handle" data-card-id="'+escapeIslandText(node.id)+'" aria-label="从此节点连接路线" title="拖向目标节点，或点击选择连线起点" onclick="startOrFinishConnecting(this.dataset.cardId,event)">🔗</button></article>';
}
