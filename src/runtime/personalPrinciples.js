// Personal Behavior Code (个人行为规范):
// Categories: 《大学》八目 + 家风传递.
// Strict 2 sources (NO in-module creation entry):
//   1) Planning view module reflection/records (e.g. review card "沉淀到行为规范" & project summary)
//   2) Parent-child email agreement ("家风：" / "规范：" parent emails)
// Strict 2-stage lifecycle:
//   Every new norm enters Probation (考察期) first, and enters Formal Directory (正式行为规范目录) ONLY after real practice verification.
let principleEditorSession=null,principleActionSession=null,principleListView='formal',principleListPage=0,principleDetailSession=null;
let principleStepFilter='all',principleOriginFilter='all',principleModuleSession=null;
const principleStepKeys=Object.keys(principleSteps);
const principlePavilionDefaultStep={study:'gewu',dojo:'xiushen',cognition:'zhizhi',cultivation:'chengyi'};

function principleButton(label,action,secondary=true){return moduleManagementAction(label,action,secondary);}
function principleDialog(id,title,content){const modal=moduleManagementDialog(id,title,content);modal.classList.add('principle-dialog');modal.querySelector('.wb-icon').textContent='📜';return modal;}
function principleItem(id){return growthData().principles.find(p=>p.id===id);}

function principleAllSources(){
  return currentHistoryEntries().filter(e=>e.kind!=='principle');
}

function principleOriginBadgeHtml(item){
  const key=item.formationOrigin==='parent_email'?'parent_email':'module_summary';
  const origin=principleOriginMeta[key]||principleOriginMeta.module_summary;
  const pav=item.sourcePavilion&&PAVILION_META[item.sourcePavilion];
  const label=key==='module_summary'&&pav?(pav.icon+' '+pav.name+'沉淀'):(origin.icon+' '+origin.short);
  return '<span class="principle-origin-pill is-'+escapeIslandText(key)+'">'+escapeIslandText(label)+'</span>';
}

function principleStageBadgeHtml(item,old=false){
  if(old)return '<span class="principle-stamp">历史版本</span>';
  if(item.archived)return '<span class="principle-stamp is-archived">已收起</span>';
  if(principleStage(item)==='formal')return '<span class="principle-stamp is-formal">📜 正式规范 ✓</span>';
  const count=principlePracticeRecords(getDomainState(),item).length;
  return '<span class="principle-stamp is-probation">🔍 考察期'+(count?' · 已实践 '+count+' 次，可转正':' · 待实践验证')+'</span>';
}

function principleReferenceHtml(ref){
  const exists=principleAllSources().some(e=>e.kind===ref.kind&&e.id===ref.id);
  const pav=ref.pavilionId&&PAVILION_META[ref.pavilionId];
  return '<article class="principle-source"><small>'+escapeIslandText(ref.date+' · '+(historyKindNames[ref.kind]||ref.kind)+(pav?' · '+pav.icon+' '+pav.name:''))+'</small><p>'+escapeIslandText(ref.title||'当时的来源')+'</p>'+(exists?principleButton('查看来源','openManagedHistoryItem('+JSON.stringify(ref.kind+':'+ref.id)+')'):'<p class="growth-muted">来源当前不可用，保留当时的名称与关联。</p>')+'</article>';
}

function principleFilteredItems(){
  return (growthData().principles||[]).filter(p=>{
    if(principleListView==='archived'){if(!p.archived)return false;}
    else if(principleListView==='probation'){if(p.archived||principleStage(p)!=='probation')return false;}
    else {if(p.archived||principleStage(p)!=='formal')return false;}
    if(principleOriginFilter!=='all'){
      const normalized=p.formationOrigin==='parent_email'?'parent_email':'module_summary';
      if(normalized!==principleOriginFilter)return false;
    }
    return true;
  });
}

function principlePlanningPavilions(){
  const core=['study','dojo','cognition','cultivation'];
  const custom=Object.keys(PAVILION_META).filter(k=>k.startsWith('custom-')&&!PAVILION_META[k]?.deleted);
  return [...core,...custom].map(id=>({id,meta:PAVILION_META[id]||{name:id,icon:'🧭'}}));
}

function principleIncomingMailProposals(){
  if(typeof familyMailboxState!=='function')return [];
  const box=familyMailboxState();
  return (box.messages||[]).filter(m=>m&&m.direction==='inbound'&&m.isPrincipleProposal&&!m.adoptedForPrincipleId);
}

renderTreeSpecializedWorkspace=function(){
  return '<section id="principles-workspace" class="principles-workspace">'
    +'<header class="principles-book-hero">'
    +'  <div class="principles-book-hero-copy">'
    +'    <div class="principles-book-eyebrow"><span>📜 个人行为规范</span><span class="principles-vermilion-seal">八目归宗 · 家风传承</span></div>'
    +'    <h2>我的行为规范法典</h2>'
    +'    <p>本模块不直接凭空新建，只收录两类真实来源：<strong>① 规划模块复盘/经历沉淀</strong>、<strong>② 家长邮件共同约定</strong>。每条规范初次进入均为<strong>考察期</strong>，通过实践验证后方可转入<strong>正式行为规范目录</strong>。</p>'
    +'  </div>'
    +'  <div class="principles-book-hero-actions">'
    +     principleButton('🔄 收取家长规范邮件','syncFamilyMailboxInbox({refreshPrinciples:true})',true)
    +'  </div>'
    +'</header>'
    +'<div id="principles-incoming-mail"></div>'
    +'<div id="principles-stage-bar" class="principles-stage-bar" role="tablist" aria-label="行为规范目录状态"></div>'
    +'<div id="principles-origin-strip" class="principles-origin-strip" role="group" aria-label="按形成来源筛选"></div>'
    +'<nav id="daxue-eight-tabs" class="principles-eight-tabs" aria-label="分类维度导航"></nav>'
    +'<div id="principle-list"></div>'
    +'<div id="principle-pages" class="batch-pagination"></div>'
    +'<details class="principle-classic-fold" style="margin-top:16px;"><summary>📖 如何获得新的行为规范与家风？（仅两类来源 · 先考察后转正）</summary>'
    +'  <p class="growth-muted">1. <strong>规划视图模块沉淀</strong>：进入任意场馆项目的脑图，在 <strong>📝 评估复盘</strong> 卡片上点「📜 沉淀到行为规范」（或项目结业/执行记录详情中归纳）。<br>'
    +'  2. <strong>家长邮件约定</strong>：家长通过邮箱给孩子发信，主题以 <code>家风：</code> 或 <code>规范：</code> 开头（例如 <code>家风：诚实守信、答应了就做到</code>），孩子收取邮件达成约定后自动进入考察期。<br>'
    +'  3. <strong>考察期 → 正式目录</strong>：在考察期规范详情页点击「🧪 安排考察实践」并完成至少 1 次真实实践打卡后，点「✅ 通过实践验证 · 转入正式目录」即可收入正式行为规范目录。</p>'
    +'</details>'
    +'<footer class="principles-footer-bar">'
    +   principleButton('🔍 《大学》三纲八目与家风导读','openPrincipleClassicsGuide()',true)
    +'</footer>'
    +'</section>';
};

function setPrincipleView(view){principleListView=['formal','probation','archived'].includes(view)?view:'formal';principleListPage=0;refreshPrincipleList();}
function setPrinciplePage(delta){principleListPage+=delta;refreshPrincipleList();}
function setPrincipleStepFilter(step){principleStepFilter=step==='all'||principleSteps[step]?step:'all';principleListPage=0;refreshPrincipleList();}
function setPrincipleOriginFilter(origin){principleOriginFilter=origin==='all'||principleOriginMeta[origin]?origin:'all';principleListPage=0;refreshPrincipleList();}

