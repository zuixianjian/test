// Achievement Hall: showcases only true achievements (achieved project goals, verified challenges/milestones, and life highlights).
// Routine daily check-ins, journals, and observations stay in project canvases, calendars, and history — never polluting the hall.
const simpleHallKindNames={goal_achieved:'🎯 项目目标达成',bounty_milestone:'⚔️ 挑战与里程碑',highlight:'🌟 生活高光'};
let simpleHall={view:'achievements',query:'',kind:'all',pavilion:'all',page:0,message:''};

function classifyHallAchievement(kind,data){
  if(kind==='highlight')return 'highlight';
  if(data.achievementKind==='goal_achieved'||String(data.milestoneKey||'').startsWith('goal-achieved:')||data.sourceGoalId)return 'goal_achieved';
  if(data.sourceNodeId){
    const node=typeof getDomainNode==='function'?getDomainNode(data.sourceNodeId):null;
    if(node&&['goal','evaluate'].includes(node.nodeType))return 'goal_achieved';
  }
  return 'bounty_milestone';
}

function allHallAchievements(){
  const state=getDomainState(),notes=portfolioData().notes,records=state.records||[];
  const list=[];
  for(const data of (window.ACHIEVEMENT_STATE.cultivationItems||[])){
    if(!data||!data.id)continue;
    const category=classifyHallAchievement('achievement',data);
    const key='achievement:'+data.id;
    const verified=Boolean(data.sourceRecordId&&records.some(r=>r.id===data.sourceRecordId&&r.validated===true&&r.goalAchieved!==false&&r.outcome!=='unmet'));
    const pav=data.projectType||'study';
    const note=notes[key];
    const metrics=Array.isArray(data.metrics)?data.metrics:[];
    const media=Array.isArray(data.media)?data.media:[];
    const searchBits=[data.title,data.projectName,data.projectTypeLabel,data.desc,data.description,data.date,...metrics.map(m=>(m.name||'')+' '+(m.actual||'')+' '+(m.target||m.targetValue||'')),...media.map(m=>m.name||''),note?.meaning,note?.interest];
    list.push({
      key,id:data.id,kind:'achievement',category,
      date:domainValidDate(data.date)?data.date:'',
      title:String(data.title||'阶段荣誉成就'),
      projectName:String(data.projectName||''),
      pavilionId:pav,
      body:String(data.desc||data.description||''),
      metrics,media,
      sourceProjectId:data.sourceProjectId||null,
      sourceNodeId:data.sourceNodeId||null,
      sourceRecordId:data.sourceRecordId||null,
      status:verified?'verified':'archived',
      searchText:searchBits.filter(Boolean).join('\n'),
      data
    });
  }
  for(const data of (window.ACHIEVEMENT_STATE.accidentalItems||[])){
    if(!data||!data.id)continue;
    const key='highlight:'+data.id;
    const note=notes[key];
    const media=Array.isArray(data.media)?data.media:[];
    const searchBits=[data.title,data.issuer,data.desc,data.description,data.date,...media.map(m=>m.name||''),note?.meaning,note?.interest];
    list.push({
      key,id:data.id,kind:'highlight',category:'highlight',
      date:domainValidDate(data.date)?data.date:'',
      title:String(data.title||'生活高光成就'),
      projectName:String(data.issuer||'生活与兴趣高光'),
      pavilionId:'highlight',
      body:String(data.desc||data.description||''),
      metrics:[],media,
      sourceProjectId:null,sourceNodeId:null,sourceRecordId:null,
      status:'highlight',
      searchText:searchBits.filter(Boolean).join('\n'),
      data
    });
  }
  return list.sort((a,b)=>String(b.date).localeCompare(String(a.date))||String(b.data.createdAt||b.data.updatedAt||'').localeCompare(String(a.data.createdAt||a.data.updatedAt||''))||a.key.localeCompare(b.key));
}

