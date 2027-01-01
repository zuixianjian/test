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
  const prog=principleVerificationProgress(getDomainState(),item);
  if(prog.ready)return '<span class="principle-stamp is-probation">🔍 考察期 · 验证达标，可转正</span>';
  if(prog.mode==='structured')return '<span class="principle-stamp is-probation">🔍 考察期 · 践行 '+prog.practiceCount+'/'+prog.requiredCount+'</span>';
  return '<span class="principle-stamp is-probation">🔍 考察期 · 待实践验证</span>';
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
  const custom=Object.keys(PAVILION_META).filter(k=>k.startsWith('custom-')&&!PAVILION_META[k]?.isDeleted);
  return [...core,...custom].map(id=>({id,meta:PAVILION_META[id]||{name:id,icon:'🧭'}}));
}

function principleIncomingMailProposals(){
  if(typeof familyMailboxState!=='function')return [];
  const box=familyMailboxState();
  return (box.messages||[]).filter(m=>typeof isMailFromConfiguredParent==='function'&&isMailFromConfiguredParent(m)&&m.isPrincipleProposal&&!m.adoptedForPrincipleId);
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
    +'  3. <strong>考察期 → 正式目录</strong>：在考察期规范详情页安排修身阁四步验证脑图（目标 → 长期践行 → 评估达标 → 复盘），全部达标后即可转入正式行为规范目录。</p>'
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
    const verifyReady=isProbation&&principleVerificationProgress(getDomainState(),p).ready;
    const seal=isProbation?(verifyReady?'<em class="principle-classic-seal is-ready">可转正</em>':'<em class="principle-classic-seal">考察</em>'):(p.archived?'<em class="principle-classic-seal is-archived">已收起</em>':'');
    return '<span role="button" tabindex="0" class="principle-classic-entry" data-principle-id="'+escapeIslandText(p.id)+'" onclick="openPersonalPrinciple('+escapeIslandText(JSON.stringify(p.id))+')" onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();this.click();}" title="点击查看《'+escapeIslandText(cleanTitle)+'》详细内容">'
      +'<span class="principle-classic-num">'+principleChineseOrdinal(idx+1)+'、</span>'
      +'<span class="principle-classic-title">'+escapeIslandText(cleanTitle)+'</span>'
      +(hasStop?'':'<span class="principle-classic-punct">。</span>')
      +seal
      +'</span>';
  }).join('<span class="principle-classic-sep" aria-hidden="true">　</span>');
  return '<div class="principle-classical-scroll'+(large?' is-folio':'')+'"><div class="principle-classical-passage" role="list">'+entries+'</div></div>';
}

function jiafengInboundEmails(){
  if(typeof familyMailboxState!=='function')return [];
  const box=familyMailboxState(),principles=growthData().principles||[];
  return (box.messages||[]).filter(m=>{
    if(!m||m.direction!=='inbound')return false;
    if(m.adoptedForPrincipleId){
      const linked=principles.find(p=>p.id===m.adoptedForPrincipleId);
      return linked?linked.step==='jiafeng':false;
    }
    if(!m.isPrincipleProposal)return false;
    return parsePrincipleProposalFromMail(m).step==='jiafeng';
  }).sort((a,b)=>String(b.createdAt||b.receivedAt||'').localeCompare(String(a.createdAt||a.receivedAt||'')));
}

function openJiafengInboxModal(){
  principleDialog('jiafeng-inbox-dialog','🏮 查收家风传承邮件','<div id="jiafeng-inbox-body"></div>');
  renderJiafengInboxModalBody();
  return true;
}

