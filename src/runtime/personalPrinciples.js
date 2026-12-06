// Personal Behavior Code (个人行为规范): Great Learning 8-chapter storybook code grown from
// 1) Classics inquiry + practice, 2) 4 planning modules' real experiences, and 3) daily reflections/family dialogue.
let principleEditorSession=null,principleActionSession=null,principleListView='active',principleListPage=0,principleDetailSession=null;
let principleStepFilter='all',principleOriginFilter='all',principleModuleSession=null;
const principleStepKeys=Object.keys(principleSteps);
const principlePavilionDefaultStep={study:'gewu',dojo:'xiushen',cognition:'zhizhi',cultivation:'chengyi'};

function principleButton(label,action,secondary=true){return moduleManagementAction(label,action,secondary);}
function principleDialog(id,title,content){const modal=moduleManagementDialog(id,title,content);modal.classList.add('principle-dialog');modal.querySelector('.wb-icon').textContent='📜';return modal;}
function principleItem(id){return growthData().principles.find(p=>p.id===id);}

function principleAllSources(){
  const base=currentHistoryEntries().filter(e=>e.kind!=='principle');
  const inquiries=(window.INQUIRY_POOL_STATE||[]).filter(i=>i&&i.id).map(i=>({
    key:'inquiry:'+i.id,kind:'inquiry',id:i.id,
    date:domainValidDate(i.date)?i.date:domainDate(),
    title:String(i.question||'一次古籍寻答'),
    topic:'cultivation',
    pavilionId:'cultivation',
    body:[i.guide,i.classicFull||i.classic].filter(Boolean).join('\n'),
    status:i.resolutionStatus==='resolved'?'passed':'recorded',
    data:i
  }));
  return [...base,...inquiries].sort((a,b)=>String(b.date).localeCompare(String(a.date))||a.key.localeCompare(b.key));
}

function principleOriginBadgeHtml(item){
  const origin=principleOriginMeta[item.formationOrigin]||principleOriginMeta.daily_reflection;
  const pav=item.sourcePavilion&&PAVILION_META[item.sourcePavilion];
  const label=item.formationOrigin==='module_summary'&&pav?(pav.icon+' '+pav.name+'归纳'):(origin.icon+' '+origin.short);
  return '<span class="principle-origin-pill is-'+escapeIslandText(item.formationOrigin||'daily_reflection')+'">'+escapeIslandText(label)+'</span>';
}

function principleReferenceHtml(ref){
  const exists=principleAllSources().some(e=>e.kind===ref.kind&&e.id===ref.id);
  const pav=ref.pavilionId&&PAVILION_META[ref.pavilionId];
  return '<article class="principle-source"><small>'+escapeIslandText(ref.date+' · '+(historyKindNames[ref.kind]||ref.kind)+(pav?' · '+pav.icon+' '+pav.name:''))+'</small><p>'+escapeIslandText(ref.title||'当时的来源')+'</p>'+(exists?principleButton('查看来源','openManagedHistoryItem('+JSON.stringify(ref.kind+':'+ref.id)+')'):'<p class="growth-muted">来源当前不可用，保留当时的名称与关联。</p>')+'</article>';
}

function principleFilteredItems(){
  return (growthData().principles||[]).filter(p=>{
    if(!!p.archived!==(principleListView==='archived'))return false;
    if(principleOriginFilter!=='all'&&(p.formationOrigin||'daily_reflection')!==principleOriginFilter)return false;
    return true;
  });
}

function principlePlanningPavilions(){
  const core=['study','dojo','cognition','cultivation'];
  const custom=Object.keys(PAVILION_META).filter(k=>k.startsWith('custom-')&&!PAVILION_META[k]?.deleted);
  return [...core,...custom].map(id=>({id,meta:PAVILION_META[id]||{name:id,icon:'🧭'}}));
}

renderTreeSpecializedWorkspace=function(){
  return '<section id="principles-workspace" class="principles-workspace">'
    +'<header class="principles-book-hero">'
    +'  <div class="principles-book-hero-copy">'
    +'    <div class="principles-book-eyebrow"><span>📜 个人行为规范</span><span class="principles-vermilion-seal">立身之本 · 八目归宗</span></div>'
    +'    <h2>我的行为规范法典</h2>'
    +'    <p>规范不是凭空规定的条文——从<strong>古籍寻答+实践</strong>与<strong>四大模块真实经历</strong>中归纳沉淀，本页专注查阅，不设日常打卡。</p>'
    +'  </div>'
    +'  <div class="principles-book-hero-actions">'
    +     principleButton('📖 古籍寻答 + 实践沉淀','openPrincipleClassicFlow()',false)
    +     principleButton('🧭 四大模块经历归纳','openPrincipleModuleFlow(\'all\')',true)
    +'  </div>'
    +'</header>'
    +'<div id="principles-origin-strip" class="principles-origin-strip" role="group" aria-label="按形成来源筛选"></div>'
    +'<nav id="daxue-eight-tabs" class="principles-eight-tabs" aria-label="《大学》八目导航"></nav>'
    +'<div id="principle-list"></div>'
    +'<div id="principle-pages" class="batch-pagination"></div>'
    +'<footer class="principles-footer-bar">'
    +   principleButton('📜 我们的家庭约定与共同修复','openFamilyPactModal()',true)
    +   principleButton('🔍 《大学》三纲八目全息导读','openPrincipleClassicsGuide()',true)
    +'</footer>'
    +'</section>';
}