function principleRenderIncomingProposals(){
  const host=document.getElementById('principles-incoming-mail');if(!host)return;
  const proposals=principleIncomingMailProposals();
  if(!proposals.length){host.innerHTML='';return;}
  host.innerHTML='<section class="principles-incoming-banner"><h3>📩 收到爸爸妈妈发来的行为规范 / 家风约定（'+proposals.length+' 封）</h3>'
    +proposals.map(m=>{
      const parsed=parsePrincipleProposalFromMail(m),step=principleSteps[parsed.step]||principleSteps.jiafeng;
      return '<article class="principle-incoming-card"><div class="principle-norm-top"><strong>'+step.icon+' '+escapeIslandText(parsed.title)+'</strong><span class="principle-origin-pill is-parent_email">📮 '+escapeIslandText(parsed.senderName)+' · 归入'+escapeIslandText(step.name)+'</span></div>'
        +'<p class="principle-norm-text">'+escapeIslandText(parsed.statement)+'</p>'
        +(parsed.reason?'<p class="growth-muted">家长寄语：'+escapeIslandText(parsed.reason)+'</p>':'')
        +'<div class="principles-toolbar">'+principleButton('🤝 同意约定 · 收进考察期','adoptPrincipleProposalFromMail('+JSON.stringify(m.id)+')',false)+'</div></article>';
    }).join('')+'</section>';
}

function principleRenderStageBar(){
  const bar=document.getElementById('principles-stage-bar');if(!bar)return;
  const all=growthData().principles||[];
  const formalCount=all.filter(p=>!p.archived&&principleStage(p)==='formal').length;
  const probationCount=all.filter(p=>!p.archived&&principleStage(p)==='probation').length;
  const archivedCount=all.filter(p=>!!p.archived).length;
  const tab=(key,label,count)=>'<button type="button" class="modal-3d-btn parchment principle-filter-chip" role="tab" aria-selected="'+(principleListView===key)+'" aria-pressed="'+(principleListView===key)+'" onclick="setPrincipleView('+escapeIslandText(JSON.stringify(key))+')">'+escapeIslandText(label)+' <strong>'+count+'</strong></button>';
  bar.innerHTML=tab('formal','📜 正式行为规范目录',formalCount)+tab('probation','🔍 考察期（待实践验证）',probationCount)+tab('archived','📦 已收起',archivedCount);
}

function principleRenderOriginStrip(){
  const strip=document.getElementById('principles-origin-strip');if(!strip)return;
  const all=growthData().principles||[];
  const pool=all.filter(p=>principleListView==='archived'?!!p.archived:(!p.archived&&principleStage(p)===principleListView));
  const countBy=key=>pool.filter(p=>(p.formationOrigin==='parent_email'?'parent_email':'module_summary')===key).length;
  const chip=(key,label,count)=>'<button type="button" class="modal-3d-btn parchment principle-filter-chip" aria-pressed="'+(principleOriginFilter===key)+'" onclick="setPrincipleOriginFilter('+escapeIslandText(JSON.stringify(key))+')">'+escapeIslandText(label)+' <strong>'+count+'</strong></button>';
  strip.innerHTML='<div class="principles-origin-chips">'
    +chip('all','📜 全部来源',pool.length)
    +chip('module_summary','🧭 规划模块沉淀',countBy('module_summary'))
    +chip('parent_email','📮 家长邮件约定',countBy('parent_email'))
    +'</div>';
}

function principleRenderEightTabs(items){
  const tabs=document.getElementById('daxue-eight-tabs');if(!tabs)return;
  const pill=(key,label,count)=>'<button type="button" class="modal-3d-btn parchment principle-eight-pill" aria-pressed="'+(principleStepFilter===key)+'" onclick="setPrincipleStepFilter('+escapeIslandText(JSON.stringify(key))+')">'+escapeIslandText(label)+(count?' <span class="principle-pill-count">'+count+'</span>':'')+'</button>';
  tabs.innerHTML=pill('all','📜 全部维度',items.length)+principleStepKeys.map(key=>{
    const s=principleSteps[key],count=items.filter(p=>p.step===key).length;
    return pill(key,s.icon+' '+s.order+'.'+s.name,count);
  }).join('');
}

function principleChineseOrdinal(n){
  const digits=['零','一','二','三','四','五','六','七','八','九'];
  if(!Number.isFinite(n)||n<=0)return String(n);
  if(n<10)return digits[n];
  if(n<20)return '十'+(n===10?'':digits[n%10]);
  if(n<100)return digits[Math.floor(n/10)]+'十'+(n%10?digits[n%10]:'');
  return String(n);
}

function principleClassicalPassageHtml(stepItems,emptyText,large=false){
  if(!stepItems.length)return '<div class="principle-classical-scroll is-empty'+(large?' is-folio':'')+'"><p class="principle-chapter-empty">'+escapeIslandText(emptyText)+'</p></div>';
  const entries=stepItems.map((p,idx)=>{
    const cleanTitle=String(p.title||'').trim();
    const hasStop=/[。！？；.!?]$/.test(cleanTitle);
    const isProbation=!p.archived&&principleStage(p)==='probation';
    const practiceCount=isProbation?principlePracticeRecords(getDomainState(),p).length:0;
    const seal=isProbation?(practiceCount>0?'<em class="principle-classic-seal is-ready">可转正</em>':'<em class="principle-classic-seal">考察</em>'):(p.archived?'<em class="principle-classic-seal is-archived">已收起</em>':'');
    return '<span role="button" tabindex="0" class="principle-classic-entry" data-principle-id="'+escapeIslandText(p.id)+'" onclick="openPersonalPrinciple('+escapeIslandText(JSON.stringify(p.id))+')" onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();this.click();}" title="点击查看《'+escapeIslandText(cleanTitle)+'》详细内容">'
      +'<span class="principle-classic-num">'+principleChineseOrdinal(idx+1)+'、</span>'
      +'<span class="principle-classic-title">'+escapeIslandText(cleanTitle)+'</span>'
      +(hasStop?'':'<span class="principle-classic-punct">。</span>')
      +seal
      +'</span>';
  }).join('<span class="principle-classic-sep" aria-hidden="true">　</span>');
  return '<div class="principle-classical-scroll'+(large?' is-folio':'')+'"><div class="principle-classical-passage" role="list">'+entries+'</div></div>';
}

function syncFamilyClausesIntoJiafeng(){
  const state=getDomainState(),family=state?.family,data=growthData();
  if(!family||!family.signedAt||!Array.isArray(family.clauses)||!family.clauses.length)return false;
  const actorMap={child:'孩子',guardian:'家长',together:'一起'};
  const activeClauseIds=new Set();
  const signedDate=domainValidDate((family.signedAt||'').slice(0,10))?(family.signedAt||'').slice(0,10):domainDate();
  let changed=false;
  for(const clause of family.clauses){
    if(!clause||!clause.id||!String(clause.text||'').trim())continue;
    activeClauseIds.add(clause.id);
    const actor=clause.actor||'child',actorLabel=actorMap[actor]||'孩子',cleanText=String(clause.text).trim();
    const title=(actorLabel+'：'+cleanText).slice(0,30);
    const statement=actorLabel+'共同约定：'+cleanText;
    const reason=(family.childName||'孩子')+'与'+(family.guardianNames||'家长')+'共同商定（第'+(family.version||1)+'版）';
    const existing=data.principles.find(p=>p.familyClauseId===clause.id);
    if(existing){
      if(existing.title!==title||existing.statement!==statement||existing.familyActor!==actor||existing.archived){
        existing.title=title;existing.statement=statement;existing.reason=reason;existing.familyActor=actor;existing.familyVersion=family.version||1;existing.archived=false;existing.updatedAt=family.signedAt||new Date().toISOString();changed=true;
      }
    }else{
      data.principles.push({
        id:domainId('principle'),revisionId:domainId('principle-rev'),step:'jiafeng',stage:'formal',
        formationOrigin:'parent_email',sourcePavilion:'',familyClauseId:clause.id,familyActor:actor,familyVersion:family.version||1,
        title,statement,reason,question:'',date:signedDate,verifiedAt:family.signedAt||new Date().toISOString(),verifiedRecordIds:[],
        sourceRefs:[],actionRefs:[],versions:[],archived:false,createdAt:family.signedAt||new Date().toISOString(),updatedAt:family.signedAt||new Date().toISOString()
      });
      changed=true;
    }
  }
  for(const p of data.principles){
    if(p.familyClauseId&&!activeClauseIds.has(p.familyClauseId)&&!p.archived){p.archived=true;changed=true;}
  }
  return changed;
}