function renderJiafengInboxModalBody(){
  const host=document.getElementById('jiafeng-inbox-body');if(!host)return;
  const cfg=typeof familyMailConfig==='function'?familyMailConfig():{configured:false};
  const box=typeof familyMailboxState==='function'?familyMailboxState():{lastFetchedAt:'',lastSyncError:''};
  const mails=jiafengInboundEmails();
  const statusHtml=cfg.configured
    ? '<div class="mail-relay-pill is-ready">🟢 已连接家长邮箱（'+escapeIslandText(cfg.parentEmail)+'）'+(box.lastFetchedAt?' · 上次拉取 '+escapeIslandText(box.lastFetchedAt.slice(0,16).replace('T',' ')):'')+'</div>'
    : '<div class="mail-relay-pill is-warn">🟡 尚未配置亲子邮箱中继，请先完成邮箱配置后再拉取家长家风邮件。</div>';
  const cardsHtml=mails.map(m=>{
    const parsed=parsePrincipleProposalFromMail(m);
    const linked=m.adoptedForPrincipleId?principleItem(m.adoptedForPrincipleId):null;
    const adoptedBadge=linked
      ? (principleStage(linked)==='formal'?'<span class="principle-stamp is-formal">📜 已转入正式规范</span>':'<span class="principle-stamp is-probation">🔍 已在考察期</span>')
      : '<span class="principle-origin-pill is-parent_email">📩 待收入考察期</span>';
    return '<article class="principle-incoming-card">'
      +'<div class="principle-norm-top"><strong>🏮 '+escapeIslandText(parsed.title)+'</strong>'+adoptedBadge+'</div>'
      +'<small class="growth-muted">来自 '+escapeIslandText(parsed.senderName)+(m.date?' · '+escapeIslandText(m.date):'')+'</small>'
      +'<p class="principle-norm-text">'+escapeIslandText(parsed.statement)+'</p>'
      +(parsed.reason?'<p class="growth-muted">家长寄语：'+escapeIslandText(parsed.reason)+'</p>':'')
      +((m.media||[]).length?'<div class="mailbox-msg-media">'+m.media.map(f=>principleButton('📎 '+f.name,'openDomainMedia('+JSON.stringify(f.id)+')',true)).join('')+'</div>':'')
      +'<div class="principles-toolbar">'
      +(linked
        ? principleButton('查看规范详情','closeGrowthDialog(\'jiafeng-inbox-dialog\');openPersonalPrinciple('+JSON.stringify(linked.id)+')',true)
        : principleButton('📥 收进考察期','adoptPrincipleProposalFromMail('+JSON.stringify(m.id)+')',false))
      +'</div></article>';
  }).join('')||'<p class="growth-muted">暂无家风传承邮件。请家长用绑定邮箱（'+escapeIslandText(cfg.parentEmail||'未配置')+'）给孩子邮箱（'+escapeIslandText(cfg.childEmail||'未配置')+'）发送主题以「家风：」或「家庭约定：」开头的邮件，然后点上方「🔄 拉取家风邮件」即可接收。</p>';
  host.innerHTML=statusHtml
    +(box.lastSyncError?'<p class="batch-error">'+escapeIslandText(box.lastSyncError)+'</p>':'')
    +'<div class="principles-toolbar">'
    +principleButton('🔄 拉取家风邮件','syncFamilyMailboxInbox({refreshPrinciples:true})',false)
    +(!cfg.configured?principleButton('⚙️ 配置邮箱','openFamilyMailSettings()',true):'')
    +'</div>'
    +'<div class="jiafeng-inbox-list">'+cardsHtml+'</div>';
}

function principleJiafengUnifiedBarHtml(){
  const pendingCount=jiafengInboundEmails().filter(m=>!m.adoptedForPrincipleId).length;
  return '<section class="principle-family-unified-bar">'
    +'<div class="principle-family-unified-info"><strong>🏮 家风传承 · 家长邮件直达考察期</strong><span>家长发送主题以「家风：」或「家庭约定：」开头的邮件，孩子收进考察期并在修身阁完成长期验证后沉淀为正式规范。</span></div>'
    +'<div class="principles-toolbar">'
    +principleButton('📬 查收家风邮件'+(pendingCount?' ('+pendingCount+' 封待收)':''),'openJiafengInboxModal()',false)
    +'</div></section>';
}