function setPrincipleView(view){principleListView=view==='archived'?'archived':'active';principleListPage=0;refreshPrincipleList();}
function setPrinciplePage(delta){principleListPage+=delta;refreshPrincipleList();}
function setPrincipleStepFilter(step){principleStepFilter=step==='all'||principleSteps[step]?step:'all';principleListPage=0;refreshPrincipleList();}
function setPrincipleOriginFilter(origin){principleOriginFilter=origin==='all'||principleOriginMeta[origin]?origin:'all';principleListPage=0;refreshPrincipleList();}

function principleRenderOriginStrip(){
  const strip=document.getElementById('principles-origin-strip');if(!strip)return;
  const all=growthData().principles||[];
  const active=all.filter(p=>!p.archived),archived=all.filter(p=>!!p.archived);
  const pool=principleListView==='archived'?archived:active;
  const countBy=key=>pool.filter(p=>(p.formationOrigin||'daily_reflection')===key).length;
  const chip=(key,label,count)=>'<button type="button" class="modal-3d-btn parchment principle-filter-chip" aria-pressed="'+(principleOriginFilter===key)+'" onclick="setPrincipleOriginFilter('+escapeIslandText(JSON.stringify(key))+')">'+escapeIslandText(label)+' <strong>'+count+'</strong></button>';
  strip.innerHTML='<div class="principles-origin-chips">'
    +chip('all','📜 全部来源',pool.length)
    +chip('classics_practice','📖 古籍+实践',countBy('classics_practice'))
    +chip('module_summary','🧭 四大模块归纳',countBy('module_summary'))
    +chip('daily_reflection','🌱 日常感悟',countBy('daily_reflection'))
    +'</div><div class="principles-status-switch">'
    +'<button type="button" class="modal-3d-btn parchment principle-filter-chip" aria-pressed="'+(principleListView==='active')+'" onclick="setPrincipleView(\'active\')">生效中 '+active.length+'</button>'
    +'<button type="button" class="modal-3d-btn parchment principle-filter-chip" aria-pressed="'+(principleListView==='archived')+'" onclick="setPrincipleView(\'archived\')">已收起 '+archived.length+'</button>'
    +'</div>';
}

function principleRenderEightTabs(items){
  const tabs=document.getElementById('daxue-eight-tabs');if(!tabs)return;
  const pill=(key,label,count)=>'<button type="button" class="modal-3d-btn parchment principle-eight-pill" aria-pressed="'+(principleStepFilter===key)+'" onclick="setPrincipleStepFilter('+escapeIslandText(JSON.stringify(key))+')">'+escapeIslandText(label)+(count?' <span class="principle-pill-count">'+count+'</span>':'')+'</button>';
  tabs.innerHTML=pill('all','📜 八目全景',items.length)+principleStepKeys.map(key=>{
    const s=principleSteps[key],count=items.filter(p=>p.step===key).length;
    return pill(key,s.icon+' '+s.order+'.'+s.name,count);
  }).join('');
}

function principleCardCompactHtml(p){
  return '<article class="principle-norm-item" onclick="openPersonalPrinciple('+escapeIslandText(JSON.stringify(p.id))+')">'
    +'<div class="principle-norm-top"><strong>'+escapeIslandText(p.title)+'</strong><span class="principle-stamp">已确立 ✓</span></div>'
    +'<p class="principle-norm-text">'+escapeIslandText(p.statement.slice(0,90))+(p.statement.length>90?'…':'')+'</p>'
    +'<div class="principle-norm-meta">'+principleOriginBadgeHtml(p)+'<span>'+escapeIslandText(p.date)+'</span><span>'+p.sourceRefs.length+' 条经历 · '+p.actionRefs.length+' 次实践</span></div>'
    +'</article>';
}