function openJiafengMailNegotiation(){
  const state=getDomainState(),f=state.family||{};
  const jiafengItems=(growthData().principles||[]).filter(p=>!p.archived&&p.step==='jiafeng');
  const lines=jiafengItems.length
    ? jiafengItems.map((p,i)=>(i+1)+'. '+p.title+(p.statement&&p.statement!==p.title?' — '+p.statement:''))
    : (f.clauses||[]).map((c,i)=>(i+1)+'. '+({child:'孩子',guardian:'家长',together:'一起'}[c.actor]||'孩子')+'：'+c.text);
  return openShareItemByMail({
    category:'family',
    dialogTitle:'📮 给爸爸妈妈写信商量家风与家庭约定',
    subject:'想和爸爸妈妈商量我们的家风与家庭约定',
    body:'爸爸妈妈好！我想一起商量我们的家风与家庭约定：\n'+(lines.join('\n')||'（目前还没有约定条款）')+'\n\n我的想法是：'
  });
}

function principleJiafengUnifiedBarHtml(){
  const f=getDomainState().family||{};
  const repairs=(window.USER_PROFILE_STATE?.violationRecords||[]).length;
  const metaText=f.signedAt
    ? escapeIslandText((f.childName||'孩子')+' 与 '+(f.guardianNames||'家长')+' · 已共同确认第 '+(f.version||1)+' 版'+(repairs?' · '+repairs+' 次沟通修复记录':''))
    : '可通过家长邮件约定或现场一起商定家庭条款，共同遵守、共同修复。';
  return '<section class="principle-family-unified-bar">'
    +'<div class="principle-family-unified-info"><strong>🏮 家庭约定与家风共守</strong><span>'+metaText+'</span></div>'
    +'<div class="principles-toolbar">'
    +principleButton('✍️ 共同商定 / 修订条款','openFamilyProfile()',false)
    +principleButton('🤝 沟通与共同修复'+(repairs?' ('+repairs+')':''),'openFamilyPactModal()',true)
    +principleButton('📮 寄信商量','openJiafengMailNegotiation()',true)
    +(f.signedAt?principleButton('📥 导出约定','printFamilyPact()',true):'')
    +'</div></section>';
}

function refreshPrincipleList(){
  const list=document.getElementById('principle-list');if(!list)return;
  syncFamilyClausesIntoJiafeng();
  principleRenderIncomingProposals();
  principleRenderStageBar();
  const items=principleFilteredItems();
  principleRenderOriginStrip();
  principleRenderEightTabs(items);
  const pagesEl=document.getElementById('principle-pages');
  const probationWaiting=(growthData().principles||[]).filter(p=>!p.archived&&principleStage(p)==='probation').length;
  const stageHint=(principleListView==='formal'&&!items.length&&probationWaiting>0)
    ? '<div class="principle-probation-hint"><span>🔍 当前有 <strong>'+probationWaiting+'</strong> 条规范正在考察期等待实践验证，完成实践后即可转入正式目录。</span>'+principleButton('查看考察期规范','setPrincipleView(\'probation\')',true)+'</div>'
    : '';

  if(principleStepFilter==='all'){
    if(pagesEl)pagesEl.innerHTML='';
    list.innerHTML=stageHint+'<div class="principles-eight-grid">'+principleStepKeys.map(key=>{
      const s=principleSteps[key],stepItems=items.filter(p=>p.step===key);
      const emptyMsg=key==='jiafeng'?'还没有家风或家庭约定，可收取家长邮件约定或点下方「共同商定约定」。':principleListView==='formal'?'此篇虚席待撰，待实践验证后收录入卷。':'此篇当前暂无该状态下的行为规范。';
      return '<section class="principle-chapter-card" data-step="'+key+'">'
        +'<header class="principle-chapter-head">'
        +'  <div><span class="principle-chapter-layer">'+escapeIslandText(s.layer)+'</span><h3>'+s.icon+' 第'+s.order+'目 · '+escapeIslandText(s.name)+'</h3></div>'
        +'  <span class="principle-chapter-badge">'+(stepItems.length?'共 '+stepItems.length+' 则':'待撰')+'</span>'
        +'</header>'
        +'<p class="principle-child-plain">'+escapeIslandText(s.childPlain)+'</p>'
        +'<details class="principle-classic-fold"><summary>📜 读一句导读原话</summary><blockquote>“'+escapeIslandText(s.classicQuote)+'”</blockquote><p class="growth-muted">生活小例子：'+escapeIslandText(s.lifeExample)+'</p></details>'
        +'<div class="principle-chapter-items">'
        +  principleClassicalPassageHtml(stepItems,emptyMsg,false)
        +'</div>'
        +'<footer class="principle-chapter-foot">'
        +  (stepItems.length?'<span class="principle-click-tip">点击文中规范可查看详情</span>':'')
        +  (key==='jiafeng'?principleButton('✍️ 共同商定约定','openFamilyProfile()',true):'')
        +  principleButton('📖 展阅本篇','setPrincipleStepFilter('+JSON.stringify(key)+')',true)
        +'</footer>'
        +'</section>';
    }).join('')+'</div>';
    return;
  }

  const s=principleSteps[principleStepFilter],stepIdx=principleStepKeys.indexOf(principleStepFilter),totalSteps=principleStepKeys.length;
  const prevKey=principleStepKeys[(stepIdx+totalSteps-1)%totalSteps],nextKey=principleStepKeys[(stepIdx+1)%totalSteps];
  const stepItems=items.filter(p=>p.step===principleStepFilter);
  const emptySingle=principleStepFilter==='jiafeng'?'还没有家风或家庭约定条款：可以点击上方「✍️ 共同商定 / 修订条款」与家人一起商定，或通过亲子邮箱接收家长发来的「家风：」约定邮件。':principleListView==='formal'?'这一目还没有通过实践验证的正式规范。请先从规划模块的复盘卡片沉淀，或接收家长邮件约定进入考察期，完成实践验证后即可收录入卷。':'这一目当前没有该状态下的行为规范。';
  list.innerHTML=stageHint+'<div class="principles-single-stage">'
    +'<section class="principle-single-banner">'
    +'  <div class="principle-single-top">'
    +'    <div><span class="principle-chapter-layer">'+escapeIslandText(s.layer)+' · 第'+s.order+'目</span><h3>'+s.icon+' '+escapeIslandText(s.name)+' · '+escapeIslandText(s.label)+'</h3><p class="principle-child-plain">'+escapeIslandText(s.childPlain)+'</p></div>'
    +'    <div class="principle-single-nav">'+principleButton('◀️ '+principleSteps[prevKey].name,'setPrincipleStepFilter('+JSON.stringify(prevKey)+')',true)+principleButton('📜 全景','setPrincipleStepFilter(\'all\')',true)+principleButton(principleSteps[nextKey].name+' ▶️','setPrincipleStepFilter('+JSON.stringify(nextKey)+')',true)+'</div>'
    +'  </div>'
    +'  <details class="principle-classic-fold"><summary>📜 导读原话与生活小例子</summary><blockquote>“'+escapeIslandText(s.classicQuote)+'”</blockquote><p>生活小例子：'+escapeIslandText(s.lifeExample)+'</p></details>'
    +'</section>'
    +(principleStepFilter==='jiafeng'?principleJiafengUnifiedBarHtml():'')
    +'<article class="principle-folio-sheet">'
    +'  <header class="principle-folio-header"><span class="principle-folio-title">《'+escapeIslandText(s.name)+'篇》</span><span class="principle-chapter-badge">'+(stepItems.length?'共 '+stepItems.length+' 则':'虚席待撰')+'</span></header>'
    +   principleClassicalPassageHtml(stepItems,emptySingle,true)
    +(stepItems.length?'<p class="principle-folio-hint">💡 点击篇中任意一条行为规范文字，即可弹出该规范的完整说明、出处、实践记录与'+(principleStepFilter==='jiafeng'?'共同修复':'操作')+'。</p>':'')
    +'</article>'
    +'</div>';
  if(pagesEl)pagesEl.innerHTML='';
}