function simpleHallEntries(){
  const all=allHallAchievements(),query=simpleHall.query.trim().toLocaleLowerCase();
  return all.filter(e=>(simpleHall.kind==='all'||e.category===simpleHall.kind)&&(simpleHall.pavilion==='all'||e.pavilionId===simpleHall.pavilion)&&(!query||e.searchText.toLocaleLowerCase().includes(query)));
}

function simpleHallHeader(){
  const all=allHallAchievements();
  const goalCount=all.filter(e=>e.category==='goal_achieved').length;
  const bountyCount=all.filter(e=>e.category==='bounty_milestone').length;
  const highlightCount=all.filter(e=>e.category==='highlight').length;
  return '<header class="portfolio-hero achievement-honor-hero">'
    +'<div class="achievement-hero-copy">'
    +'<small>🏆 成就馆 · 荣耀成长档案</small>'
    +'<h1>值得铭记的每一份成就</h1>'
    +'<p>仅收录真正称得上“成就”的成果：项目目标评估达成后自动沉淀、家长核验悬赏与生活高光荣誉；日常打卡留在项目与日历中，不混入成就馆。</p>'
    +'<div class="achievement-honor-kpis">'
    +'<span><strong>'+all.length+'</strong> 全部成就</span>'
    +'<span>🎯 <strong>'+goalCount+'</strong> 目标达成</span>'
    +'<span>⚔️ <strong>'+bountyCount+'</strong> 挑战与里程碑</span>'
    +'<span>🌟 <strong>'+highlightCount+'</strong> 生活高光</span>'
    +'</div></div>'
    +'<div class="portfolio-hero-actions">'
    +growthAction('＋ 登记生活高光','openRegisterAccidentalAchievementModal()')
    +'</div></header>'
    +'<nav class="simple-hall-tabs" aria-label="成就馆分区">'
    +[['achievements','🏆 荣誉成就 ('+all.length+')'],['compare','🎞️ 成长对照与年鉴'],['collection','🗂️ 我的珍藏夹']].map(([key,label])=>'<button type="button" class="modal-3d-btn parchment" aria-pressed="'+(simpleHall.view===key)+'" onclick="setSimpleHallView(\''+key+'\')">'+label+'</button>').join('')
    +'</nav>';
}

function renderGrowthComparisonView(){
  const state=getDomainState(),comparisons=buildGrowthComparisons(state),year=domainDate().slice(0,4);
  const years=[...new Set([year,...(state.records||[]).map(r=>String(r.date||'').slice(0,4)),...(growthData().principles||[]).map(p=>String(p.date||'').slice(0,4))].filter(y=>/^\d{4}$/.test(y)))].sort().reverse();
  const cards=comparisons.map(c=>{
    const pav=PAVILION_META[c.pavilionId]||{icon:'🧭',name:'成长项目'};
    const side=(label,r)=>'<div class="growth-compare-side"><small>'+escapeIslandText(label+' · '+r.date)+(Number(r.focusSeconds)>0?' · ⏱ '+Math.max(1,Math.floor(r.focusSeconds/60))+'分钟':'')+'</small><p>'+escapeIslandText(r.reflection||'完成了这一次打卡记录')+'</p>'+((r.metrics||[]).length?'<p class="growth-muted">'+escapeIslandText(r.metrics.map(m=>m.name+'：'+m.actual).join('；'))+'</p>':'')+((r.media||[]).length?'<p class="growth-muted">📎 '+r.media.length+' 份原件</p>':'')+growthAction('查看当时记录','openDomainRecord('+JSON.stringify(r.id)+')',true)+'</div>';
    return '<article class="growth-compare-card"><header><div><span class="growth-compare-badge">'+escapeIslandText(pav.icon+' '+pav.name)+'</span><h3>'+escapeIslandText(c.title)+'</h3></div><small>累计 '+c.count+' 次真实记录 · 跨越 '+c.spanDays+' 天 · 专注 '+c.totalMinutes+' 分钟</small></header><div class="growth-compare-grid">'+side('🌱 第一次',c.first)+side('🌟 最近一次',c.latest)+'</div></article>';
  }).join('')||'<div class="portfolio-empty"><h2>等同一个项目留下 2 次以上记录，就会出现前后对照</h2><p>不用急着和别人比，只要和“以前的自己”比一比，就能看见真实的成长。</p></div>';
  return '<section class="portfolio-hall simple-achievement-hall" id="portfolio-hall">'+simpleHallHeader()
    +'<section class="growth-yearbook-banner"><div><h3>📖 小岛年度成长画册（10 年可读 Markdown）</h3><p>把一整年的真实成就、前后对照、个人行为规范、生活高光照片和亲子来信汇成一本标准 Markdown 纪念册，永久保存在你的 Obsidian 仓库中。</p></div><div class="growth-yearbook-controls"><select id="yearbook-year-select">'+years.map(y=>'<option value="'+y+'">'+y+' 年</option>').join('')+'</select>'+growthAction('📥 导出年度画册到 Vault','exportGrowthYearbook()')+growthAction('📮 寄信分享给爸爸妈妈','shareGrowthYearbookByMail()',true)+'</div></section>'
    +'<section class="growth-compare-section"><h2>🎞️ 看见自己的变化（第一次 vs 最近一次）</h2>'+cards+'</section>'
    +'</section>';
}