function refreshPrincipleList(){
  const list=document.getElementById('principle-list');if(!list)return;
  const items=principleFilteredItems();
  principleRenderOriginStrip();
  principleRenderEightTabs(items);
  const pagesEl=document.getElementById('principle-pages');

  if(principleStepFilter==='all'){
    if(pagesEl)pagesEl.innerHTML='';
    list.innerHTML='<div class="principles-eight-grid">'+principleStepKeys.map(key=>{
      const s=principleSteps[key],stepItems=items.filter(p=>p.step===key);
      return '<section class="principle-chapter-card" data-step="'+key+'">'
        +'<header class="principle-chapter-head">'
        +'  <div><span class="principle-chapter-layer">'+escapeIslandText(s.layer)+'</span><h3>'+s.icon+' 第'+s.order+'目 · '+escapeIslandText(s.name)+'</h3></div>'
        +'  <span class="principle-chapter-badge">'+(stepItems.length?stepItems.length+' 条规范':'待沉淀')+'</span>'
        +'</header>'
        +'<p class="principle-child-plain">'+escapeIslandText(s.childPlain)+'</p>'
        +'<details class="principle-classic-fold"><summary>📜 读一句《大学》原话</summary><blockquote>“'+escapeIslandText(s.classicQuote)+'”</blockquote><p class="growth-muted">生活小例子：'+escapeIslandText(s.lifeExample)+'</p></details>'
        +'<div class="principle-chapter-items">'
        +  (stepItems.length?stepItems.slice(0,3).map(principleCardCompactHtml).join('')+(stepItems.length>3?'<p class="growth-muted">还有 '+(stepItems.length-3)+' 条，点下方“看这一目”查看全部。</p>':''):'<p class="principle-chapter-empty">还没有归入“'+escapeIslandText(s.name)+'”的规范，可以从古籍实践或四大模块经历里慢慢沉淀。</p>')
        +'</div>'
        +'<footer class="principle-chapter-foot">'
        +  principleButton('📖 看这一目','setPrincipleStepFilter('+JSON.stringify(key)+')',true)
        +  principleButton('＋ 沉淀到这一目','openPrincipleEditor(\'\',\'\','+JSON.stringify(key)+')',true)
        +'</footer>'
        +'</section>';
    }).join('')+'</div>';
    return;
  }

  const s=principleSteps[principleStepFilter],stepIdx=principleStepKeys.indexOf(principleStepFilter);
  const prevKey=principleStepKeys[(stepIdx+7)%8],nextKey=principleStepKeys[(stepIdx+1)%8];
  const stepItems=items.filter(p=>p.step===principleStepFilter);
  const pages=Math.max(1,Math.ceil(stepItems.length/8));principleListPage=Math.max(0,Math.min(principleListPage,pages-1));
  list.innerHTML='<div class="principles-single-stage">'
    +'<section class="principle-single-banner">'
    +'  <div class="principle-single-top">'
    +'    <div><span class="principle-chapter-layer">'+escapeIslandText(s.layer)+' · 第'+s.order+'目</span><h3>'+s.icon+' '+escapeIslandText(s.name)+' · '+escapeIslandText(s.label)+'</h3><p class="principle-child-plain">'+escapeIslandText(s.childPlain)+'</p></div>'
    +'    <div class="principle-single-nav">'+principleButton('◀️ '+principleSteps[prevKey].name,'setPrincipleStepFilter('+JSON.stringify(prevKey)+')',true)+principleButton('📜 全景','setPrincipleStepFilter(\'all\')',true)+principleButton(principleSteps[nextKey].name+' ▶️','setPrincipleStepFilter('+JSON.stringify(nextKey)+')',true)+'</div>'
    +'  </div>'
    +'  <details class="principle-classic-fold"><summary>📜 《大学》原话与生活小例子</summary><blockquote>“'+escapeIslandText(s.classicQuote)+'”</blockquote><p>生活小例子：'+escapeIslandText(s.lifeExample)+'</p></details>'
    +'</section>'
    +(stepItems.length?stepItems.slice(principleListPage*8,(principleListPage+1)*8).map(p=>'<article class="principle-card">'
      +'<div class="principle-norm-top"><div class="principle-norm-meta">'+principleOriginBadgeHtml(p)+'<small>'+escapeIslandText(p.date)+'</small></div><span class="principle-stamp">'+(p.archived?'已收起':'已确立 ✓')+'</span></div>'
      +'<h3>'+escapeIslandText(p.title)+'</h3>'
      +'<p class="principle-story">'+escapeIslandText(p.statement)+'</p>'
      +(p.classicQuote?'<blockquote class="principle-inline-quote">📜 '+escapeIslandText(p.classicQuote)+'</blockquote>':'')
      +'<p class="growth-muted">'+p.sourceRefs.length+' 条关联经历 · '+p.actionRefs.length+' 次实践行动</p>'
      +'<div class="principles-toolbar">'+principleButton('详阅与回看','openPersonalPrinciple('+JSON.stringify(p.id)+')',true)+(!p.archived?principleButton('安排一次小实践','openPrincipleAction('+JSON.stringify(p.id)+')',true):'')+'</div>'
      +'</article>').join('')
      :'<div class="note-card-box principle-empty-stage"><p>这一目还没有沉淀下来的行为规范。可以从下面的真实源头里慢慢归纳：</p><div class="principles-toolbar">'+principleButton('📖 古籍寻答 + 实践沉淀','openPrincipleClassicFlow('+JSON.stringify(principleStepFilter)+')',false)+principleButton('🧭 四大模块经历归纳','openPrincipleModuleFlow(\'all\','+JSON.stringify(principleStepFilter)+')',true)+principleButton('✏️ 直接写一条归入这一目','openPrincipleEditor(\'\',\'\','+JSON.stringify(principleStepFilter)+')',true)+'</div></div>')
    +'</div>';
  if(pagesEl)pagesEl.innerHTML=pages>1?(principleButton('上一页','setPrinciplePage(-1)')+'<span>第 '+(principleListPage+1)+' / '+pages+' 页</span>'+principleButton('下一页','setPrinciplePage(1)')):'';
}