function openPrincipleClassicsGuide(){
  principleDialog('principle-classics-guide','《大学》三纲八目与家风传递 · 导读',
    '<p>个人行为规范由《大学》八目与「家风传递」九个维度构成：所有规范均来自规划模块真实复盘沉淀或家长邮件共同约定，先进入考察期，经过实践验证后再收入正式目录。</p>'
    +'<h3>三纲领 · 成长的三个方向</h3>'
    +'<div class="principle-guides">'+principleGuides.map(g=>'<article><strong>'+g.icon+' '+escapeIslandText(g.name)+'</strong><p class="principle-child-plain">'+escapeIslandText(g.plain)+'</p><p class="growth-muted">'+escapeIslandText(g.meaning)+'</p></article>').join('')+'</div>'
    +'<h3>九大分类维度（八目 + 家风传递）</h3>'
    +'<div class="principle-step-grid">'+principleStepKeys.map(key=>{const s=principleSteps[key];return '<article><span class="principle-chapter-layer">'+escapeIslandText(s.layer)+'</span><h3>'+s.icon+' '+s.order+'.'+escapeIslandText(s.name)+'</h3><p class="principle-child-plain">'+escapeIslandText(s.childPlain)+'</p><details class="principle-classic-fold"><summary>原话与例子</summary><blockquote>“'+escapeIslandText(s.classicQuote)+'”</blockquote><p>'+escapeIslandText(s.lifeExample)+'</p></details><div class="principles-toolbar">'+principleButton('看这一目','closeGrowthDialog(\'principle-classics-guide\');setPrincipleStepFilter('+JSON.stringify(key)+')',true)+'</div></article>';}).join('')+'</div>');
}

// Source 1: Planning view review card -> Principle (enters probation)
function openPrincipleFromReviewNode(nodeId,event){
  event?.stopPropagation();
  const node=getDomainNode(nodeId);
  if(!node||node.nodeType!=='review'){showIslandToast('找不到对应的复盘节点。');return false;}
  const state=getDomainState(),project=state.projects.find(p=>p.id===node.projectId);
  const projRecords=(state.records||[]).filter(r=>r.projectId===node.projectId);
  const reviewRec=[...projRecords].reverse().find(r=>r.nodeId===node.id&&r.validated===true)||[...projRecords].reverse().find(r=>r.nodeId===node.id);
  const keys=[];
  if(reviewRec)keys.push('record:'+reviewRec.id);
  for(const r of projRecords){
    const k='record:'+r.id;
    if(!keys.includes(k)&&keys.length<8)keys.push(k);
  }
  const pav=project?.pavilion||node.pavilionId||'';
  const step=principlePavilionDefaultStep[pav]||'xiushen';
  const improvements=(reviewRec?.improvementList||node.cardPayload?.improvementList||[]).map(i=>i.actionItem).filter(Boolean);
  const suggestedStatement=[reviewRec?.reflection||node.cardPayload?.description||'',improvements.length?'我准备坚持的做法：'+improvements.join('；'):''].filter(Boolean).join('\n');
  const suggestedTitle=((project?.title?project.title+' · ':'')+node.title).slice(0,40);
  growthData().principleDraft=null;
  return openPrincipleEditor('',keys,step,'module_summary',pav,'',{title:suggestedTitle,statement:suggestedStatement});
}

// Source 1: Planning view module induction (called from Gantt/Project workspace)
function openPrincipleModuleFlow(pavilionId='all',defaultStep='',filterProjectId=''){
  const preSelected=new Set();
  if(filterProjectId){
    for(const e of currentHistoryEntries()){
      if((e.kind==='record'&&e.data?.projectId===filterProjectId)||(e.kind==='achievement'&&e.data?.sourceProjectId===filterProjectId)){
        if(preSelected.size<20)preSelected.add(e.key);
      }
    }
  }
  principleModuleSession={pavilion:pavilionId||'all',selected:preSelected,query:'',defaultStep:defaultStep||'',filterProjectId:filterProjectId||''};
  const proj=filterProjectId?getDomainState().projects.find(p=>p.id===filterProjectId):null;
  principleDialog('principle-module-flow',proj?'🧭 从项目《'+proj.title+'》沉淀行为规范':'🧭 从规划模块经历沉淀行为规范',
    '<p>'+(proj?'已自动为你勾选了该项目里的 '+preSelected.size+' 条真实打卡/成果记录，确认后将进入行为规范「🔍 考察期」，待实践验证通过后收入正式目录。':'勾选规划模块里让你有收获的打卡、复盘或成果记录，沉淀为一条考察期行为规范。')+'</p>'
    +'<div id="principle-module-tabs" class="principles-origin-chips"></div>'
    +'<label class="growth-field">找一条经历<input id="principle-module-query" type="search" placeholder="输入关键词搜索…" oninput="filterPrincipleModuleFlow()"></label>'
    +'<div id="principle-module-items"></div>'
    +'<div class="principles-toolbar"><span id="principle-module-count" class="growth-muted"></span>'+principleButton('✨ 沉淀所选经历到考察期','submitPrincipleModuleSelection()',false)+'</div>');
  renderPrincipleModuleFlow();
  return true;
}

// Source 2: Parent email agreement -> Principle (enters probation)
function adoptPrincipleProposalFromMail(messageId){
  const state=getDomainState(),box=familyMailboxState(),msg=(box.messages||[]).find(m=>m.id===messageId);
  if(!msg){showIslandToast('没有找到这封家长规范邮件。');return false;}
  if(msg.adoptedForPrincipleId){
    const existing=principleItem(msg.adoptedForPrincipleId);
    if(existing){closeGrowthDialog('family-mailbox-dialog');openPersonalPrinciple(existing.id);return existing;}
  }
  const parsed=parsePrincipleProposalFromMail(msg);
  let item;
  try{
    item=savePersonalPrinciple(state,{
      title:parsed.title,
      statement:parsed.statement,
      reason:parsed.reason||('与'+parsed.senderName+'通过邮件达成的行为规范约定'),
      step:parsed.step,
      formationOrigin:'parent_email',
      sourceMailMessageId:msg.remoteMessageId||msg.id,
      sourceMailFrom:parsed.from||parsed.senderName,
      mailThreadId:msg.threadId||'',
      media:Array.isArray(msg.media)?[...msg.media]:[]
    },principleAllSources());
  }catch(error){
    showIslandToast(error.message);return false;
  }
  msg.adoptedForPrincipleId=item.id;
  msg.principleId=item.id;
  msg.read=true;
  const thread=(box.threads||[]).find(t=>t.id===msg.threadId);
  if(thread){thread.category='principle';thread.unreadCount=(box.messages||[]).filter(m=>m.threadId===thread.id&&m.direction==='inbound'&&!m.read).length;}
  domainEvent('principle.adopted-from-mail',item.id,'与家长通过邮件达成行为规范约定《'+item.title+'》（进入考察期）',{principleId:item.id,mailId:msg.id});
  if(typeof updateMailboxLauncherBadge==='function')updateMailboxLauncherBadge();
  closeGrowthDialog('family-mailbox-dialog');
  principleListView='probation';
  refreshPrincipleList();
  openPersonalPrinciple(item.id);
  showIslandToast('🤝 已与家长达成约定，《'+item.title+'》已进入考察期，完成实践验证后即可转入正式目录！');
  return item;
}

function promotePersonalPrincipleToFormal(id){
  const state=getDomainState();
  let res;
  try{
    res=promotePrincipleToFormal(state,id,'已完成真实实践打卡，通过实践验证转入正式行为规范目录');
  }catch(error){
    showIslandToast(error.message);return false;
  }
  if(res.promoted){
    domainEvent('principle.promoted',id,'行为规范《'+res.item.title+'》通过实践验证，正式收入行为规范目录',{principleId:id,recordIds:res.records.map(r=>r.id)});
  }
  principleListView='formal';
  refreshPrincipleList();
  openPersonalPrinciple(id);
  showIslandToast('🎉 恭喜！《'+res.item.title+'》已通过实践验证，正式收入个人行为规范目录！');
  return res.item;
}

function renderPrincipleDraftMedia(){
  const box=document.getElementById('principle-draft-media');if(!box)return;
  const list=principleEditorSession?.media||[];
  box.innerHTML=list.length?list.map(m=>'<span class="mail-attachment-pill">'+principleButton('📎 '+m.name,'openDomainMedia('+JSON.stringify(m.id)+')',true)+'<button type="button" class="mail-attachment-remove" onclick="removePrincipleDraftMedia('+escapeIslandText(JSON.stringify(m.id))+')" aria-label="移出附件">✕</button></span>').join(''):'<p class="growth-muted">7 岁小朋友不会打字也没关系：可以直接录一段语音说出你的想法，或拍下画好的小规则卡片。</p>';
}
function removePrincipleDraftMedia(id){
  if(!principleEditorSession)return;
  principleEditorSession.media=(principleEditorSession.media||[]).filter(m=>m.id!==id);
  capturePrincipleDraft();renderPrincipleDraftMedia();
}

