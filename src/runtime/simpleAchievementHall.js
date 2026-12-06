// Achievement Hall: showcases only true achievements categorized by Pavilion names + Life Highlights.
// Supports manual creation and explicit precipitation from achieved goal evaluation cards.
const simpleHallKindNames={study:'🏫 校史馆',dojo:'🥋 武道馆',cognition:'🧠 思辨馆',cultivation:'🏛️ 修身阁',highlight:'🌟 生活高光'};
let simpleHall={view:'achievements',query:'',category:'all',page:0,message:''};
let manualAchievementMedia=[];

function achievementHallCategories(){
  const cats=[];
  const defaults=[['study','🏫','校史馆'],['dojo','🥋','武道馆'],['cognition','🧠','思辨馆'],['cultivation','🏛️','修身阁']];
  for(const [id,fallbackIcon,fallbackName] of defaults){
    const meta=PAVILION_META?.[id];
    if(meta?.isDeleted)continue;
    cats.push({id,icon:meta?.icon||fallbackIcon,name:meta?.name||fallbackName,label:(meta?.icon||fallbackIcon)+' '+(meta?.name||fallbackName)});
  }
  for(const [id,meta] of Object.entries(PAVILION_META||{})){
    if(!id.startsWith('custom-')||meta?.isDeleted)continue;
    const icon=meta.icon||'✨',name=meta.name||id;
    cats.push({id,icon,name,label:icon+' '+name});
  }
  const existingIds=new Set(cats.map(c=>c.id));
  for(const item of (window.ACHIEVEMENT_STATE?.cultivationItems||[])){
    const rawId=item?.projectType;
    if(!rawId||existingIds.has(rawId)||rawId==='highlight'||rawId==='treasury')continue;
    const meta=PAVILION_META?.[rawId];
    if(rawId.startsWith('custom-')||meta?.isDeleted){
      const icon=meta?.icon||'📦',name=(meta?.name||item.projectTypeLabel||'已归档场馆');
      existingIds.add(rawId);
      cats.push({id:rawId,icon,name,label:icon+' '+name+'（已移出场馆）',archived:true});
    }
  }
  cats.push({id:'highlight',icon:'🌟',name:'生活高光',label:'🌟 生活高光'});
  return cats;
}

function achievementOriginTag(kind,data){
  if(kind==='highlight')return '🌟 生活高光';
  if(data.achievementKind==='manual')return '✍️ 手动新增';
  if(data.bountyId)return '⚔️ 悬赏兑现';
  if(data.achievementKind==='goal_achieved'||String(data.milestoneKey||'').startsWith('goal-achieved:')||data.sourceGoalId)return '🎯 目标评估沉淀';
  if(data.sourceNodeId){
    const node=typeof getDomainNode==='function'?getDomainNode(data.sourceNodeId):null;
    if(node&&['goal','evaluate'].includes(node.nodeType))return '🎯 目标评估沉淀';
  }
  return '🏆 荣誉里程碑';
}