function openPrincipleClassicsGuide(){
  principleDialog('principle-classics-guide','《大学》三纲八目 · 儿童双语导读',
    '<p>《大学》用“三纲八目”帮助我们从认识自己开始，一步步成长为诚实、勇敢、关心家人与世界的人。八目可以从任何一目开始，不是打分表。</p>'
    +'<h3>三纲领 · 成长的三个方向</h3>'
    +'<div class="principle-guides">'+principleGuides.map(g=>'<article><strong>'+g.icon+' '+escapeIslandText(g.name)+'</strong><p class="principle-child-plain">'+escapeIslandText(g.plain)+'</p><p class="growth-muted">'+escapeIslandText(g.meaning)+'</p></article>').join('')+'</div>'
    +'<h3>八条目 · 行为规范的八大维度</h3>'
    +'<div class="principle-step-grid">'+principleStepKeys.map(key=>{const s=principleSteps[key];return '<article><span class="principle-chapter-layer">'+escapeIslandText(s.layer)+'</span><h3>'+s.icon+' '+s.order+'.'+escapeIslandText(s.name)+'</h3><p class="principle-child-plain">'+escapeIslandText(s.childPlain)+'</p><details class="principle-classic-fold"><summary>原话与例子</summary><blockquote>“'+escapeIslandText(s.classicQuote)+'”</blockquote><p>'+escapeIslandText(s.lifeExample)+'</p></details><div class="principles-toolbar">'+principleButton('看这一目','closeGrowthDialog(\'principle-classics-guide\');setPrincipleStepFilter('+JSON.stringify(key)+')',true)+principleButton('从这里沉淀规范','closeGrowthDialog(\'principle-classics-guide\');openPrincipleEditor(\'\',\'\','+JSON.stringify(key)+',\'classics_practice\')',true)+'</div></article>';}).join('')+'</div>'
    +'<p class="growth-muted">原典参考：<a href="https://www.edb.gov.hk/attachment/tc/curriculum-development/kla/chi-edu/resources/secondary-edu/lang/culture/B001.pdf" target="_blank" rel="noopener noreferrer">《大学》节录与讨论资料</a></p>');
}

function openPrincipleClassicFlow(defaultStep='xiushen'){
  const inquiries=window.INQUIRY_POOL_STATE||[],state=getDomainState();
  const rows=inquiries.map(inq=>{
    const project=inq.linkedProjectId&&state.projects.find(p=>p.id===inq.linkedProjectId);
    const records=project?state.records.filter(r=>r.projectId===project.id):[];
    return '<article class="principle-source">'
      +'<small>'+escapeIslandText((inq.date||domainDate())+' · '+(inq.cat||'古籍寻答')+(records.length?' · 已实践 '+records.length+' 次':''))+'</small>'
      +'<h4>'+escapeIslandText(inq.question)+'</h4>'
      +(inq.classicFull||inq.classic?'<blockquote class="principle-inline-quote">📜 '+escapeIslandText(inq.classicFull||inq.classic)+'</blockquote>':'')
      +'<p class="growth-muted">'+escapeIslandText(inq.guide||'')+'</p>'
      +principleButton('📜 把这次寻答与实践沉淀为规范','closeGrowthDialog(\'principle-classic-flow\');openPrincipleFromInquiry('+JSON.stringify(inq.id)+','+JSON.stringify(defaultStep)+')',false)
      +'</article>';
  }).join('');
  principleDialog('principle-classic-flow','📖 古籍寻答 + 实践沉淀',
    '<p>遇到困惑时，先在古籍里找启发、在生活中试一试，再把真正认同的收获沉淀为一条行为规范。</p>'
    +'<div class="principles-toolbar">'
    +  principleButton('❓ 去古籍寻答（问道池）','closeGrowthDialog(\'principle-classic-flow\');openInquiryModal()',true)
    +  principleButton('✏️ 刚读完古籍，直接记一条规范','closeGrowthDialog(\'principle-classic-flow\');openPrincipleEditor(\'\',\'\','+JSON.stringify(defaultStep)+',\'classics_practice\')',false)
    +'</div>'
    +'<h3>我记下的古籍寻答与实践（'+inquiries.length+'条）</h3>'
    +(rows||'<p class="growth-muted">还没有在“古籍寻答”里记下问题。可以先去记一个困惑，或者直接点击上方按钮写下刚从古籍中明白的道理。</p>'));
}

function openPrincipleFromInquiry(inquiryId,defaultStep=''){
  const inq=(window.INQUIRY_POOL_STATE||[]).find(i=>i.id===inquiryId);if(!inq)return false;
  if(typeof closeInquiryModal==='function')closeInquiryModal();
  const state=getDomainState(),keys=['inquiry:'+inq.id];
  if(inq.linkedProjectId){
    state.records.filter(r=>r.projectId===inq.linkedProjectId).slice(0,5).forEach(r=>keys.push('record:'+r.id));
  }
  const catStep={'同伴交往':'qijia','情绪自控':'zhengxin','学业毅力':'gewu','生活自律':'xiushen','观察世界':'gewu','辨别信息':'zhizhi','选择与责任':'chengyi'}[inq.cat]||defaultStep||'zhengxin';
  const quote=String(inq.classicFull||inq.classic||'').slice(0,280);
  return openPrincipleEditor('',keys,catStep,'classics_practice','cultivation',quote);
}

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
  principleDialog('principle-module-flow',proj?'🧭 从项目《'+proj.title+'》归纳行为规范':'🧭 从四大模块经历归纳行为规范',
    '<p>'+(proj?'已自动为你勾选了该项目里的 '+preSelected.size+' 条真实打卡/成果记录，可以直接调整后归纳成一条个人行为规范。':'先选一个成长场馆，勾出让你有收获的打卡、尝试、复盘或成果，再归纳成一条自己的行为规范。')+'</p>'
    +'<div id="principle-module-tabs" class="principles-origin-chips"></div>'
    +'<label class="growth-field">找一条经历<input id="principle-module-query" type="search" placeholder="输入关键词搜索…" oninput="filterPrincipleModuleFlow()"></label>'
    +'<div id="principle-module-items"></div>'
    +'<div class="principles-toolbar"><span id="principle-module-count" class="growth-muted"></span>'+principleButton('✨ 归纳所选经历为行为规范','submitPrincipleModuleSelection()',false)+'</div>');
  renderPrincipleModuleFlow();
  return true;
}
function openPrincipleFromWeekReview(weekId){
  const review=growthData().weeklyReviews.find(w=>w.id===weekId);if(!review)return false;
  closeGrowthDialog('growth-week-bridge');closeGrowthDialog('growth-week-dialog');
  const keys=['week:'+review.id,...(review.sourceRefs||[]).slice(0,5).map(r=>r.kind+':'+r.id)];
  return openPrincipleEditor('',keys,'xiushen','daily_reflection');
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
  }).join('')||'<p class="growth-muted">这个模块还没有留下的打卡、尝试或成果记录。完成任务或复盘后，它们会自动出现在这里供你归纳。</p>';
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