function setPrincipleModuleTab(pavilionId){if(!principleModuleSession)return;principleModuleSession.pavilion=pavilionId;renderPrincipleModuleFlow();}
function filterPrincipleModuleFlow(){if(!principleModuleSession)return;principleModuleSession.query=document.getElementById('principle-module-query')?.value||'';renderPrincipleModuleFlow();}
function togglePrincipleModulePick(key,checked){
  if(!principleModuleSession)return;
  if(checked&&principleModuleSession.selected.size>=20){showIslandToast('一次最多挑选 20 条经历。');renderPrincipleModuleFlow();return;}
  principleModuleSession.selected[checked?'add':'delete'](key);
  const count=document.getElementById('principle-module-count');if(count)count.textContent='已选 '+principleModuleSession.selected.size+' 条经历';
}

function renderPrincipleModuleFlow(){
  const s=principleModuleSession;if(!s)return;
  const tabs=document.getElementById('principle-module-tabs'),list=document.getElementById('principle-module-items');if(!tabs||!list)return;
  const pavilions=principlePlanningPavilions();
  const validPavIds=new Set(pavilions.map(p=>p.id));
  const moduleEntries=currentHistoryEntries().filter(e=>{
    const pav=e.data?.pavilionId||e.data?.projectType||e.topic;
    return ['record','achievement','collection'].includes(e.kind)&&validPavIds.has(pav);
  });
  tabs.innerHTML='<button type="button" class="modal-3d-btn parchment principle-filter-chip" aria-pressed="'+(s.pavilion==='all')+'" onclick="setPrincipleModuleTab(\'all\')">🧭 全部模块 <strong>'+moduleEntries.length+'</strong></button>'
    +pavilions.map(p=>{
      const cnt=moduleEntries.filter(e=>(e.data?.pavilionId||e.data?.projectType||e.topic)===p.id).length;
      return '<button type="button" class="modal-3d-btn parchment principle-filter-chip" aria-pressed="'+(s.pavilion===p.id)+'" onclick="setPrincipleModuleTab('+escapeIslandText(JSON.stringify(p.id))+')">'+escapeIslandText(p.meta.icon+' '+p.meta.name)+' <strong>'+cnt+'</strong></button>';
    }).join('');
  const q=s.query.trim().toLocaleLowerCase();
  const shown=moduleEntries.filter(e=>{
    const pav=e.data?.pavilionId||e.data?.projectType||e.topic;
    if(s.pavilion!=='all'&&pav!==s.pavilion)return false;
    return !q||(e.title+'\n'+e.body+'\n'+e.date).toLocaleLowerCase().includes(q);
  });
  list.innerHTML=shown.slice(0,40).map(e=>{
    const pavId=e.data?.pavilionId||e.data?.projectType||e.topic,pav=PAVILION_META[pavId]||{name:pavId,icon:'🧭'};
    return '<label class="batch-select-row principle-module-row"><input type="checkbox"'+(s.selected.has(e.key)?' checked':'')+' onchange="togglePrincipleModulePick('+escapeIslandText(JSON.stringify(e.key))+',this.checked)"><span><small>'+escapeIslandText(e.date+' · '+pav.icon+' '+pav.name+' · '+(historyKindNames[e.kind]||'经历'))+'</small><strong>'+escapeIslandText(e.title.slice(0,80))+'</strong>'+(e.body?'<em>'+escapeIslandText(e.body.slice(0,80))+'</em>':'')+'</span></label>';
  }).join('')||'<p class="growth-muted">这个模块还没有留下的打卡、尝试或成果记录。完成任务或复盘后，它们会自动出现在这里供你沉淀。</p>';
  const count=document.getElementById('principle-module-count');if(count)count.textContent='已选 '+s.selected.size+' 条经历';
}

function submitPrincipleModuleSelection(){
  const s=principleModuleSession;if(!s)return false;
  const keys=[...s.selected];
  let pav=s.pavilion!=='all'?s.pavilion:'';
  if(!pav&&keys.length){
    const first=currentHistoryEntries().find(e=>e.key===keys[0]);
    pav=first?.data?.pavilionId||first?.data?.projectType||first?.topic||'';
  }
  const step=s.defaultStep||principlePavilionDefaultStep[pav]||'gewu';
  closeGrowthDialog('principle-module-flow');
  return openPrincipleEditor('',keys,step,'module_summary',pav);
}

function openPrincipleEditor(id='',sourceKey='',step='xiushen',formationOrigin='module_summary',sourcePavilion='',classicQuote='',prefill={}){
  const item=id?principleItem(id):null;if(id&&!item)return false;
  const saved=growthData().principleDraft,previous=saved&&(saved.id||'')===id&&!prefill?.title&&!prefill?.statement?saved:null;
  const initKeys=Array.isArray(sourceKey)?sourceKey:(sourceKey?[sourceKey]:[]);
  const resolvedOrigin=(item?.formationOrigin||formationOrigin)==='parent_email'?'parent_email':'module_summary';
  const draft=previous||{
    id,title:item?.title||prefill?.title||'',statement:item?.statement||prefill?.statement||'',reason:item?.reason||prefill?.reason||'',question:item?.question||'',
    step:item?.step||(principleSteps[step]?step:'xiushen'),
    formationOrigin:resolvedOrigin,
    sourcePavilion:item?.sourcePavilion||sourcePavilion||'',
    classicQuote:item?.classicQuote||classicQuote||'',
    sourceMailMessageId:item?.sourceMailMessageId||'',
    sourceMailFrom:item?.sourceMailFrom||'',
    mailThreadId:item?.mailThreadId||'',
    media:Array.isArray(item?.media)?[...item.media]:[],
    sourceKeys:(item?.sourceRefs||[]).map(r=>r.kind+':'+r.id),
    expected:item?JSON.stringify(item):null
  };
  for(const k of initKeys)if(k&&!draft.sourceKeys.includes(k))draft.sourceKeys.push(k);
  principleEditorSession={...draft,sourceKeys:[...draft.sourceKeys],media:[...(draft.media||[])],query:'',page:0};

  const pavilions=principlePlanningPavilions();
  const originMeta=principleOriginMeta[principleEditorSession.formationOrigin]||principleOriginMeta.module_summary;
  const modal=principleDialog('principle-editor',item?'修订我的行为规范':'沉淀一条行为规范（进入考察期）',
    '<p class="mail-relay-pill is-warn">'+(item?'当前状态：'+(principleStage(item)==='formal'?'📜 正式行为规范':'🔍 考察期（需实践验证后转正）'):'🔍 初次沉淀将先进入「考察期」，完成真实实践打卡验证后方可收入正式行为规范目录。')+'</p>'
    +'<div class="growth-two-col">'
    +'<label class="growth-field">形成来源<input id="principle-origin-display" type="text" value="'+escapeIslandText(originMeta.icon+' '+originMeta.label)+'" disabled><input id="principle-origin" type="hidden" value="'+escapeIslandText(principleEditorSession.formationOrigin)+'"></label>'
    +'<label class="growth-field">归入哪个分类维度？<select id="principle-step" onchange="refreshPrinciplePrompt()">'+principleStepKeys.map(key=>{const s=principleSteps[key];return '<option value="'+key+'"'+(draft.step===key?' selected':'')+'>'+s.icon+' '+s.order+'.'+s.name+' · '+s.label+'</option>';}).join('')+'</select></label>'
    +'</div>'
    +'<p id="principle-prompt" class="growth-prompt"></p>'
    +'<label id="principle-pavilion-wrap" class="growth-field"'+(principleEditorSession.formationOrigin==='module_summary'?'':' hidden')+'>来自哪个规划模块？（选填）<select id="principle-pavilion" onchange="capturePrincipleDraft()"><option value="">综合多个模块 / 先不选</option>'+pavilions.map(p=>'<option value="'+escapeIslandText(p.id)+'"'+(principleEditorSession.sourcePavilion===p.id?' selected':'')+'>'+escapeIslandText(p.meta.icon+' '+p.meta.name)+'</option>').join('')+'</select></label>'
    +growthInput('principle-title','给这条规范起个名字（选填，留空自动取名）',draft.title,'text')
    +growthInput('principle-statement','我想守住的行为规范 / 家风做法（或直接录一段语音/拍照片）：',draft.statement)
    +'<section class="mail-compose-media"><h4>🎙️ 语音说出规范或拍一张手写/画作卡片（选填）</h4>'+mediaPickerControls('principle','image/*,video/*,audio/*')+'<div id="principle-draft-media"></div></section>'
    +'<details><summary>💭 为什么这样定？还有什么疑问？（选填）</summary>'+growthInput('principle-reason','为什么这样定？',draft.reason)+growthInput('principle-question','还想继续了解什么？',draft.question)+'</details>'
    +'<details'+(principleEditorSession.sourceKeys.length?' open':'')+'><summary>🔗 关联规划经历（已选 '+principleEditorSession.sourceKeys.length+' 条）</summary><label class="growth-field">找一条经历<input id="principle-source-query" type="search" oninput="filterPrincipleSources()"></label><div id="principle-sources"></div><div id="principle-source-pages" class="batch-pagination"></div></details>'
    +'<p class="growth-muted">修改会保留之前的版本；关闭保留草稿。这是你自己的行为规范，不会自动改写家庭共同约定。</p>'
    +'<p id="principle-error" role="alert"></p>'
    +principleButton(item?'💾 保存修订':'🔍 存入考察期（待实践验证）','submitPersonalPrinciple()',false));
  modal.addEventListener('input',capturePrincipleDraft);modal.addEventListener('change',capturePrincipleDraft);
  refreshPrinciplePrompt();renderPrincipleSources();renderPrincipleDraftMedia();capturePrincipleDraft();
  if(item&&draft.expected!==JSON.stringify(item)){
    document.getElementById('principle-error').textContent='这条规范后来有变化。本次草稿仍保留，可以放下草稿并载入当前版本。';
    document.getElementById('principle-error').insertAdjacentHTML('afterend',principleButton('放下草稿，载入当前版本','reloadPrincipleEditor('+JSON.stringify(id)+')'));
  }
  return true;
}