async function exportGrowthYearbook(explicitYear=''){
  const year=explicitYear||document.getElementById('yearbook-year-select')?.value||domainDate().slice(0,4);
  const md=generateGrowthYearbookMarkdown(getDomainState(),window.NOTE_STATE,window.ACHIEVEMENT_STATE,year);
  return exportDomainDocument('11_Growth_成长发现/yearbook-'+year+'.md',year+' 年度小岛成长画册',md);
}
function shareGrowthYearbookByMail(explicitYear=''){
  const year=explicitYear||document.getElementById('yearbook-year-select')?.value||domainDate().slice(0,4);
  const md=generateGrowthYearbookMarkdown(getDomainState(),window.NOTE_STATE,window.ACHIEVEMENT_STATE,year);
  return openShareItemByMail({category:'share',dialogTitle:'📮 把 '+year+' 年小岛成长画册寄给爸爸妈妈',subject:year+' 年度小岛成长画册 · 与爸爸妈妈分享',body:md.replace(/^---[\s\S]*?---\s*/,'').slice(0,3000)});
}

const simpleHallLegacyRender=renderAchieveSpecializedWorkspace,simpleHallLegacyResults=renderPortfolioResults;
renderAchieveSpecializedWorkspace=function(){
  if(!portfolioSession)simpleHallLegacyRender();
  if(simpleHall.view==='compare')return renderGrowthComparisonView();
  if(simpleHall.view==='collection'){
    const legacy=simpleHallLegacyRender();
    const template=document.createElement('template');template.innerHTML=legacy;const hall=template.content.querySelector('#portfolio-hall');hall.classList.add('simple-achievement-hall');hall.querySelector('.portfolio-hero').outerHTML=simpleHallHeader();hall.querySelector('.portfolio-views')?.remove();
    const more=document.createElement('details');more.className='simple-hall-optional';more.innerHTML='<summary>筛选与整理（可选）</summary>';
    for(const selector of ['.portfolio-themes','.portfolio-date-filter','#portfolio-selection-tools']){const element=hall.querySelector(selector);if(element)more.appendChild(element);}
    hall.querySelector('#portfolio-results').before(more);return template.innerHTML;
  }
  const pavOptions=[['all','全部来源场馆'],['study','🏫 校史馆'],['dojo','🥋 兴趣屋/武道馆'],['cognition','🧠 思辨馆'],['cultivation','🌿 修身阁'],['highlight','🌟 生活高光'],...Object.entries(PAVILION_META||{}).filter(([k,m])=>k.startsWith('custom-')&&!m.isDeleted).map(([k,m])=>[k,(m.icon||'✨')+' '+m.name])];
  return '<section class="portfolio-hall simple-achievement-hall" id="portfolio-hall">'
    +simpleHallHeader()
    +'<div class="achievement-filter-chips" role="group" aria-label="按成就类型筛选">'
    +[['all','🏆 全部成就'],...Object.entries(simpleHallKindNames)].map(([key,label])=>'<button type="button" class="achievement-filter-chip" aria-pressed="'+(simpleHall.kind===key)+'" onclick="setSimpleHallKind(\''+key+'\')">'+escapeIslandText(label)+'</button>').join('')
    +'</div>'
    +'<div class="simple-hall-search">'
    +'<label>搜索成就<input id="simple-hall-query" type="search" value="'+escapeIslandText(simpleHall.query)+'" placeholder="成就标题、项目名、实测指标或日期" oninput="filterSimpleHall()"></label>'
    +'<label>来源模块<select id="simple-hall-pavilion" onchange="filterSimpleHall()">'+pavOptions.map(([key,label])=>'<option value="'+escapeIslandText(key)+'"'+(simpleHall.pavilion===key?' selected':'')+'>'+escapeIslandText(label)+'</option>').join('')+'</select></label>'
    +'</div>'
    +'<p id="simple-hall-message" role="status"></p>'
    +'<div class="simple-hall-summary"><span id="simple-hall-count"></span><button type="button" class="modal-3d-btn parchment" id="simple-hall-reset" onclick="resetSimpleHallFilters()">清空筛选</button></div>'
    +'<div id="simple-hall-results" class="achievement-trophy-grid"></div>'
    +'<div id="simple-hall-pagination" class="batch-pagination"></div>'
    +'<details class="simple-hall-optional"><summary>需要翻看全部日常打卡与历史记录？</summary>'
    +'<p class="growth-muted">日常练习打卡、随记和尝试记录保存在历史记录与各项目脑图中，需要发给家长时可以从这里挑选。</p>'
    +growthAction('📮 打开全部历史记录并寄信给家长','openGrowthHistory()',true)
    +'</details></section>';
};