function openPrincipleEditor(id='',sourceKey='',step='xiushen',formationOrigin='',sourcePavilion='',classicQuote=''){
  const item=id?principleItem(id):null;if(id&&!item)return false;
  const saved=growthData().principleDraft,previous=saved&&(saved.id||'')===id?saved:null;
  const initKeys=Array.isArray(sourceKey)?sourceKey:(sourceKey?[sourceKey]:[]);
  const draft=previous||{
    id,title:item?.title||'',statement:item?.statement||'',reason:item?.reason||'',question:item?.question||'',
    step:item?.step||(principleSteps[step]?step:'xiushen'),
    formationOrigin:item?.formationOrigin||formationOrigin||'',
    sourcePavilion:item?.sourcePavilion||sourcePavilion||'',
    classicQuote:item?.classicQuote||classicQuote||'',
    media:Array.isArray(item?.media)?[...item.media]:[],
    sourceKeys:(item?.sourceRefs||[]).map(r=>r.kind+':'+r.id),
    expected:item?JSON.stringify(item):null
  };
  for(const k of initKeys)if(k&&!draft.sourceKeys.includes(k))draft.sourceKeys.push(k);
  if(formationOrigin&&!item)draft.formationOrigin=formationOrigin;
  if(sourcePavilion&&!item)draft.sourcePavilion=sourcePavilion;
  if(classicQuote&&!draft.classicQuote)draft.classicQuote=classicQuote;
  const effectiveOrigin=draft.formationOrigin||inferPrincipleOrigin(draft.sourceKeys.map(k=>({kind:k.split(':')[0],pavilionId:draft.sourcePavilion})),'',draft.sourcePavilion,draft.classicQuote).formationOrigin;
  principleEditorSession={...draft,formationOrigin:effectiveOrigin,sourceKeys:[...draft.sourceKeys],media:[...(draft.media||[])],query:'',page:0};

  const pavilions=principlePlanningPavilions();
  const modal=principleDialog('principle-editor',item?'修订我的行为规范':'沉淀一条个人行为规范',
    '<div class="growth-two-col">'
    +'<label class="growth-field">这条规范从哪里来？<select id="principle-origin" onchange="refreshPrincipleOriginField()">'+Object.entries(principleOriginMeta).map(([k,m])=>'<option value="'+k+'"'+(principleEditorSession.formationOrigin===k?' selected':'')+'>'+escapeIslandText(m.icon+' '+m.label)+'</option>').join('')+'</select></label>'
    +'<label class="growth-field">归入《大学》哪一目？<select id="principle-step" onchange="refreshPrinciplePrompt()">'+principleStepKeys.map(key=>{const s=principleSteps[key];return '<option value="'+key+'"'+(draft.step===key?' selected':'')+'>'+s.icon+' '+s.order+'.'+s.name+' · '+s.label+'</option>';}).join('')+'</select></label>'
    +'</div>'
    +'<p id="principle-prompt" class="growth-prompt"></p>'
    +'<label id="principle-pavilion-wrap" class="growth-field"'+(principleEditorSession.formationOrigin==='module_summary'?'':' hidden')+'>归纳自哪个模块？（选填）<select id="principle-pavilion" onchange="capturePrincipleDraft()"><option value="">综合多个模块 / 先不选</option>'+pavilions.map(p=>'<option value="'+escapeIslandText(p.id)+'"'+(principleEditorSession.sourcePavilion===p.id?' selected':'')+'>'+escapeIslandText(p.meta.icon+' '+p.meta.name)+'</option>').join('')+'</select></label>'
    +growthInput('principle-title','给这条规范起个名字（选填，留空自动取名）',draft.title,'text')
    +growthInput('principle-statement','我想守住的行为规范 / 明白的道理（或直接录一段语音/拍照片）：',draft.statement)
    +'<section class="mail-compose-media"><h4>🎙️ 语音说出规范或拍一张手写/画作卡片（选填）</h4>'+mediaPickerControls('principle','image/*,video/*,audio/*')+'<div id="principle-draft-media"></div></section>'
    +'<details'+(draft.classicQuote||principleEditorSession.formationOrigin==='classics_practice'?' open':'')+'><summary>📜 关联的古籍启发（选填）</summary>'+growthInput('principle-classic','触动我的古籍原话或出处（选填）',draft.classicQuote,'text')+'</details>'
    +'<details><summary>💭 为什么这样定？还有什么疑问？（选填）</summary>'+growthInput('principle-reason','为什么这样定？',draft.reason)+growthInput('principle-question','还想继续了解什么？',draft.question)+'</details>'
    +'<details'+(principleEditorSession.sourceKeys.length?' open':'')+'><summary>🔗 关联真实经历 / 古籍寻答（已选 '+principleEditorSession.sourceKeys.length+' 条）</summary><label class="growth-field">找一条经历<input id="principle-source-query" type="search" oninput="filterPrincipleSources()"></label><div id="principle-sources"></div><div id="principle-source-pages" class="batch-pagination"></div></details>'
    +'<p class="growth-muted">修改会保留之前的版本；关闭保留草稿。这是你自己的行为规范，不会自动改写家庭共同约定。</p>'
    +'<p id="principle-error" role="alert"></p>'
    +principleButton('📜 确立并保存这条规范','submitPersonalPrinciple()',false));
  modal.addEventListener('input',capturePrincipleDraft);modal.addEventListener('change',capturePrincipleDraft);
  refreshPrinciplePrompt();renderPrincipleSources();renderPrincipleDraftMedia();capturePrincipleDraft();
  if(item&&draft.expected!==JSON.stringify(item)){
    document.getElementById('principle-error').textContent='这条规范后来有变化。本次草稿仍保留，可以放下草稿并载入当前版本。';
    document.getElementById('principle-error').insertAdjacentHTML('afterend',principleButton('放下草稿，载入当前版本','reloadPrincipleEditor('+JSON.stringify(id)+')'));
  }
  return true;
}