function reloadPrincipleEditor(id){growthData().principleDraft=null;return openPrincipleEditor(id);}
function capturePrincipleDraft(){
  if(!principleEditorSession||!document.getElementById('principle-editor'))return;
  for(const [field,id] of [['title','principle-title'],['statement','principle-statement'],['reason','principle-reason'],['question','principle-question'],['step','principle-step'],['formationOrigin','principle-origin'],['sourcePavilion','principle-pavilion']]){
    const el=document.getElementById(id);if(el)principleEditorSession[field]=el.value;
  }
  growthData().principleDraft=JSON.parse(JSON.stringify(principleEditorSession));notifyIslandStateChanged();
}
function refreshPrinciplePrompt(){
  const key=document.getElementById('principle-step')?.value,s=principleSteps[key],el=document.getElementById('principle-prompt');
  if(el&&s)el.textContent=s.icon+' '+s.name+'：'+s.childPlain+'（例：'+s.lifeExample+'）';
}
function filterPrincipleSources(){principleEditorSession.query=document.getElementById('principle-source-query').value;principleEditorSession.page=0;renderPrincipleSources();}
function pagePrincipleSources(delta){principleEditorSession.page+=delta;renderPrincipleSources();}
function renderPrincipleSources(){
  const s=principleEditorSession;if(!s)return;const all=principleAllSources(),entries=filterHistoryEntries(all,{query:s.query}),pages=Math.max(1,Math.ceil(entries.length/8));s.page=Math.max(0,Math.min(s.page,pages-1));
  const selected=s.sourceKeys.map(key=>{const e=all.find(e=>e.key===key),old=principleItem(s.id)?.sourceRefs.find(r=>r.kind+':'+r.id===key);return '<p>'+escapeIslandText((historyKindNames[key.split(':')[0]]||'')+' · '+(e?.title||old?.title||'来源已不可用'))+' '+principleButton('解除关联','togglePrincipleSource('+JSON.stringify(key)+',false)')+'</p>';}).join('');
  document.getElementById('principle-sources').innerHTML='<p>已选 '+s.sourceKeys.length+' 条</p>'+selected+entries.slice(s.page*8,(s.page+1)*8).map(e=>'<label class="batch-select-row"><input type="checkbox" data-principle-source="'+escapeIslandText(e.key)+'"'+(s.sourceKeys.includes(e.key)?' checked':'')+' onchange="togglePrincipleSource('+escapeIslandText(JSON.stringify(e.key))+',this.checked)"><span>'+escapeIslandText(e.date+' · '+(historyKindNames[e.kind]||'经历')+' · '+e.title.slice(0,90))+'</span></label>').join('');
  document.getElementById('principle-source-pages').innerHTML=principleButton('上一页','pagePrincipleSources(-1)')+'<span>'+(s.page+1)+' / '+pages+'</span>'+principleButton('下一页','pagePrincipleSources(1)');
}
function togglePrincipleSource(key,checked){const s=principleEditorSession;if(checked&&!s.sourceKeys.includes(key)){if(s.sourceKeys.length>=20){showIslandToast('最多关联20条经历。');renderPrincipleSources();return false;}s.sourceKeys.push(key);}else if(!checked)s.sourceKeys=s.sourceKeys.filter(k=>k!==key);capturePrincipleDraft();renderPrincipleSources();return true;}

function submitPersonalPrinciple(){
  const title=document.getElementById('principle-title'),statement=document.getElementById('principle-statement');
  if(title&&!title.value.trim()){
    if(statement?.value.trim())title.value=statement.value.trim().slice(0,40);
    else if(principleEditorSession?.media?.length)title.value='语音或手写行为规范（'+domainDate()+'）';
  }
  const isNew=!principleEditorSession?.id;
  capturePrincipleDraft();let item;
  try{item=savePersonalPrinciple(getDomainState(),principleEditorSession,principleAllSources(),principleEditorSession.expected);}
  catch(error){document.getElementById('principle-error').textContent=error.message;return false;}
  growthData().principleDraft=null;principleEditorSession=null;closeGrowthDialog('principle-editor');
  domainEvent('principle.saved',item.id,(isNew?'新增考察期行为规范：《':'修订个人行为规范：《')+item.title+'》',{principleId:item.id});
  if(isNew)principleListView='probation';
  refreshPrincipleList();openPersonalPrinciple(item.id);
  showIslandToast(isNew?'🔍 已存入「考察期」，安排并完成实践验证后即可转入正式行为规范目录！':'✅ 个人行为规范修订已保存。');
  return item;
}

function submitPrincipleRepair(principleId){
  const item=principleItem(principleId);if(!item)return false;
  const state=getDomainState(),reason=document.getElementById('principle-repair-reason')?.value.trim()||'',action=document.getElementById('principle-repair-action')?.value.trim()||'',days=Number(document.getElementById('principle-repair-days')?.value??1);
  if(!reason||!action||!Number.isInteger(days)||days<1||days>30||!document.getElementById('principle-repair-confirm')?.checked){showIslandToast('请共同填写具体事实、改善行动、1～30天安排并勾选双方同意。');return false;}
  const actor=item.familyActor||'together',actorLabel=({child:'孩子',guardian:'家长',together:'一起'})[actor]||'一起';
  const id=domainId('repair'),project={id:domainId('project'),title:('一起改善 · '+action).slice(0,30),pavilion:'cultivation',category:'修身立宪',desc:reason,startDate:domainDate(),endDate:domainShift(domainDate(),days-1),completedDays:[],isArchived:false,sourceViolationId:id,sourcePrincipleId:item.id};
  const node=domainNode({title:action.slice(0,30),nodeType:'habit',frequency:days===1?'once':'daily',evidenceType:'none',description:'家风与家庭约定共同修复（责任主体：'+actorLabel+'）。'+reason,checklistItems:[action]},project);
  state.projects.push(project);state.nodesByProject[project.id]=[node];window.PROJECT_CANVAS_STORE[project.id]={nodes:[node],edges:[],cardsHtml:''};
  const record={id,date:domainDate(),time:new Date().toISOString(),principleId:item.id,clauseId:item.familyClauseId||item.id,clause:item.title,actor,reason,familyVersion:state.family?.version||item.familyVersion||1,remedyProjectId:project.id,repairStatus:'planned'};
  window.USER_PROFILE_STATE.violationRecords=window.USER_PROFILE_STATE.violationRecords||[];
  window.USER_PROFILE_STATE.violationRecords.unshift(record);window.USER_PROFILE_STATE.violationCount=window.USER_PROFILE_STATE.violationRecords.length;
  domainEvent('family.repair-planned',id,'为家风与家庭约定《'+item.title+'》安排共同修复行动',{projectId:project.id,principleId:item.id});
  refreshDomainProjections();if(typeof updatePavilionBadges==='function')updatePavilionBadges();
  openPersonalPrinciple(principleId);
  showIslandToast('🤝 已将改善行动放入修身阁，完成后双方一起回看确认修复！');
  return record;
}