function renderAchievementTrophyCard(e){
  const pavMeta=e.pavilionId==='highlight'?{icon:'🌟',name:'生活高光'}:(PAVILION_META[e.pavilionId]||{icon:'🏆',name:e.data.projectTypeLabel||'成长项目'});
  const cover=e.media.find(m=>m.type==='image'&&m.path),url=cover&&window.__islandAttachmentUrl?.(cover.path);
  const crest=e.category==='goal_achieved'?'🎯':e.category==='highlight'?'🌟':'⚔️';
  const metricsHtml=e.metrics.length
    ?'<div class="achievement-metrics-strip">'+e.metrics.map(m=>'<span class="achievement-metric-pill">✅ '+escapeIslandText((m.name||'指标')+'：'+(m.actual??'已达标')+(m.target||m.targetValue?' / 目标 '+(m.target||m.targetValue):''))+'</span>').join('')+'</div>'
    :'';
  return '<article class="achievement-trophy-card is-'+escapeIslandText(e.category)+'" data-record-key="'+escapeIslandText(e.key)+'">'
    +'<div class="achievement-card-top">'
    +'<span class="achievement-cat-badge">'+escapeIslandText(simpleHallKindNames[e.category]||'🏆 荣誉成就')+'</span>'
    +(e.pavilionId!=='highlight'?'<span class="achievement-pav-badge">'+escapeIslandText(pavMeta.icon+' '+pavMeta.name)+'</span>':'')
    +'<small class="achievement-date">'+escapeIslandText(e.date||'日期待确认')+'</small>'
    +'</div>'
    +(url?'<div class="achievement-card-media"><img src="'+escapeIslandText(url)+'" alt="'+escapeIslandText(cover.name||e.title)+'" loading="lazy"></div>':'<div class="achievement-card-crest" aria-hidden="true"><span>'+crest+'</span></div>')
    +'<div class="achievement-card-body">'
    +'<h2>'+escapeIslandText(e.title)+'</h2>'
    +(e.projectName?'<p class="achievement-origin-line">来自：'+escapeIslandText(e.projectName)+'</p>':'')
    +metricsHtml
    +'<p class="achievement-desc">'+escapeIslandText(e.body.slice(0,160)||'目标评估已达成，正式记入成就馆！')+'</p>'
    +(e.media.length?'<span class="simple-hall-media">📎 '+e.media.length+' 份原件物证</span>':'')
    +'</div>'
    +'<div class="achievement-card-actions">'
    +growthAction('🔍 查看荣誉详情','openSimpleHallRecord('+JSON.stringify(e.key)+')',true)
    +(e.sourceProjectId?growthAction('🧭 定位源项目','jumpFromAchieveToProjectWorkspace('+JSON.stringify(e.pavilionId)+','+JSON.stringify(e.id)+')',true):'')
    +growthAction('📮 寄信分享','sharePortfolioKeysByMail('+JSON.stringify([e.key])+')',true)
    +'</div></article>';
}