function refreshPrincipleOriginField(){
  const origin=document.getElementById('principle-origin')?.value;
  const wrap=document.getElementById('principle-pavilion-wrap');
  if(wrap)wrap.hidden=origin!=='module_summary';
  capturePrincipleDraft();
}
function reloadPrincipleEditor(id){growthData().principleDraft=null;return openPrincipleEditor(id);}
function capturePrincipleDraft(){
  if(!principleEditorSession||!document.getElementById('principle-editor'))return;
  for(const [field,id] of [['title','principle-title'],['statement','principle-statement'],['reason','principle-reason'],['question','principle-question'],['step','principle-step'],['formationOrigin','principle-origin'],['sourcePavilion','principle-pavilion'],['classicQuote','principle-classic']]){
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
  capturePrincipleDraft();let item;
  try{item=savePersonalPrinciple(getDomainState(),principleEditorSession,principleAllSources(),principleEditorSession.expected);}
  catch(error){document.getElementById('principle-error').textContent=error.message;return false;}
  growthData().principleDraft=null;principleEditorSession=null;closeGrowthDialog('principle-editor');
  domainEvent('principle.saved',item.id,'确立一条个人行为规范：《'+item.title+'》',{principleId:item.id});
  refreshPrincipleList();openPersonalPrinciple(item.id);showIslandToast('好啦！这条个人行为规范已收入你的八目法典。');return item;
}

function openPersonalPrinciple(id,revisionId=''){
  const item=principleItem(id);if(!item){showIslandToast('没有找到这条个人行为规范。');return false;}
  const value=revisionId&&revisionId!==item.revisionId?item.versions.find(v=>v.revisionId===revisionId):item;
  if(!value){showIslandToast('没有找到当时的规范版本。');return false;}
  principleDetailSession={id,revisionId};const old=value!==item,s=principleSteps[value.step]||principleSteps.xiushen;
  principleDialog('principle-detail',old?'实践发生时的规范版本':'📜 个人行为规范 · 详阅',
    '<div class="principle-norm-top"><div class="principle-norm-meta">'+principleOriginBadgeHtml(value)+'<span>'+s.icon+' 第'+s.order+'目 · '+escapeIslandText(s.name)+'</span><span>'+escapeIslandText(value.date)+'</span></div><span class="principle-stamp">'+(old?'历史版本':item.archived?'已收起':'已确立 ✓')+'</span></div>'
    +'<h3>'+escapeIslandText(value.title)+'</h3>'
    +'<p class="principle-child-plain">'+escapeIslandText(s.childPlain)+'</p>'
    +'<p class="principle-story">'+escapeIslandText(value.statement)+'</p>'
    +((value.media||[]).length?'<div class="mailbox-msg-media">'+(value.media||[]).map(m=>principleButton('📎 '+m.name,'openDomainMedia('+JSON.stringify(m.id)+')',true)).join('')+'</div>':'')
    +(value.classicQuote?'<blockquote class="principle-inline-quote">📜 古籍启发：'+escapeIslandText(value.classicQuote)+'</blockquote>':'')
    +(value.reason?'<h3>为什么这样定</h3><p class="principle-story">'+escapeIslandText(value.reason)+'</p>':'')
    +(value.question?'<h3>还想继续了解</h3><p>'+escapeIslandText(value.question)+'</p>':'')
    +'<div class="principles-toolbar">'
    +  (old?principleButton('看看现在的规范','openPersonalPrinciple('+JSON.stringify(id)+')')
        :principleButton('回看并修订','openPrincipleEditor('+JSON.stringify(id)+')')
        +(!item.archived?principleButton('愿意试一个小实践','openPrincipleAction('+JSON.stringify(id)+')'):'')
        +principleButton('📮 寄信请爸爸妈妈见证','closeGrowthDialog(\'principle-detail\');openShareItemByMail('+JSON.stringify({category:'principle',dialogTitle:'📮 把这条行为规范寄给爸爸妈妈见证',subject:'我确立了一条个人行为规范：《'+value.title+'》',body:'爸爸妈妈好！\n我根据自己的经历和思考，在《大学》八目“'+s.name+'”下确立了一条新的个人行为规范：\n\n《'+value.title+'》\n'+value.statement+(value.classicQuote?'\n\n古籍启发：'+value.classicQuote:'')+'\n\n写信告诉你们，请帮我一起见证！',media:value.media||[]})+')',true)
        +principleButton(item.archived?'恢复这条规范':'先收起来','archivePersonalPrinciple('+JSON.stringify(id)+','+!item.archived+')'))
    +'</div>'
    +'<h3>沉淀来源（古籍寻答 / 四大模块经历）</h3>'+((value.sourceRefs||[]).map(principleReferenceHtml).join('')||'<p class="growth-muted">还没有关联来源，以后可以随时补充。</p>')
    +'<h3>真实实践与记录</h3>'+((item.actionRefs||[]).filter(r=>!old||r.principleRevisionId===revisionId).map(r=>principleButton('查看实践与原始记录','openPrincipleActionHistory('+JSON.stringify(id)+','+JSON.stringify(r.requestId)+')')).join('')||'<p class="growth-muted">还没有安排实践小行动。只留在这里时常翻看也可以。</p>')
    +(!old&&item.versions.length?'<details><summary>之前的修订版本 · '+item.versions.length+' 版</summary>'+item.versions.map(v=>principleButton(v.date+' · '+v.title,'openPersonalPrinciple('+JSON.stringify(id)+','+JSON.stringify(v.revisionId)+')')).join('')+'</details>':''));
  return true;
}

function archivePersonalPrinciple(id,archived){const item=principleItem(id);if(!item)return false;item.archived=archived;item.lifecycleUpdatedAt=new Date().toISOString();domainEvent(archived?'principle.archived':'principle.restored',id,archived?'暂时收起一条个人行为规范':'恢复一条个人行为规范');refreshPrincipleList();openPersonalPrinciple(id);return true;}
function openPrincipleAction(id){if(!planningWriteAllowed())return false;const item=principleItem(id);if(!item||item.archived)return false;principleActionSession={id,revisionId:item.revisionId,requestId:domainId('principle-practice')};principleDialog('principle-action','安排一次实践小行动','<p>来自行为规范：'+escapeIslandText(item.title)+'</p><p>会放进“修身阁”计划里，做完后可回来看真实记录，不会自动变成强迫打分。</p>'+growthInput('principle-action-title','我愿意先试一件什么小事？','','text')+growthInput('principle-action-date','准备哪一天试一试？',domainDate(),'date')+'<p id="principle-action-error" role="alert"></p>'+principleButton('放入我的计划','submitPrincipleAction()',false));document.getElementById('principle-action-date').min=domainDate();return true;}
function submitPrincipleAction(){if(!principleActionSession||!planningWriteAllowed())return false;const s=principleActionSession;let result;try{result=createPrinciplePractice(getDomainState(),s.id,s.revisionId,{id:s.requestId,title:document.getElementById('principle-action-title').value,date:document.getElementById('principle-action-date').value});}catch(error){document.getElementById('principle-action-error').textContent=error.message;return false;}if(result.created){window.PROJECT_CANVAS_STORE[result.project.id]={nodes:[result.node],edges:[],cardsHtml:''};domainEvent('principle.practice-planned',s.id,'从个人行为规范安排一次实践小行动',{projectId:result.project.id,nodeId:result.node.id,principleId:s.id});}closeGrowthDialog('principle-action');principleActionSession=null;refreshDomainProjections();renderGanttChart();if(typeof updatePavilionBadges==='function')updatePavilionBadges();openPersonalPrinciple(s.id);return result.reference;}
function openPrincipleActionHistory(id,requestId){const item=principleItem(id),ref=item?.actionRefs.find(r=>r.requestId===requestId);if(!ref)return false;const state=getDomainState(),project=state.projects.find(p=>p.id===ref.projectId),records=state.records.filter(r=>r.nodeId===ref.nodeId&&r.projectId===ref.projectId),status=!project?'来源项目当前不可用':project.moduleRemoved?'所属模块已删除':project.isArchived?'项目已归档':({paused:'项目已暂停',ended:'已结束探索'}[project.status]||'查看当前规划');principleDialog('principle-action-history','实践与后来的经历','<p>'+escapeIslandText(project?.title||'当时的小行动')+' · '+status+'</p>'+principleButton('看看实践时的规范版本','openPersonalPrinciple('+JSON.stringify(id)+','+JSON.stringify(ref.principleRevisionId)+')')+(project?principleButton('回到行动规划','closeGrowthDialog(\'principle-action-history\');closeGrowthDialog(\'principle-detail\');jumpToDomainSource('+JSON.stringify(ref.projectId)+','+JSON.stringify(ref.nodeId)+')'):'')+records.map(r=>'<article class="principle-source"><p>'+escapeIslandText(r.date+' · '+(r.validated?'✓ 已做好':r.outcome==='attempted'?'一次真实尝试':'以前的记录'))+'</p><p>'+escapeIslandText(r.reflection||'')+'</p>'+principleButton('查看原始记录','openDomainRecord('+JSON.stringify(r.id)+')')+'</article>').join('')+(records.length?'':'<p>还没有实际记录。可以从首页开始做，也可以先暂停这个计划。</p>'));return true;}
function saveJournalAsPrincipleSource(){const entry=sealDomainJournal();if(!entry)return false;return openPrincipleEditor('','journal:'+entry.id,'zhengxin','daily_reflection');}

const principlesObservationContent=observationContent;
observationContent=function(item){return principlesObservationContent(item)+principleButton('📜 沉淀为个人行为规范','openPrincipleEditor(\'\','+JSON.stringify('observation:'+item.id)+',\'gewu\',\'daily_reflection\')');};
const principlesOpenRecord=openDomainRecord;
openDomainRecord=function(id){
  const result=principlesOpenRecord(id);
  if(result){
    const r=getDomainState().records.find(r=>r.id===id),origin=r.sourceSnapshot?.cardPayload?.principleOrigin,pav=r.pavilionId||'',step=principlePavilionDefaultStep[pav]||'gewu',body=document.querySelector('#growth-record-dialog .growth-sheet-body');
    body.insertAdjacentHTML('beforeend',principleButton('📜 归纳为个人行为规范','openPrincipleEditor(\'\','+JSON.stringify('record:'+id)+','+JSON.stringify(step)+',\'module_summary\','+JSON.stringify(pav)+')')+(origin?principleButton('回看当时的行为规范','openPersonalPrinciple('+JSON.stringify(origin.id)+','+JSON.stringify(origin.revisionId)+')'):''));
  }
  return result;
};
const principlesRenderJournal=renderNoteSpecializedWorkspace;
renderNoteSpecializedWorkspace=function(...args){const html=principlesRenderJournal(...args),i=html.lastIndexOf('</section>');return html.slice(0,i)+'<div class="principles-journal-link">'+principleButton('📜 保存这天日记并沉淀为行为规范','saveJournalAsPrincipleSource()')+'</div>'+html.slice(i);};
const principlesRenderExecution=renderDomainExecution;
renderDomainExecution=function(node,saved,...args){const result=principlesRenderExecution(node,saved,...args),origin=(saved?.sourceSnapshot?.cardPayload||node?.cardPayload)?.principleOrigin;if(origin)(document.querySelector('.island-real-execution-entry')||document.querySelector('.island-real-execution-form'))?.insertAdjacentHTML('afterbegin','<div class="principle-execution-origin">'+principleButton('📜 回看这个行动来自的行为规范','openPersonalPrinciple('+JSON.stringify(origin.id)+','+JSON.stringify(origin.revisionId)+')')+'</div>');return result;};
const principlesPortfolioDetail=portfolioDetailHtml;
portfolioDetailHtml=function(entry){
  const html=principlesPortfolioDetail(entry),i=html.lastIndexOf('</article>');
  const pav=entry.raw?.projectType||entry.sourceSnapshot?.data?.pavilionId||'';
  const origin=pav?'module_summary':'daily_reflection',step=principlePavilionDefaultStep[pav]||'xiushen';
  return html.slice(0,i)+principleButton('📜 沉淀为个人行为规范','openPrincipleEditor(\'\','+JSON.stringify(entry.key)+','+JSON.stringify(step)+','+JSON.stringify(origin)+','+JSON.stringify(pav)+')')+html.slice(i);
};
const principlesRenderWorkspace=renderWorkspaceContent;
renderWorkspaceContent=function(...args){
  const result=principlesRenderWorkspace(...args),active=currentWsPavilion==='tree';
  document.getElementById('secondary-workspace-view')?.classList.toggle('is-principles',active);
  const button=document.getElementById('ws-top-action-btn');
  if(button&&active){
    button.removeAttribute('onclick');
    button.onclick=()=>openPrincipleModuleFlow('all');
    button.title='从四大模块或古籍沉淀一条行为规范';
    const label=button.querySelector('.a-my-island-graph-tool-label');if(label)label.textContent='沉淀规范';
  }else if(button&&currentWsPavilion==='note'){
    button.removeAttribute('onclick');
    button.onclick=()=>{const editor=document.getElementById('note-journal-textarea');if(editor){editor.scrollIntoView({block:'center'});editor.focus();}else openGrowthJournalDate(domainDate());};
    button.title='直接写今天的日记';
    const label=button.querySelector('.a-my-island-graph-tool-label');if(label)label.textContent='写日记';
  }
  refreshPrincipleList();return result;
};
const principlesRestoreViews=restoreBusinessViews;
restoreBusinessViews=function(...args){const result=principlesRestoreViews(...args);if(PAVILION_META.tree){PAVILION_META.tree.name='个人行为规范';PAVILION_META.tree.specializedTitle='个人行为规范 · 《大学》八目法典';}refreshPrincipleList();return result;};