function principleRepairSectionHtml(item){
  if(!item||item.step!=='jiafeng'||item.archived)return '';
  const state=getDomainState(),repairs=(window.USER_PROFILE_STATE?.violationRecords||[]).filter(v=>v.principleId===item.id||(item.familyClauseId&&v.clauseId===item.familyClauseId));
  const actorNames={child:'孩子',guardian:'家长',together:'一起'};
  const listHtml=repairs.map(v=>{
    const closed=v.repairStatus==='confirmed',canClose=repairCanClose(v,state);
    return '<article class="principle-source"><p><strong>'+escapeIslandText(v.date||v.time?.slice(0,10)||'历史日期')+'</strong> · '+escapeIslandText(v.reason)+'</p><p class="growth-muted">责任主体：'+escapeIslandText(actorNames[v.actor]||'一起')+' · '+(closed?'✓ 双方已确认修复':canClose?'行动已完成，等待一起回看':'还在沟通或尝试改善')+'</p>'
      +(v.remedyProjectId?principleButton('看看修身阁改善行动','closeGrowthDialog(\'principle-detail\');enterTertiaryWorkspace('+JSON.stringify(v.remedyProjectId)+')',true):'')
      +(!closed?'<label><input type="checkbox" id="repair-child-'+v.id+'"> 孩子确认已一起回看</label><label><input type="checkbox" id="repair-guardian-'+v.id+'"> 家长确认已一起回看</label>'+growthInput('repair-note-'+v.id,'我们怎样修复了影响？','', 'text')+principleButton('共同确认这次修复','confirmFamilyRepair('+JSON.stringify(v.id)+')',true):'<p>'+escapeIslandText(v.repairNote||'')+'</p>')+'</article>';
  }).join('');
  return '<details class="principle-classic-fold" style="margin:12px 0;"><summary>🤝 未按这条家风/约定做到？发起共同修复'+(repairs.length?'（已有 '+repairs.length+' 条记录）':'')+'</summary>'
    +'<p class="growth-muted">只记录具体事实和需要修复的影响，不扣分、不评判，商量一个 1～30 天的小改善行动放到修身阁试一试。</p>'
    +growthInput('principle-repair-reason','发生了什么？','','text')
    +growthInput('principle-repair-action','我们商量愿意尝试的改善行动','','text')
    +growthInput('principle-repair-days','尝试几天？（1～30天）',1,'number')
    +'<label style="display:flex;align-items:center;gap:6px;margin:8px 0;"><input id="principle-repair-confirm" type="checkbox">双方已平静核实，并同意这个改善行动</label>'
    +principleButton('记录并放入修身阁试一试','submitPrincipleRepair('+JSON.stringify(item.id)+')',false)
    +(listHtml?'<div style="margin-top:10px;">'+listHtml+'</div>':'')
    +'</details>';
}

function openPersonalPrinciple(id,revisionId=''){
  const item=principleItem(id);if(!item){showIslandToast('没有找到这条个人行为规范。');return false;}
  const value=revisionId&&revisionId!==item.revisionId?item.versions.find(v=>v.revisionId===revisionId):item;
  if(!value){showIslandToast('没有找到当时的规范版本。');return false;}
  principleDetailSession={id,revisionId};const old=value!==item,s=principleSteps[value.step]||principleSteps.xiushen;
  const stage=principleStage(item),practiceRecs=principlePracticeRecords(getDomainState(),item);
  let probationPanel='';
  if(!old&&!item.archived){
    if(stage==='probation'){
      probationPanel='<section class="principle-probation-box">'
        +'<h4>🔍 考察期实践验证进度</h4>'
        +(practiceRecs.length
          ? '<p>🎉 这条考察期规范已完成 <strong>'+practiceRecs.length+'</strong> 次真实实践打卡，满足转正条件！</p><div class="principles-toolbar">'+principleButton('✅ 通过实践验证 · 转入正式行为规范目录','promotePersonalPrincipleToFormal('+JSON.stringify(id)+')',false)+principleButton('🧪 再安排一次实践','openPrincipleAction('+JSON.stringify(id)+')',true)+'</div>'
          : '<p>每条行为规范初次进入都需先经过考察期：请先点下方按钮安排一次真实实践并在首页完成打卡，验证通过后才能转入正式行为规范目录。</p><div class="principles-toolbar">'+principleButton('🧪 安排考察实践','openPrincipleAction('+JSON.stringify(id)+')',false)+'</div>')
        +'</section>';
    }else{
      probationPanel='<section class="principle-probation-box is-formal">'
        +'<h4>📜 已收入正式行为规范目录</h4>'
        +'<p>'+(item.familyClauseId?'已由孩子与家长共同商定确认（第 '+(item.familyVersion||1)+' 版）':'已通过 <strong>'+Math.max(practiceRecs.length,(item.verifiedRecordIds||[]).length)+'</strong> 次真实实践验证')+(item.verifiedAt?'（确认日期：'+escapeIslandText(item.verifiedAt.slice(0,10))+'）':'')+'。</p>'
        +'</section>';
    }
  }
  principleDialog('principle-detail',old?'实践发生时的规范版本':'📜 个人行为规范 · 详阅',
    '<div class="principle-norm-top"><div class="principle-norm-meta">'+principleOriginBadgeHtml(value)+'<span>'+s.icon+' 第'+s.order+'目 · '+escapeIslandText(s.name)+'</span><span>'+escapeIslandText(value.date)+'</span></div>'+principleStageBadgeHtml(item,old)+'</div>'
    +'<h3>'+escapeIslandText(value.title)+'</h3>'
    +'<p class="principle-child-plain">'+escapeIslandText(s.childPlain)+'</p>'
    +'<p class="principle-story">'+escapeIslandText(value.statement)+'</p>'
    +(item.sourceMailFrom?'<p class="growth-muted">📮 家长邮件约定来源：'+escapeIslandText(item.sourceMailFrom)+'</p>':'')
    +((value.media||[]).length?'<div class="mailbox-msg-media">'+(value.media||[]).map(m=>principleButton('📎 '+m.name,'openDomainMedia('+JSON.stringify(m.id)+')',true)).join('')+'</div>':'')
    +(value.classicQuote?'<blockquote class="principle-inline-quote">📜 寄语：'+escapeIslandText(value.classicQuote)+'</blockquote>':'')
    +(value.reason?'<h3>为什么这样定</h3><p class="principle-story">'+escapeIslandText(value.reason)+'</p>':'')
    +(value.question?'<h3>还想继续了解</h3><p>'+escapeIslandText(value.question)+'</p>':'')
    +probationPanel
    +(!old?principleRepairSectionHtml(item):'')
    +'<div class="principles-toolbar">'
    +  (old?principleButton('看看现在的规范','openPersonalPrinciple('+JSON.stringify(id)+')')
        :(item.familyClauseId?principleButton('✍️ 共同修订家庭约定','closeGrowthDialog(\'principle-detail\');openFamilyProfile()'):principleButton('回看并修订','openPrincipleEditor('+JSON.stringify(id)+')'))
        +(!item.archived&&stage==='formal'?principleButton('安排巩固实践','openPrincipleAction('+JSON.stringify(id)+')'):'')
        +principleButton('📮 寄信告知爸爸妈妈','closeGrowthDialog(\'principle-detail\');openShareItemByMail('+JSON.stringify({category:value.step==='jiafeng'?'family':'principle',dialogTitle:'📮 把这条行为规范寄给爸爸妈妈',subject:'行为规范进展汇报：《'+value.title+'》（'+(stage==='formal'?'已转入正式目录':'考察期实践中')+'）',body:'爸爸妈妈好！\n关于我们在「'+s.name+'」下确立的个人行为规范《'+value.title+'》（当前状态：'+(stage==='formal'?'正式行为规范':'考察期 · 正在实践验证中')+'）：\n\n'+value.statement+'\n\n写信和你们分享我的进展！',media:value.media||[]})+')',true)
        +principleButton(item.archived?'恢复这条规范':'先收起来','archivePersonalPrinciple('+JSON.stringify(id)+','+!item.archived+')'))
    +'</div>'
    +'<h3>沉淀来源</h3>'+((value.sourceRefs||[]).map(principleReferenceHtml).join('')||(item.familyClauseId?'<p class="growth-muted">来自孩子与家长共同确认的家庭约定条款。</p>':item.sourceMailFrom?'<p class="growth-muted">来自家长邮件约定（'+escapeIslandText(item.sourceMailFrom)+'）。</p>':'<p class="growth-muted">来自规划模块沉淀。</p>'))
    +'<h3>考察与实践记录</h3>'+((item.actionRefs||[]).filter(r=>!old||r.principleRevisionId===revisionId).map(r=>principleButton('查看实践与原始记录','openPrincipleActionHistory('+JSON.stringify(id)+','+JSON.stringify(r.requestId)+')')).join('')||'<p class="growth-muted">还没有安排考察实践行动。点击上方「🧪 安排考察实践」去试一次吧。</p>')
    +(!old&&item.versions.length?'<details><summary>之前的修订版本 · '+item.versions.length+' 版</summary>'+item.versions.map(v=>principleButton(v.date+' · '+v.title,'openPersonalPrinciple('+JSON.stringify(id)+','+JSON.stringify(v.revisionId)+')')).join('')+'</details>':''));
  return true;
}