function renderSimpleHallRecords(){
  const results=document.getElementById('simple-hall-results');if(!results)return;
  const matches=simpleHallEntries(),pages=Math.max(1,Math.ceil(matches.length/12));simpleHall.page=Math.max(0,Math.min(simpleHall.page,pages-1));
  const hasFilter=Boolean(simpleHall.query||simpleHall.kind!=='all'||simpleHall.pavilion!=='all');
  results.innerHTML=matches.slice(simpleHall.page*12,(simpleHall.page+1)*12).map(renderAchievementTrophyCard).join('')
    ||'<div class="portfolio-empty achievement-empty-state"><span>🏆</span><h2>'+(hasFilter?'没有找到符合筛选条件的成就':'成就馆虚位以待')+'</h2><p>'+(hasFilter?'试试清空筛选条件，看看你已经收获的全部荣誉。':'日常打卡不会直接堆进成就馆。当你在项目脑图中完成「🏁 目标评估」且所有目标指标达成后，成就就会自动沉淀到这里；也可以登记生活中的真实高光时刻与荣誉证书。')+'</p><div class="achievement-empty-actions">'+growthAction('＋ 登记生活高光','openRegisterAccidentalAchievementModal()')+(hasFilter?growthAction('清空筛选','resetSimpleHallFilters()',true):'')+'</div></div>';
  document.getElementById('simple-hall-count').textContent='共 '+matches.length+' 项荣誉成就 · 按达成日期从新到旧';
  document.getElementById('simple-hall-message').textContent=simpleHall.message;
  document.getElementById('simple-hall-reset').hidden=!hasFilter;
  document.getElementById('simple-hall-pagination').innerHTML=pages>1?growthAction('上一页','pageSimpleHall(-1)',true)+'<span>第 '+(simpleHall.page+1)+' / '+pages+' 页</span>'+growthAction('下一页','pageSimpleHall(1)',true):'';
  const buttons=document.querySelectorAll('#simple-hall-pagination button');if(buttons.length){buttons[0].disabled=simpleHall.page===0;buttons[1].disabled=simpleHall.page===pages-1;}
}