function refreshPrincipleList(){
  const list=document.getElementById('principle-list');if(!list)return;
  principleRenderIncomingProposals();
  principleRenderStageBar();
  const items=principleFilteredItems();
  principleRenderOriginStrip();
  principleRenderEightTabs(items);
  const pagesEl=document.getElementById('principle-pages');
  const probationWaiting=(growthData().principles||[]).filter(p=>!p.archived&&principleStage(p)==='probation').length;
  const stageHint=(principleListView==='formal'&&!items.length&&probationWaiting>0)
    ? '<div class="principle-probation-hint"><span>🔍 当前有 <strong>'+probationWaiting+'</strong> 条规范正在考察期等待长期实践验证，完成验证闭环后即可转入正式目录。</span>'+principleButton('查看考察期规范','setPrincipleView(\'probation\')',true)+'</div>'
    : '';

  if(principleStepFilter==='all'){
    if(pagesEl)pagesEl.innerHTML='';
    list.innerHTML=stageHint+'<div class="principles-eight-grid">'+principleStepKeys.map(key=>{
      const s=principleSteps[key],stepItems=items.filter(p=>p.step===key);
      const emptyMsg=key==='jiafeng'?'还没有家风传承条目，家长可通过亲子邮箱发送主题以「家风：」开头的邮件，孩子采纳后进入考察期验证。':principleListView==='formal'?'此篇虚席待撰，待长期实践验证后收录入卷。':'此篇当前暂无该状态下的行为规范。';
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
        +  principleButton('📖 展阅本篇','setPrincipleStepFilter('+JSON.stringify(key)+')',true)
        +'</footer>'
        +'</section>';
    }).join('')+'</div>';
    return;
  }

  const s=principleSteps[principleStepFilter],stepIdx=principleStepKeys.indexOf(principleStepFilter),totalSteps=principleStepKeys.length;
  const prevKey=principleStepKeys[(stepIdx+totalSteps-1)%totalSteps],nextKey=principleStepKeys[(stepIdx+1)%totalSteps];
  const stepItems=items.filter(p=>p.step===principleStepFilter);
  const emptySingle=principleStepFilter==='jiafeng'?'还没有家风传承条目：家长可通过亲子邮箱发送主题以「家风：」或「家庭约定：」开头的邮件，孩子收信采纳后自动进入考察期，完成修身阁长期规范验证后收入正式目录。':principleListView==='formal'?'这一目还没有通过实践验证的正式规范。请先从规划模块的复盘卡片沉淀，或接收家长邮件约定进入考察期，完成长期规范验证后即可收录入卷。':'这一目当前没有该状态下的行为规范。';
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
    +(stepItems.length?'<p class="principle-folio-hint">💡 点击篇中任意一条行为规范文字，即可弹出该规范的完整说明、出处、长期验证进度与操作。</p>':'')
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
function principleEntryProject(entry){
  const data=entry.data?.sourceSnapshot?.data||entry.data;
  return data?.projectId||data?.sourceProjectId||'';
}
function openPrincipleModuleFlow(pavilionId='all',defaultStep='',filterProjectId=''){
  const preSelected=new Set();
  if(filterProjectId){
    for(const e of currentHistoryEntries()){
      if(['record','achievement'].includes(e.kind)&&principleEntryProject(e)===filterProjectId){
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
  if(!msg.isPrincipleProposal||!isMailFromConfiguredParent(msg))return false;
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
  closeGrowthDialog('jiafeng-inbox-dialog');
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
    return ['record','achievement','collection'].includes(e.kind)&&validPavIds.has(pav)&&
      (!s.filterProjectId||principleEntryProject(e)===s.filterProjectId);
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

function principleVerificationPanelHtml(item){
  const state=getDomainState(),stage=principleStage(item),prog=principleVerificationProgress(state,item);
  if(stage==='formal'){
    return '<section class="principle-probation-box is-formal">'
      +'<h4>📜 已收入正式行为规范目录</h4>'
      +'<p>已通过长期规范实践验证（累计关联 <strong>'+Math.max(prog.recordIds.length,(item.verifiedRecordIds||[]).length)+'</strong> 条真实实践/评估/复盘记录'+(item.verifiedAt?'，转正日期：'+escapeIslandText(item.verifiedAt.slice(0,10)):'')+'）。</p>'
      +'</section>';
  }
  if(prog.mode==='structured'){
    const projExists=state.projects.some(p=>p.id===prog.projectId&&!p.moduleRemoved);
    const stepsHtml='<ul class="principle-verify-checklist">'
      +'<li class="'+(prog.practiceMet?'is-done':'')+'"><span>'+(prog.practiceMet?'✅':'⏳')+'</span><div><strong>1. 长期践行打卡（'+prog.days+' 天周期）</strong><small>已完成 '+prog.practiceCount+' / '+prog.requiredCount+' 次达标践行</small></div></li>'
      +'<li class="'+(prog.evalPassed?'is-done':prog.evalFailed?'is-warn':'')+'"><span>'+(prog.evalPassed?'✅':prog.evalFailed?'⚠️':'⏳')+'</span><div><strong>2. 考察达标评估</strong><small>'+(prog.evalPassed?'已通过目标评估（达标）':prog.evalFailed?'上次评估未达标，请复盘总结后继续践行或开启新一轮验证':'完成周期践行后在脑图评估节点对照目标验收')+'</small></div></li>'
      +'<li class="'+(prog.reviewDone?'is-done':'')+'"><span>'+(prog.reviewDone?'✅':'⏳')+'</span><div><strong>3. 验证复盘沉淀</strong><small>'+(prog.reviewDone?'已完成考察期复盘总结':'评估完成后在复盘节点写下体会与收获')+'</small></div></li>'
      +'</ul>';
    return '<section class="principle-probation-box">'
      +'<h4>🔍 考察期长期规范验证进度</h4>'
      +stepsHtml
      +(prog.ready
        ? '<p>🎉 这条考察期规范已完成长期践行、目标评估达标与验证复盘，满足转正条件！</p><div class="principles-toolbar">'+principleButton('✅ 通过长期验证 · 转入正式行为规范目录','promotePersonalPrincipleToFormal('+JSON.stringify(item.id)+')',false)+(projExists?principleButton('🗺️ 打开修身阁验证脑图','closeGrowthDialog(\'principle-detail\');enterTertiaryWorkspace('+JSON.stringify(prog.projectId)+')',true):'')+'</div>'
        : '<p>验证一条行为规范需要完整的「目标 → 长期践行 → 评估达标 → 复盘」闭环，全部达成后即可正式沉淀入目录。</p><div class="principles-toolbar">'+(projExists?principleButton('🗺️ 打开修身阁验证脑图','closeGrowthDialog(\'principle-detail\');enterTertiaryWorkspace('+JSON.stringify(prog.projectId)+')',false):'')+principleButton('🧪 开启新一轮验证计划','openPrincipleAction('+JSON.stringify(item.id)+')',true)+'</div>')
      +'</section>';
  }
  if(prog.mode==='legacy'&&prog.ready){
    return '<section class="principle-probation-box">'
      +'<h4>🔍 考察期实践验证进度</h4>'
      +'<p>🎉 已完成 <strong>'+prog.practiceCount+'</strong> 次真实实践打卡，满足转正条件！</p>'
      +'<div class="principles-toolbar">'+principleButton('✅ 通过实践验证 · 转入正式行为规范目录','promotePersonalPrincipleToFormal('+JSON.stringify(item.id)+')',false)+principleButton('🧪 安排长期规范验证','openPrincipleAction('+JSON.stringify(item.id)+')',true)+'</div>'
      +'</section>';
  }
  return '<section class="principle-probation-box">'
    +'<h4>🔍 考察期长期规范验证</h4>'
    +'<p>每条行为规范与家风初次进入都须经过长期、规范的实践验证：点击下方按钮将在 <strong>修身阁</strong> 自动创建包含「🎯 验证目标 → 🔁 长期践行打卡 → 🏁 考察达标评估 → 📝 验证复盘沉淀」四步闭环的脑图项目，达标并完成复盘后即可沉淀为正式行为规范。</p>'
    +'<div class="principles-toolbar">'+principleButton('🧪 安排长期实践验证（生成四步脑图）','openPrincipleAction('+JSON.stringify(item.id)+')',false)+'</div>'
    +'</section>';
}

function openPersonalPrinciple(id,revisionId=''){
  const item=principleItem(id);if(!item){showIslandToast('没有找到这条个人行为规范。');return false;}
  const value=revisionId&&revisionId!==item.revisionId?item.versions.find(v=>v.revisionId===revisionId):item;
  if(!value){showIslandToast('没有找到当时的规范版本。');return false;}
  principleDetailSession={id,revisionId};const old=value!==item,s=principleSteps[value.step]||principleSteps.xiushen;
  const stage=principleStage(item);
  const probationPanel=(!old&&!item.archived)?principleVerificationPanelHtml(item):'';
  principleDialog('principle-detail',old?'实践发生时的规范版本':'📜 个人行为规范 · 详阅',
    '<div class="principle-norm-top"><div class="principle-norm-meta">'+principleOriginBadgeHtml(value)+'<span>'+s.icon+' 第'+s.order+'目 · '+escapeIslandText(s.name)+'</span><span>'+escapeIslandText(value.date)+'</span></div>'+principleStageBadgeHtml(item,old)+'</div>'
    +'<h3>'+escapeIslandText(value.title)+'</h3>'
    +'<p class="principle-child-plain">'+escapeIslandText(s.childPlain)+'</p>'
    +'<p class="principle-story">'+escapeIslandText(value.statement)+'</p>'
    +(item.sourceMailFrom?'<p class="growth-muted">📮 家长邮件来源：'+escapeIslandText(item.sourceMailFrom)+'</p>':'')
    +((value.media||[]).length?'<div class="mailbox-msg-media">'+(value.media||[]).map(m=>principleButton('📎 '+m.name,'openDomainMedia('+JSON.stringify(m.id)+')',true)).join('')+'</div>':'')
    +(value.classicQuote?'<blockquote class="principle-inline-quote">📜 寄语：'+escapeIslandText(value.classicQuote)+'</blockquote>':'')
    +(value.reason?'<h3>为什么这样定</h3><p class="principle-story">'+escapeIslandText(value.reason)+'</p>':'')
    +(value.question?'<h3>还想继续了解</h3><p>'+escapeIslandText(value.question)+'</p>':'')
    +probationPanel
    +'<div class="principles-toolbar">'
    +  (old?principleButton('看看现在的规范','openPersonalPrinciple('+JSON.stringify(id)+')')
        :principleButton('回看并修订','openPrincipleEditor('+JSON.stringify(id)+')'))
        +(!item.archived&&stage==='formal'?principleButton('安排巩固实践','openPrincipleAction('+JSON.stringify(id)+')'):'')
        +principleButton('📮 寄信告知爸爸妈妈','closeGrowthDialog(\'principle-detail\');openShareItemByMail('+JSON.stringify({category:'principle',dialogTitle:'📮 把这条行为规范寄给爸爸妈妈',subject:'行为规范进展汇报：《'+value.title+'》（'+(stage==='formal'?'已转入正式目录':'考察期验证中')+'）',body:'爸爸妈妈好！\n关于我们在「'+s.name+'」下确立的行为规范《'+value.title+'》（当前状态：'+(stage==='formal'?'正式行为规范':'考察期 · 正在修身阁进行长期规范验证')+'）：\n\n'+value.statement+'\n\n写信和你们分享我的进展！',media:value.media||[]})+')',true)
        +principleButton(item.archived?'恢复这条规范':'先收起来','archivePersonalPrinciple('+JSON.stringify(id)+','+!item.archived+')')
    +'</div>'
    +'<h3>沉淀来源</h3>'+((value.sourceRefs||[]).map(principleReferenceHtml).join('')||(item.sourceMailFrom?'<p class="growth-muted">来自家长邮件家风传承（'+escapeIslandText(item.sourceMailFrom)+'）。</p>':'<p class="growth-muted">来自规划模块沉淀。</p>'))
    +'<h3>考察与验证项目</h3>'+((item.actionRefs||[]).filter(r=>!old||r.principleRevisionId===revisionId).map(r=>principleButton('🗺️ 查看验证项目与记录'+(r.verificationDays?'（'+r.verificationDays+'天）':''),'openPrincipleActionHistory('+JSON.stringify(id)+','+JSON.stringify(r.requestId)+')')).join('')||'<p class="growth-muted">还没有安排考察验证计划。点击上方按钮即可在修身阁生成四步验证脑图。</p>')
    +(!old&&item.versions.length?'<details><summary>之前的修订版本 · '+item.versions.length+' 版</summary>'+item.versions.map(v=>principleButton(v.date+' · '+v.title,'openPersonalPrinciple('+JSON.stringify(id)+','+JSON.stringify(v.revisionId)+')')).join('')+'</details>':''));
  return true;
}

function archivePersonalPrinciple(id,archived){const item=principleItem(id);if(!item)return false;item.archived=archived;item.lifecycleUpdatedAt=new Date().toISOString();domainEvent(archived?'principle.archived':'principle.restored',id,archived?'暂时收起一条个人行为规范':'恢复一条个人行为规范');refreshPrincipleList();openPersonalPrinciple(id);return true;}
function syncPrincipleActionPreset(daysVal){
  const daysEl=document.getElementById('principle-action-days'),freqEl=document.getElementById('principle-action-freq'),reqEl=document.getElementById('principle-action-required');
  if(daysVal&&daysEl)daysEl.value=String(daysVal);
  const d=Math.max(3,Math.min(90,Math.round(Number(daysEl?.value)||7))),f=freqEl?.value||'daily';
  if(reqEl)reqEl.value=String(principleDefaultRequiredCount(d,f));
}
function openPrincipleAction(id){
  if(!planningWriteAllowed())return false;
  const item=principleItem(id);if(!item||item.archived)return false;
  principleActionSession={id,revisionId:item.revisionId,requestId:domainId('principle-practice')};
  const defaultTitle=String(item.title||'').trim().slice(0,26);
  const defaultDays=7,defaultReq=principleDefaultRequiredCount(defaultDays,'daily');
  principleDialog('principle-action-dialog',principleStage(item)==='probation'?'🧪 安排长期规范验证计划（四步脑图）':'安排巩固实践计划（四步脑图）',
    '<p>来自行为规范：<strong>'+escapeIslandText(item.title)+'</strong></p>'
    +'<p class="growth-muted">将在 <strong>修身阁</strong> 自动生成规范的四步验证脑图：<strong>🎯 验证目标 → 🔁 长期践行打卡 → 🏁 考察达标评估 → 📝 验证复盘沉淀</strong>，完成长期践行、评估达标并复盘后即可沉淀为正式行为规范。</p>'
    +growthInput('principle-action-title','长期践行行动名称（2～30字）',defaultTitle,'text')
    +'<div class="principle-preset-chips"><span>推荐周期：</span>'
    +[7,14,21,30].map(d=>'<button type="button" class="modal-3d-btn parchment principle-preset-chip" onclick="syncPrincipleActionPreset('+d+')">'+d+' 天</button>').join('')
    +'</div>'
    +'<div class="growth-two-col">'
    +growthInput('principle-action-date','开始日期',domainDate(),'date')
    +growthInput('principle-action-days','考察周期（3～90天）',defaultDays,'number')
    +'</div>'
    +'<div class="growth-two-col">'
    +'<label class="growth-field">践行频率<select id="principle-action-freq" onchange="syncPrincipleActionPreset()"><option value="daily">每天践行</option><option value="weekdays">工作日践行</option><option value="weekly">每周践行</option></select></label>'
    +growthInput('principle-action-required','达标最少践行次数',defaultReq,'number')
    +'</div>'
    +'<p id="principle-action-error" class="batch-error" role="alert"></p>'
    +principleButton('放入修身阁计划（生成四步脑图）','submitPrincipleAction()',false));
  const titleInput=document.getElementById('principle-action-title');if(titleInput){titleInput.maxLength=30;titleInput.placeholder='例如：每天按约定先完成作业再玩（2～30字）';titleInput.focus();}
  const dateInput=document.getElementById('principle-action-date');if(dateInput)dateInput.min=domainDate();
  const daysInput=document.getElementById('principle-action-days');if(daysInput){daysInput.min=3;daysInput.max=90;daysInput.addEventListener('change',()=>syncPrincipleActionPreset());}
  const reqInput=document.getElementById('principle-action-required');if(reqInput){reqInput.min=1;reqInput.max=90;}
  return true;
}
function submitPrincipleAction(){
  if(!principleActionSession||!planningWriteAllowed())return false;
  const s=principleActionSession;let result;
  try{
    result=createPrinciplePractice(getDomainState(),s.id,s.revisionId,{
      id:s.requestId,
      title:document.getElementById('principle-action-title')?.value||'',
      date:document.getElementById('principle-action-date')?.value||'',
      days:document.getElementById('principle-action-days')?.value,
      frequency:document.getElementById('principle-action-freq')?.value||'daily',
      requiredCount:document.getElementById('principle-action-required')?.value
    });
  }catch(error){
    const errEl=document.getElementById('principle-action-error');if(errEl)errEl.textContent=error.message;
    showIslandToast(error.message);return false;
  }
  if(result.created){
    window.PROJECT_CANVAS_STORE[result.project.id]={nodes:result.nodes||[result.node],edges:result.edges||[],cardsHtml:''};
    domainEvent('principle.practice-planned',s.id,'为行为规范安排四步长期验证计划（'+result.reference.verificationDays+'天）',{projectId:result.project.id,nodeId:result.node.id,principleId:s.id});
  }
  closeGrowthDialog('principle-action-dialog');principleActionSession=null;
  refreshDomainProjections();renderGanttChart();refreshPrincipleList();
  if(typeof updatePavilionBadges==='function')updatePavilionBadges();
  openPersonalPrinciple(s.id);
  showIslandToast('✅ 已在修身阁生成四步验证脑图（目标→践行→评估→复盘），可随时打开脑图查看或从首页开始践行！');
  return result.reference;
}
function openPrincipleActionHistory(id,requestId){
  const item=principleItem(id),ref=item?.actionRefs.find(r=>r.requestId===requestId);if(!ref)return false;
  const state=getDomainState(),project=state.projects.find(p=>p.id===ref.projectId);
  const trackedNodeIds=new Set([ref.nodeId,ref.evalNodeId,ref.reviewNodeId].filter(Boolean));
  const records=state.records.filter(r=>r.projectId===ref.projectId&&trackedNodeIds.has(r.nodeId));
  const status=!project?'来源项目当前不可用':project.moduleRemoved?'所属模块已删除':project.isArchived?'项目已归档':({paused:'项目已暂停',ended:'已结束探索'}[project.status]||'进行中');
  principleDialog('principle-action-history','长期验证项目与原始记录',
    '<p><strong>'+escapeIslandText(project?.title||'考察验证项目')+'</strong> · '+status+(ref.verificationDays?' · '+ref.verificationDays+' 天周期（要求 ≥'+ref.requiredPracticeCount+' 次践行）':'')+'</p>'
    +'<div class="principles-toolbar">'
    +principleButton('看看当时的规范版本','openPersonalPrinciple('+JSON.stringify(id)+','+JSON.stringify(ref.principleRevisionId)+')',true)
    +(project?principleButton('🗺️ 打开修身阁四步脑图','closeGrowthDialog(\'principle-action-history\');closeGrowthDialog(\'principle-detail\');enterTertiaryWorkspace('+JSON.stringify(ref.projectId)+')',false):'')
    +'</div>'
    +records.map(r=>'<article class="principle-source"><p>'+escapeIslandText(r.date+' · '+(r.nodeId===ref.evalNodeId?(r.goalAchieved?'🏁 目标评估：已达标':'🏁 目标评估：未达标'):r.nodeId===ref.reviewNodeId?'📝 验证复盘完成':r.validated?'✓ 践行打卡通过':r.outcome==='attempted'?'一次真实尝试':'以前的记录'))+'</p><p>'+escapeIslandText(r.reflection||'')+'</p>'+principleButton('查看原始记录','openDomainRecord('+JSON.stringify(r.id)+')')+'</article>').join('')
    +(records.length?'':'<p class="growth-muted">还没有实际打卡记录。请前往修身阁脑图查看四步安排，或直接从首页开始每日践行打卡。</p>'));
  return true;
}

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