function allHallAchievements(){
  const state=getDomainState(),notes=portfolioData().notes,records=state.records||[];
  const validCatIds=new Set(achievementHallCategories().map(c=>c.id));
  const list=[];
  for(const data of (window.ACHIEVEMENT_STATE.cultivationItems||[])){
    if(!data||!data.id)continue;
    const key='achievement:'+data.id;
    const verified=Boolean(data.sourceRecordId&&records.some(r=>r.id===data.sourceRecordId&&r.validated===true&&r.goalAchieved!==false&&r.outcome!=='unmet'));
    const rawPav=data.projectType||'study';
    const category=validCatIds.has(rawPav)?rawPav:'study';
    const note=notes[key];
    const metrics=Array.isArray(data.metrics)?data.metrics:[];
    const media=Array.isArray(data.media)?data.media:[];
    const searchBits=[data.title,data.projectName,data.projectTypeLabel,data.issuer,data.desc,data.description,data.date,...metrics.map(m=>(m.name||'')+' '+(m.actual||'')+' '+(m.target||m.targetValue||'')),...media.map(m=>m.name||''),note?.meaning,note?.interest];
    list.push({
      key,id:data.id,kind:'achievement',category,
      originTag:achievementOriginTag('achievement',data),
      date:domainValidDate(data.date)?data.date:'',
      title:String(data.title||'荣誉成就'),
      projectName:String(data.projectName||data.issuer||''),
      pavilionId:category,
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
      originTag:'🌟 生活高光',
      date:domainValidDate(data.date)?data.date:'',
      title:String(data.title||'生活高光成就'),
      projectName:String(data.issuer||'生活高光'),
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
  return all.filter(e=>(simpleHall.category==='all'||e.category===simpleHall.category)&&(!query||e.searchText.toLocaleLowerCase().includes(query)));
}

function simpleHallHeader(){
  const all=allHallAchievements(),cats=achievementHallCategories();
  const counts=new Map(cats.map(c=>[c.id,0]));
  for(const e of all)counts.set(e.category,(counts.get(e.category)||0)+1);
  return '<header class="portfolio-hero achievement-honor-hero">'
    +'<div class="achievement-hero-copy">'
    +'<small>🏆 成就馆 · 荣耀成长档案</small>'
    +'<h1>值得铭记的每一份成就</h1>'
    +'<p>按各场馆与「生活高光」分类珍藏真正的荣誉：既可手动新增荣誉成就，也可在项目目标评估达成后点击「🏆 沉淀到成就馆」一键沉淀；日常打卡不混入成就馆。</p>'
    +'<div class="achievement-honor-kpis">'
    +'<span>🏆 <strong>'+all.length+'</strong> 全部成就</span>'
    +cats.map(c=>'<span>'+escapeIslandText(c.icon)+' <strong>'+(counts.get(c.id)||0)+'</strong> '+escapeIslandText(c.name)+'</span>').join('')
    +'</div></div>'
    +'<div class="portfolio-hero-actions">'
    +growthAction('＋ 新增荣誉成就','openManualAchievementModal()')
    +'</div></header>'
    +'<nav class="simple-hall-tabs" aria-label="成就馆分区">'
    +[['achievements','🏆 荣誉成就 ('+all.length+')'],['collection','🗂️ 我的珍藏夹']].map(([key,label])=>'<button type="button" class="modal-3d-btn parchment" aria-pressed="'+(simpleHall.view===key)+'" onclick="setSimpleHallView(\''+key+'\')">'+label+'</button>').join('')
    +'</nav>';
}

function openManualAchievementModal(presetCategory=''){
  const cats=achievementHallCategories();
  const selectedCat=presetCategory||(simpleHall.category!=='all'&&cats.some(c=>c.id===simpleHall.category)?simpleHall.category:cats[0]?.id||'study');
  manualAchievementMedia=[];
  const catOptions=cats.map(c=>'<option value="'+escapeIslandText(c.id)+'"'+(c.id===selectedCat?' selected':'')+'>'+escapeIslandText(c.label)+'</option>').join('');
  growthDialog('manual-achievement-dialog','🏆 新增荣誉成就',
    '<p class="growth-muted">记录一份真正值得纪念的荣誉成就，可归类到对应场馆或「生活高光」。</p>'
    +growthInput('manual-ach-title','成就名称（2～30字）','','text')
    +'<div class="growth-two-col">'
    +'<label class="growth-field" for="manual-ach-category">所属分类<select id="manual-ach-category">'+catOptions+'</select></label>'
    +growthInput('manual-ach-date','达成日期',domainDate(),'date')
    +'</div>'
    +growthInput('manual-ach-issuer','来源 / 颁发方 / 见证人（选填，如：学校竞赛、爸爸妈妈见证）','','text')
    +growthInput('manual-ach-desc','成就描述与收获（选填）','','textarea')
    +'<div class="manual-ach-media-box"><label class="growth-field">照片、视频或录音物证（选填）</label>'
    +'<input type="file" id="manual-ach-media-input" accept="image/*,video/*,audio/*" style="display:none;" onchange="uploadManualAchievementMedia(this)">'
    +growthAction('📎 上传照片 / 视频 / 录音',"document.getElementById('manual-ach-media-input').click()",true)
    +'<div id="manual-ach-media-list" class="manual-ach-media-list"></div></div>'
    +'<p id="manual-ach-error" class="batch-error" role="alert"></p>'
    +growthAction('🏆 保存到成就馆','submitManualAchievement()'));
  const titleEl=document.getElementById('manual-ach-title');if(titleEl){titleEl.maxLength=30;titleEl.placeholder='例如：独立背完二十首古诗、少儿绘画获奖';titleEl.focus();}
  const dateEl=document.getElementById('manual-ach-date');if(dateEl)dateEl.max=domainDate();
  return true;
}

async function uploadManualAchievementMedia(input){
  const file=input?.files?.[0];if(!file)return false;
  try{
    const saved=await persistDomainMedia(file);
    manualAchievementMedia.push(saved);
    renderManualAchievementMediaList();
    showIslandToast('📎 已添加物证：'+saved.name);
  }catch(error){
    showIslandToast(error?.message||'附件上传失败');
  }finally{
    if(input)input.value='';
  }
  return true;
}

function removeManualAchievementMedia(index){
  manualAchievementMedia.splice(index,1);
  renderManualAchievementMediaList();
}

function renderManualAchievementMediaList(){
  const list=document.getElementById('manual-ach-media-list');if(!list)return;
  list.innerHTML=manualAchievementMedia.map((m,i)=>'<span class="manual-ach-media-chip"><span>📎 '+escapeIslandText(m.name)+'</span><button type="button" onclick="removeManualAchievementMedia('+i+')" aria-label="移除附件">✕</button></span>').join('');
}

function submitManualAchievement(){
  const title=String(document.getElementById('manual-ach-title')?.value||'').trim();
  const category=String(document.getElementById('manual-ach-category')?.value||'study');
  const date=String(document.getElementById('manual-ach-date')?.value||'');
  const issuer=String(document.getElementById('manual-ach-issuer')?.value||'').trim();
  const desc=String(document.getElementById('manual-ach-desc')?.value||'').trim();
  const errEl=document.getElementById('manual-ach-error');
  const fail=msg=>{if(errEl)errEl.textContent=msg;showIslandToast(msg);return false;};
  if(title.length<2||title.length>30)return fail('成就名称请填写 2～30 字。');
  if(!domainValidDate(date)||date>domainDate())return fail('请选择今天或之前的真实达成日期。');
  const cats=achievementHallCategories(),catMeta=cats.find(c=>c.id===category);
  if(!catMeta)return fail('请选择有效的成就分类。');
  const media=manualAchievementMedia.map(m=>({...m}));
  const now=new Date().toISOString();
  let created,recordKey;
  if(category==='highlight'){
    created={id:domainId('achievement'),date,title,desc:desc||'记录一份值得珍藏的生活高光成就！',category:'other',issuer:issuer||'生活高光',image:media[0]?.path||'',media,createdAt:now};
    window.ACHIEVEMENT_STATE.accidentalItems.unshift(created);
    recordKey='highlight:'+created.id;
    domainEvent('achievement.accidental',created.id,'手动新增生活高光成就《'+title+'》');
  }else{
    created={id:domainId('achievement'),achievementKind:'manual',date,title,projectType:category,projectTypeLabel:catMeta.name,projectName:issuer||catMeta.name+'荣誉',sourceProjectId:null,sourceNodeId:null,sourceRecordId:null,icon:catMeta.icon||'🏆',metrics:[],media,proof:media.map(m=>m.path).filter(Boolean).join('\n')||desc||'手动登记荣誉成就',issuer:issuer||'自主登记',desc:desc||'珍藏在「'+catMeta.name+'」的一份荣誉成就！',createdAt:now};
    window.ACHIEVEMENT_STATE.cultivationItems.unshift(created);
    recordKey='achievement:'+created.id;
    domainEvent('achievement.created',created.id,'手动新增荣誉成就《'+title+'》');
  }
  manualAchievementMedia=[];
  closeGrowthDialog('manual-achievement-dialog');
  notifyIslandStateChanged();
  simpleHall.view='achievements';
  if(simpleHall.category!=='all'&&simpleHall.category!==category)simpleHall.category=category;
  simpleHall.page=0;
  simpleHall.message='🏆 已新增成就：《'+title+'》（'+catMeta.name+'）';
  if(currentWsPavilion!=='achieve'){saveGrowthJournalDraft();enterSecondaryWorkspace('achieve','specialized');}
  else updateAchieveWorkspaceLiveDOM();
  requestAnimationFrame(()=>{
    const row=[...document.querySelectorAll('.achievement-trophy-card')].find(e=>e.dataset.recordKey===recordKey);
    row?.classList.add('is-new');row?.scrollIntoView({block:'nearest'});
  });
  showIslandToast('🏆 已将《'+title+'》存入成就馆「'+catMeta.name+'」分类！');
  return created;
}

const simpleHallLegacyRender=renderAchieveSpecializedWorkspace,simpleHallLegacyResults=renderPortfolioResults;
renderAchieveSpecializedWorkspace=function(){
  if(!portfolioSession)simpleHallLegacyRender();
  if(simpleHall.view==='collection'){
    const legacy=simpleHallLegacyRender();
    const template=document.createElement('template');template.innerHTML=legacy;const hall=template.content.querySelector('#portfolio-hall');hall.classList.add('simple-achievement-hall');hall.querySelector('.portfolio-hero').outerHTML=simpleHallHeader();hall.querySelector('.portfolio-views')?.remove();
    const more=document.createElement('details');more.className='simple-hall-optional';more.innerHTML='<summary>筛选与整理（可选）</summary>';
    for(const selector of ['.portfolio-themes','.portfolio-date-filter','#portfolio-selection-tools']){const element=hall.querySelector(selector);if(element)more.appendChild(element);}
    hall.querySelector('#portfolio-results').before(more);return template.innerHTML;
  }
  const all=allHallAchievements(),cats=achievementHallCategories();
  const counts=new Map(cats.map(c=>[c.id,0]));
  for(const e of all)counts.set(e.category,(counts.get(e.category)||0)+1);
  return '<section class="portfolio-hall simple-achievement-hall" id="portfolio-hall">'
    +simpleHallHeader()
    +'<div class="achievement-filter-chips" role="group" aria-label="按场馆与生活高光分类">'
    +'<button type="button" class="achievement-filter-chip" aria-pressed="'+(simpleHall.category==='all')+'" onclick="setSimpleHallCategory(\'all\')">🏆 全部成就 ('+all.length+')</button>'
    +cats.map(c=>'<button type="button" class="achievement-filter-chip" aria-pressed="'+(simpleHall.category===c.id)+'" onclick="setSimpleHallCategory('+escapeIslandText(JSON.stringify(c.id))+')">'+escapeIslandText(c.label)+' ('+(counts.get(c.id)||0)+')</button>').join('')
    +'</div>'
    +'<div class="simple-hall-search is-single">'
    +'<label>搜索荣誉成就<input id="simple-hall-query" type="search" value="'+escapeIslandText(simpleHall.query)+'" placeholder="输入成就名称、来源项目、实测指标或日期" oninput="filterSimpleHall()"></label>'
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
  const cats=achievementHallCategories(),catMeta=cats.find(c=>c.id===e.category)||{icon:'🏆',name:e.data.projectTypeLabel||'荣誉成就',label:'🏆 荣誉成就'};
  const cover=e.media.find(m=>m.type==='image'&&m.path),url=cover&&window.__islandAttachmentUrl?.(cover.path);
  const metricsHtml=e.metrics.length
    ?'<div class="achievement-metrics-strip">'+e.metrics.map(m=>'<span class="achievement-metric-pill">✅ '+escapeIslandText((m.name||'指标')+'：'+(m.actual??'已达标')+(m.target||m.targetValue?' / 目标 '+(m.target||m.targetValue):''))+'</span>').join('')+'</div>'
    :'';
  return '<article class="achievement-trophy-card is-'+(e.category==='highlight'?'highlight':'goal_achieved')+'" data-record-key="'+escapeIslandText(e.key)+'" data-achievement-category="'+escapeIslandText(e.category)+'">'
    +'<div class="achievement-card-top">'
    +'<span class="achievement-cat-badge">'+escapeIslandText(catMeta.label)+'</span>'
    +(e.originTag!==catMeta.label?'<span class="achievement-pav-badge">'+escapeIslandText(e.originTag)+'</span>':'')
    +'<small class="achievement-date">'+escapeIslandText(e.date||'日期待确认')+'</small>'
    +'</div>'
    +(url?'<div class="achievement-card-media"><img src="'+escapeIslandText(url)+'" alt="'+escapeIslandText(cover.name||e.title)+'" loading="lazy"></div>':'<div class="achievement-card-crest" aria-hidden="true"><span>'+escapeIslandText(catMeta.icon)+'</span></div>')
    +'<div class="achievement-card-body">'
    +'<h2>'+escapeIslandText(e.title)+'</h2>'
    +(e.projectName?'<p class="achievement-origin-line">来源：'+escapeIslandText(e.projectName)+'</p>':'')
    +metricsHtml
    +'<p class="achievement-desc">'+escapeIslandText(e.body.slice(0,160)||'一份值得珍藏的荣誉成就！')+'</p>'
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
  const hasFilter=Boolean(simpleHall.query||simpleHall.category!=='all');
  results.innerHTML=matches.slice(simpleHall.page*12,(simpleHall.page+1)*12).map(renderAchievementTrophyCard).join('')
    ||'<div class="portfolio-empty achievement-empty-state"><span>🏆</span><h2>'+(hasFilter?'这个分类下还没有成就':'成就馆虚位以待')+'</h2><p>'+(hasFilter?'可以切换其他场馆分类，或者直接手动新增一条荣誉成就。':'日常打卡不会混入成就馆。你可以在这里手动新增荣誉成就；当某个项目的「🏁 目标评估」达成后，也可以点击评估卡片上的「🏆 沉淀到成就馆」按钮把它收入对应场馆分类！')+'</p><div class="achievement-empty-actions">'+growthAction('＋ 新增荣誉成就','openManualAchievementModal()')+(hasFilter?growthAction('查看全部成就','resetSimpleHallFilters()',true):'')+'</div></div>';
  document.getElementById('simple-hall-count').textContent='共 '+matches.length+' 项荣誉成就 · 按达成日期从新到旧';
  document.getElementById('simple-hall-message').textContent=simpleHall.message;
  document.getElementById('simple-hall-reset').hidden=!hasFilter;
  document.getElementById('simple-hall-pagination').innerHTML=pages>1?growthAction('上一页','pageSimpleHall(-1)',true)+'<span>第 '+(simpleHall.page+1)+' / '+pages+' 页</span>'+growthAction('下一页','pageSimpleHall(1)',true):'';
  const buttons=document.querySelectorAll('#simple-hall-pagination button');if(buttons.length){buttons[0].disabled=simpleHall.page===0;buttons[1].disabled=simpleHall.page===pages-1;}
}

renderPortfolioResults=function(){if(simpleHall.view==='achievements')return renderSimpleHallRecords();return simpleHallLegacyResults();};
function setSimpleHallCategory(cat){simpleHall.category=cat==='all'||achievementHallCategories().some(c=>c.id===cat)?cat:'all';simpleHall.page=0;simpleHall.message='';updateAchieveWorkspaceLiveDOM();}
function setSimpleHallKind(kind){return setSimpleHallCategory(kind);}
function filterSimpleHall(){simpleHall.query=document.getElementById('simple-hall-query')?.value||'';simpleHall.page=0;simpleHall.message='';renderSimpleHallRecords();}
function resetSimpleHallFilters(){simpleHall.query='';simpleHall.category='all';simpleHall.page=0;updateAchieveWorkspaceLiveDOM();}
function pageSimpleHall(delta){simpleHall.page+=delta;renderSimpleHallRecords();document.getElementById('simple-hall-results')?.scrollIntoView({block:'start'});}
function setSimpleHallView(view){simpleHall.view=view==='collection'?'collection':'achievements';simpleHall.page=0;updateAchieveWorkspaceLiveDOM();}
function openSimpleHallRecord(key){
  const colon=key.indexOf(':'),kind=key.slice(0,colon),id=key.slice(colon+1);
  if(kind==='highlight'||kind==='achievement'){openAchievementDetailModal(kind==='highlight'?'accidental':'cultivation',id);return true;}
  if(kind==='journal'){const entry=currentHistoryEntries().find(e=>e.key===key);return entry?openGrowthJournalDate(entry.date):false;}
  return openManagedHistoryItem(key);
}
function resetSimpleHall(){simpleHall={view:'achievements',query:'',category:'all',page:0,message:''};if(portfolioSession){portfolioSession.view='all';portfolioSession.filter={query:'',theme:'all',moment:'all',favorite:false,from:'',to:''};portfolioSession.page=0;portfolioSession.selecting=false;portfolioSession.selected.clear();}}
const simpleHallEnter=enterSecondaryWorkspace;
enterSecondaryWorkspace=function(id,...args){if(id==='achieve'){saveGrowthJournalDraft();resetSimpleHall();}return simpleHallEnter(id,...args);};
const simpleHallChrome=installPortfolioChrome;
installPortfolioChrome=function(){
  simpleHallChrome();
  if(currentWsPavilion!=='achieve')return;
  const action=document.getElementById('ws-top-action-btn');
  if(action){
    action.title='手动新增一条荣誉成就';
    action.removeAttribute('onclick');
    action.onclick=()=>openManualAchievementModal();
    const label=action.querySelector('.a-my-island-graph-tool-label');
    if(label)label.textContent='新增成就';
  }
  const crumb=document.getElementById('ws-crumb-view-leaf');
  if(crumb)crumb.textContent=simpleHall.view==='achievements'?'荣誉成就馆':'我的珍藏夹';
};
const simpleHallSubmit=submitRegisterAccidentalAchievement;
submitRegisterAccidentalAchievement=function(...args){const item=simpleHallSubmit(...args);if(item){item.createdAt=item.createdAt||new Date().toISOString();notifyIslandStateChanged();resetSimpleHall();simpleHall.message='🌟 已收入生活高光：'+item.title;const entries=simpleHallEntries(),index=entries.findIndex(e=>e.key==='highlight:'+item.id);if(index>=0)simpleHall.page=Math.floor(index/12);if(currentWsPavilion!=='achieve'){saveGrowthJournalDraft();simpleHallEnter('achieve','specialized');}else updateAchieveWorkspaceLiveDOM();requestAnimationFrame(()=>{const row=[...document.querySelectorAll('.achievement-trophy-card')].find(e=>e.dataset.recordKey==='highlight:'+item.id);row?.classList.add('is-new');row?.scrollIntoView({block:'nearest'});});}return item;};
const simpleHallConfigure=configurePortfolioMetadata;
configurePortfolioMetadata=function(){simpleHallConfigure();const meta=PAVILION_META.achieve;if(meta){meta.specializedTitle='荣誉成就馆';meta.desc='按各场馆与生活高光分类，收录手动新增与目标评估达成沉淀的荣誉成就';}};
configurePortfolioMetadata();