renderPortfolioResults=function(){if(simpleHall.view==='achievements')return renderSimpleHallRecords();return simpleHallLegacyResults();};
function setSimpleHallKind(kind){simpleHall.kind=kind==='all'||simpleHallKindNames[kind]?kind:'all';simpleHall.page=0;simpleHall.message='';updateAchieveWorkspaceLiveDOM();}
function filterSimpleHall(){simpleHall.query=document.getElementById('simple-hall-query')?.value||'';simpleHall.pavilion=document.getElementById('simple-hall-pavilion')?.value||'all';simpleHall.page=0;simpleHall.message='';renderSimpleHallRecords();}
function resetSimpleHallFilters(){simpleHall.query='';simpleHall.kind='all';simpleHall.pavilion='all';simpleHall.page=0;updateAchieveWorkspaceLiveDOM();}
function pageSimpleHall(delta){simpleHall.page+=delta;renderSimpleHallRecords();document.getElementById('simple-hall-results')?.scrollIntoView({block:'start'});}
function setSimpleHallView(view){simpleHall.view=['collection','compare'].includes(view)?view:'achievements';simpleHall.page=0;updateAchieveWorkspaceLiveDOM();}
function openSimpleHallRecord(key){
  const colon=key.indexOf(':'),kind=key.slice(0,colon),id=key.slice(colon+1);
  if(kind==='highlight'||kind==='achievement'){openAchievementDetailModal(kind==='highlight'?'accidental':'cultivation',id);return true;}
  if(kind==='journal'){const entry=currentHistoryEntries().find(e=>e.key===key);return entry?openGrowthJournalDate(entry.date):false;}
  return openManagedHistoryItem(key);
}
function resetSimpleHall(){simpleHall={view:'achievements',query:'',kind:'all',pavilion:'all',page:0,message:''};if(portfolioSession){portfolioSession.view='all';portfolioSession.filter={query:'',theme:'all',moment:'all',favorite:false,from:'',to:''};portfolioSession.page=0;portfolioSession.selecting=false;portfolioSession.selected.clear();}}
const simpleHallEnter=enterSecondaryWorkspace;
enterSecondaryWorkspace=function(id,...args){if(id==='achieve'){saveGrowthJournalDraft();resetSimpleHall();}return simpleHallEnter(id,...args);};
const simpleHallChrome=installPortfolioChrome;
installPortfolioChrome=function(){simpleHallChrome();if(currentWsPavilion!=='achieve')return;const label=document.querySelector('#ws-top-action-btn .a-my-island-graph-tool-label');if(label)label.textContent='登记高光';const crumb=document.getElementById('ws-crumb-view-leaf');if(crumb)crumb.textContent=simpleHall.view==='achievements'?'荣誉成就馆':simpleHall.view==='compare'?'成长对照与年鉴':'我的珍藏夹';};
const simpleHallSubmit=submitRegisterAccidentalAchievement;
submitRegisterAccidentalAchievement=function(...args){const item=simpleHallSubmit(...args);if(item){item.createdAt=item.createdAt||new Date().toISOString();notifyIslandStateChanged();resetSimpleHall();simpleHall.message='🌟 已收入成就馆：'+item.title;const entries=simpleHallEntries(),index=entries.findIndex(e=>e.key==='highlight:'+item.id);if(index>=0)simpleHall.page=Math.floor(index/12);if(currentWsPavilion!=='achieve'){saveGrowthJournalDraft();simpleHallEnter('achieve','specialized');}else updateAchieveWorkspaceLiveDOM();requestAnimationFrame(()=>{const row=[...document.querySelectorAll('.achievement-trophy-card')].find(e=>e.dataset.recordKey==='highlight:'+item.id);row?.classList.add('is-new');row?.scrollIntoView({block:'nearest'});});}return item;};
const simpleHallConfigure=configurePortfolioMetadata;
configurePortfolioMetadata=function(){simpleHallConfigure();const meta=PAVILION_META.achieve;if(meta){meta.specializedTitle='荣誉成就馆';meta.desc='仅收录项目目标评估达成成果、家长核验悬赏与生活高光荣誉';}};
configurePortfolioMetadata();

const simpleHallOpenHighlight=openRegisterAccidentalAchievementModal;
openRegisterAccidentalAchievementModal=function(...args){const result=simpleHallOpenHighlight(...args);if(simpleHall.view==='achievements'&&document.getElementById('achieve-acc-category'))document.getElementById('achieve-acc-category').value='other';return result;};