function archivePersonalPrinciple(id,archived){const item=principleItem(id);if(!item)return false;item.archived=archived;item.lifecycleUpdatedAt=new Date().toISOString();domainEvent(archived?'principle.archived':'principle.restored',id,archived?'暂时收起一条个人行为规范':'恢复一条个人行为规范');refreshPrincipleList();openPersonalPrinciple(id);return true;}
function openPrincipleAction(id){if(!planningWriteAllowed())return false;const item=principleItem(id);if(!item||item.archived)return false;principleActionSession={id,revisionId:item.revisionId,requestId:domainId('principle-practice')};principleDialog('principle-action-dialog',principleStage(item)==='probation'?'🧪 安排考察期实践验证':'安排一次实践小行动','<p>来自行为规范：'+escapeIslandText(item.title)+'</p><p>会放进“修身阁”计划里；在首页完成这次真实实践打卡后，即可回到规范详情页通过验证转入正式目录。</p>'+growthInput('principle-action-title','我准备怎么实践验证这条规范？（2～30字）','','text')+growthInput('principle-action-date','准备哪一天实践？',domainDate(),'date')+'<p id="principle-action-error" class="batch-error" role="alert"></p>'+principleButton('放入修身阁计划','submitPrincipleAction()',false));const titleInput=document.getElementById('principle-action-title');if(titleInput){titleInput.maxLength=30;titleInput.placeholder='例如：今天按约定先整理书包再玩（2～30字）';titleInput.focus();}const dateInput=document.getElementById('principle-action-date');if(dateInput)dateInput.min=domainDate();return true;}
function submitPrincipleAction(){if(!principleActionSession||!planningWriteAllowed())return false;const s=principleActionSession;let result;try{result=createPrinciplePractice(getDomainState(),s.id,s.revisionId,{id:s.requestId,title:document.getElementById('principle-action-title')?.value||'',date:document.getElementById('principle-action-date')?.value||''});}catch(error){const errEl=document.getElementById('principle-action-error');if(errEl)errEl.textContent=error.message;showIslandToast(error.message);return false;}if(result.created){window.PROJECT_CANVAS_STORE[result.project.id]={nodes:[result.node],edges:[],cardsHtml:''};domainEvent('principle.practice-planned',s.id,'为行为规范安排考察实践行动',{projectId:result.project.id,nodeId:result.node.id,principleId:s.id});}closeGrowthDialog('principle-action-dialog');principleActionSession=null;refreshDomainProjections();renderGanttChart();refreshPrincipleList();if(typeof updatePavilionBadges==='function')updatePavilionBadges();openPersonalPrinciple(s.id);showIslandToast('✅ 已放入修身阁计划！可在首页完成这次考察实践打卡。');return result.reference;}
function openPrincipleActionHistory(id,requestId){const item=principleItem(id),ref=item?.actionRefs.find(r=>r.requestId===requestId);if(!ref)return false;const state=getDomainState(),project=state.projects.find(p=>p.id===ref.projectId),records=state.records.filter(r=>r.nodeId===ref.nodeId&&r.projectId===ref.projectId),status=!project?'来源项目当前不可用':project.moduleRemoved?'所属模块已删除':project.isArchived?'项目已归档':({paused:'项目已暂停',ended:'已结束探索'}[project.status]||'查看当前规划');principleDialog('principle-action-history','考察实践与原始记录','<p>'+escapeIslandText(project?.title||'当时的小行动')+' · '+status+'</p>'+principleButton('看看实践时的规范版本','openPersonalPrinciple('+JSON.stringify(id)+','+JSON.stringify(ref.principleRevisionId)+')')+(project?principleButton('回到行动规划','closeGrowthDialog(\'principle-action-history\');closeGrowthDialog(\'principle-detail\');jumpToDomainSource('+JSON.stringify(ref.projectId)+','+JSON.stringify(ref.nodeId)+')'):'')+records.map(r=>'<article class="principle-source"><p>'+escapeIslandText(r.date+' · '+(r.validated?'✓ 已通过实践打卡':r.outcome==='attempted'?'一次真实尝试':'以前的记录'))+'</p><p>'+escapeIslandText(r.reflection||'')+'</p>'+principleButton('查看原始记录','openDomainRecord('+JSON.stringify(r.id)+')')+'</article>').join('')+(records.length?'':'<p>还没有实际记录。可以从首页开始做这次考察实践，完成后即可回行为规范页转正。</p>'));return true;}

// Planning record detail bridge (only for planning module records!)
const principlesOpenRecord=openDomainRecord;
openDomainRecord=function(id){
  const result=principlesOpenRecord(id);
  if(result){
    const r=getDomainState().records.find(r=>r.id===id),origin=r.sourceSnapshot?.cardPayload?.principleOrigin,pav=r.pavilionId||'',step=principlePavilionDefaultStep[pav]||'gewu',body=document.querySelector('#growth-record-dialog .growth-sheet-body');
    if(body){
      const btnHtml=(r.projectId?principleButton('📜 沉淀为考察期行为规范','openPrincipleEditor(\'\','+JSON.stringify('record:'+id)+','+JSON.stringify(step)+',\'module_summary\','+JSON.stringify(pav)+')'):'')
        +(origin?principleButton('回看对应的行为规范','openPersonalPrinciple('+JSON.stringify(origin.id)+','+JSON.stringify(origin.revisionId)+')'):'');
      if(btnHtml)body.insertAdjacentHTML('beforeend',btnHtml);
    }
  }
  return result;
};
const principlesRenderExecution=renderDomainExecution;
renderDomainExecution=function(node,saved,...args){const result=principlesRenderExecution(node,saved,...args),origin=(saved?.sourceSnapshot?.cardPayload||node?.cardPayload)?.principleOrigin;if(origin)(document.querySelector('.island-real-execution-entry')||document.querySelector('.island-real-execution-form'))?.insertAdjacentHTML('afterbegin','<div class="principle-execution-origin">'+principleButton('📜 回看这个考察实践来自的行为规范','openPersonalPrinciple('+JSON.stringify(origin.id)+','+JSON.stringify(origin.revisionId)+')')+'</div>');return result;};

const principlesRenderWorkspace=renderWorkspaceContent;
renderWorkspaceContent=function(...args){
  const result=principlesRenderWorkspace(...args),active=currentWsPavilion==='tree';
  document.getElementById('secondary-workspace-view')?.classList.toggle('is-principles',active);
  const button=document.getElementById('ws-top-action-btn');
  if(button){
    button.hidden=active;
    if(active){
      button.removeAttribute('onclick');
      button.onclick=null;
    }else if(currentWsPavilion==='note'){
      button.removeAttribute('onclick');
      button.onclick=()=>{const editor=document.getElementById('note-journal-textarea');if(editor){editor.scrollIntoView({block:'center'});editor.focus();}else openGrowthJournalDate(domainDate());};
      button.title='直接写今天的日记';
      const label=button.querySelector('.a-my-island-graph-tool-label');if(label)label.textContent='写日记';
    }
  }
  refreshPrincipleList();return result;
};
const principlesRestoreViews=restoreBusinessViews;
restoreBusinessViews=function(...args){const result=principlesRestoreViews(...args);if(PAVILION_META.tree){PAVILION_META.tree.name='个人行为规范';PAVILION_META.tree.specializedTitle='个人行为规范 · 八目法典与家风传承';}refreshPrincipleList();return result;};
