// Achievement Hall: showcases only true achievements categorized by Pavilion names + Life Highlights.
// Supports manual creation and explicit precipitation from achieved goal evaluation cards.
const simpleHallKindNames={study:'🏫 校史馆',dojo:'🥋 武道馆',cognition:'🧠 思辨馆',cultivation:'🏛️ 修身阁',highlight:'🌟 生活高光'};
let simpleHall={view:'achievements',query:'',category:'all',month:'all',page:0,message:''};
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

function simpleHallEntries(all=allHallAchievements()){
  const query=simpleHall.query.trim().toLocaleLowerCase();
  return all.filter(e=>(simpleHall.category==='all'||e.category===simpleHall.category)
    &&(simpleHall.month==='all'||simpleHall.month===hallMonthKey(e.date))
    &&(!query||e.searchText.toLocaleLowerCase().includes(query)));
}

function simpleHallHeader(total){
  const isCollection=simpleHall.view==='collection';
  return '<header class="portfolio-hero achievement-honor-hero"><div><h1>成就馆</h1><p>'
    +(isCollection?'按记录日期回看珍藏':'按达成日期回看荣誉与生活高光')+'</p></div>'
    +'<div class="portfolio-hero-actions">'+(isCollection
      ?growthAction('＋ 新建珍藏','openRegisterAccidentalAchievementModal()')+growthAction('从已有记录收藏','openPortfolioSourcePicker()',true)
      :growthAction('＋ 新增成就','openManualAchievementModal()'))+'</div></header>'
    +'<div class="simple-hall-tabs-bar"><nav class="simple-hall-tabs" aria-label="成就馆分区">'
    +[['achievements','荣誉成就 <span class="simple-hall-total" aria-label="'+total+' 条">'+total+'</span>'],['collection','我的珍藏夹']]
      .map(([key,label])=>'<button type="button" aria-pressed="'+(simpleHall.view===key)+'" onclick="setSimpleHallView(\''+key+'\')">'+label+'</button>').join('')
    +'</nav>'+(!isCollection||portfolioSession.view!=='interests'?'<span>最近在前</span>':'')+'</div>';
}

function openManualAchievementModal(presetCategory=''){
  const cats=achievementHallCategories();
  const selectedCat=presetCategory||(simpleHall.category!=='all'&&cats.some(c=>c.id===simpleHall.category)?simpleHall.category:cats[0]?.id||'study');
  manualAchievementMedia=[];
  const catOptions=cats.map(c=>'<option value="'+escapeIslandText(c.id)+'"'+(c.id===selectedCat?' selected':'')+'>'+escapeIslandText(c.label)+'</option>').join('');
  const modal=growthDialog('manual-achievement-dialog','🏆 新增荣誉成就',
    '<p class="growth-muted">记录一份真正值得纪念的荣誉成就，可归类到对应场馆或「生活高光」。</p>'
    +growthInput('manual-ach-title','成就名称（2～30字）','','text')
    +'<div class="growth-two-col">'
    +'<label class="growth-field" for="manual-ach-category">所属分类<select id="manual-ach-category">'+catOptions+'</select></label>'
    +growthInput('manual-ach-date','达成日期',domainDate(),'date')
    +'</div>'
    +growthInput('manual-ach-issuer','来源 / 颁发方 / 见证人（选填，如：学校竞赛、爸爸妈妈见证）','','text')
    +growthInput('manual-ach-desc','成就描述与收获（选填）','','textarea')
    +'<div class="manual-ach-media-box"><label class="growth-field">照片、视频、录音或画板（选填）</label>'
    +'<div id="manual-ach-media-controls"></div><div id="manual-ach-media-list" class="manual-ach-media-list"></div></div>'
    +'<p id="manual-ach-error" class="batch-error" role="alert"></p>'
    +growthAction('🏆 保存到成就馆','submitManualAchievement()'));
  modal.dataset.mediaOwner=domainId('manual-achievement-draft');
  modal.querySelector('#manual-ach-media-controls').innerHTML=mediaPickerControls('manual-achievement','image/*,video/*,audio/*');
  const titleEl=document.getElementById('manual-ach-title');if(titleEl){titleEl.maxLength=30;titleEl.placeholder='例如：独立背完二十首古诗、少儿绘画获奖';titleEl.focus();}
  const dateEl=document.getElementById('manual-ach-date');if(dateEl)dateEl.max=domainDate();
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
  if(mediaJobs.has('manual-achievement:'+mediaOwner('manual-achievement')))return fail('请等待附件保存完成。');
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
  revealHallAchievement(recordKey,'已新增成就《'+title+'》');
  showIslandToast('🏆 已将《'+title+'》存入成就馆「'+catMeta.name+'」分类！');
  return created;
}

const simpleHallLegacyRender=renderAchieveSpecializedWorkspace,simpleHallLegacyResults=renderPortfolioResults;
renderAchieveSpecializedWorkspace=function(){
  if(!portfolioSession)simpleHallLegacyRender();
  const all=allHallAchievements();
  if(simpleHall.view==='collection'){
    const legacy=simpleHallLegacyRender();
    const template=document.createElement('template');template.innerHTML=legacy;const hall=template.content.querySelector('#portfolio-hall');
    const hero=hall.querySelector('.portfolio-hero');
    const header=document.createElement('template');header.innerHTML=simpleHallHeader(all.length);
    hero.replaceWith(header.content);
    hall.classList.add('simple-achievement-hall');
    const search=hall.querySelector('.portfolio-search'),monthOptions=[...new Set(currentPortfolioEntries().map(e=>hallMonthKey(e.date)))];
    if(!monthOptions.includes(portfolioSession.filter.month))portfolioSession.filter.month='all';
    const month=document.createElement('label');
    month.className='growth-field hall-collection-month';
    month.innerHTML='<span class="hall-visually-hidden">筛选月份</span><select id="portfolio-month" aria-label="筛选月份" onchange="applyPortfolioFilters()"><option value="all">全部时间</option>'
      +monthOptions.map(m=>'<option value="'+m+'"'+(m===portfolioSession.filter.month?' selected':'')+'>'+hallMonthLabel(m)+'</option>').join('')+'</select>';
    search.insertBefore(month,search.querySelector('.portfolio-favorite-filter'));
    const more=document.createElement('details');more.className='simple-hall-optional';more.innerHTML='<summary>筛选与整理（可选）</summary>';
    for(const selector of ['.portfolio-themes','.portfolio-date-filter','#portfolio-selection-tools']){const element=hall.querySelector(selector);if(element)more.appendChild(element);}
    hall.querySelector('#portfolio-results').before(more);return template.innerHTML;
  }
  const cats=achievementHallCategories();
  const months=[...new Set(all.map(e=>hallMonthKey(e.date)))];
  if(!months.includes(simpleHall.month))simpleHall.month='all';
  if(!cats.some(c=>c.id===simpleHall.category))simpleHall.category='all';
  return '<section class="portfolio-hall simple-achievement-hall" id="portfolio-hall">'
    +simpleHallHeader(all.length)
    +'<div class="simple-hall-filters" role="group" aria-label="筛选荣誉成就">'
    +'<input id="simple-hall-query" type="search" aria-label="搜索成就" value="'+escapeIslandText(simpleHall.query)+'" placeholder="搜索名称、项目或关键词" oninput="filterSimpleHall()">'
    +hallFilterSelect('simple-hall-category','筛选分类',[['all','全部分类'],...cats.map(c=>[c.id,c.label])],simpleHall.category)
    +hallFilterSelect('simple-hall-month','筛选月份',[['all','全部时间'],...months.map(m=>[m,hallMonthLabel(m)])],simpleHall.month)
    +'<button type="button" id="simple-hall-reset" onclick="resetSimpleHallFilters()" hidden>清空筛选</button></div>'
    +'<p id="simple-hall-message" role="status"></p>'
    +'<span id="simple-hall-count" class="hall-visually-hidden" role="status"></span>'
    +'<div id="simple-hall-results"></div>'
    +'<div id="simple-hall-pagination" class="batch-pagination"></div>'
    +'<details class="simple-hall-optional"><summary>需要翻看全部日常打卡与历史记录？</summary>'
    +'<p class="growth-muted">日常练习打卡、随记和尝试记录保存在历史记录与各项目脑图中，需要发给家长时可以从这里挑选。</p>'
    +growthAction('📮 打开全部历史记录并寄信给家长','openGrowthHistory()',true)
    +'</details></section>';
};

function hallFilterSelect(id,label,options,value){
  return '<select id="'+id+'" aria-label="'+label+'" onchange="filterSimpleHall()">'
    +options.map(([key,name])=>'<option value="'+escapeIslandText(key)+'"'+(key===value?' selected':'')+'>'+escapeIslandText(name)+'</option>').join('')+'</select>';
}
function renderAchievementTrophyCard(entry,categories){
  const category=categories.get(entry.category)||{icon:'🏆',name:entry.data.projectTypeLabel||'荣誉成就'};
  const origin=entry.originTag.replace(/^\S+\s+/u,'');
  const source=[...new Set([origin,entry.projectName].filter(Boolean))].join(' · ');
  return hallCompactCard(entry,{category:entry.category,label:category.name,icon:category.icon,source,action:'openSimpleHallRecord'},'achievement-trophy-card');
}

function renderSimpleHallRecords(){
  const results=document.getElementById('simple-hall-results');if(!results)return;
  const matches=simpleHallEntries(),pages=Math.max(1,Math.ceil(matches.length/hallPageSize));
  simpleHall.page=Math.max(0,Math.min(simpleHall.page,pages-1));
  const hasFilter=Boolean(simpleHall.query.trim()||simpleHall.category!=='all'||simpleHall.month!=='all');
  const categories=new Map(achievementHallCategories().map(c=>[c.id,c]));
  results.innerHTML=renderHallTimeline(hallPageEntries(matches,simpleHall.page),entry=>renderAchievementTrophyCard(entry,categories),matches)
    ||'<div class="portfolio-empty achievement-empty-state"><h2>'+(hasFilter?'没有符合条件的成就':'还没有荣誉成就')+'</h2><p>'+(hasFilter?'可以换一个关键词、分类或月份。':'可以手动新增成就，或在项目目标评估达成后将它收入成就馆。')+'</p></div>';
  loadHallPhotos(results);
  document.getElementById('simple-hall-count').textContent='共 '+matches.length+' 项荣誉成就';
  document.getElementById('simple-hall-message').textContent=simpleHall.message;
  document.getElementById('simple-hall-reset').hidden=!hasFilter;
  document.getElementById('simple-hall-pagination').innerHTML=pages>1?growthAction('上一页','pageSimpleHall(-1)',true)+'<span>第 '+(simpleHall.page+1)+' / '+pages+' 页</span>'+growthAction('下一页','pageSimpleHall(1)',true):'';
  const buttons=document.querySelectorAll('#simple-hall-pagination button');if(buttons.length){buttons[0].disabled=simpleHall.page===0;buttons[1].disabled=simpleHall.page===pages-1;}
}

renderPortfolioResults=function(){if(simpleHall.view==='achievements')return renderSimpleHallRecords();return simpleHallLegacyResults();};
function setSimpleHallCategory(cat){simpleHall.category=cat==='all'||achievementHallCategories().some(c=>c.id===cat)?cat:'all';simpleHall.page=0;simpleHall.message='';updateAchieveWorkspaceLiveDOM();}
function setSimpleHallKind(kind){return setSimpleHallCategory(kind);}
function filterSimpleHall(){
  simpleHall.query=document.getElementById('simple-hall-query').value;
  simpleHall.category=document.getElementById('simple-hall-category').value;
  simpleHall.month=document.getElementById('simple-hall-month').value;
  simpleHall.page=0;simpleHall.message='';renderSimpleHallRecords();
}
function resetSimpleHallFilters(){simpleHall.query='';simpleHall.category='all';simpleHall.month='all';simpleHall.page=0;simpleHall.message='';updateAchieveWorkspaceLiveDOM();document.getElementById('simple-hall-query')?.focus();}
function pageSimpleHall(delta){simpleHall.page+=delta;renderSimpleHallRecords();document.getElementById('simple-hall-results')?.scrollIntoView({block:'start'});}
function setSimpleHallView(view){simpleHall.view=view==='collection'?'collection':'achievements';simpleHall.page=0;updateAchieveWorkspaceLiveDOM();}
function openSimpleHallRecord(key){
  const colon=key.indexOf(':'),kind=key.slice(0,colon),id=key.slice(colon+1);
  if(kind==='highlight'||kind==='achievement'){openAchievementDetailModal(kind==='highlight'?'accidental':'cultivation',id);return true;}
  if(kind==='journal'){const entry=currentHistoryEntries().find(e=>e.key===key);return entry?openGrowthJournalDate(entry.date):false;}
  return openManagedHistoryItem(key);
}
function resetSimpleHall(){simpleHall={view:'achievements',query:'',category:'all',month:'all',page:0,message:''};if(portfolioSession){portfolioSession.view='all';portfolioSession.filter={query:'',theme:'all',moment:'all',favorite:false,from:'',to:''};portfolioSession.page=0;portfolioSession.selecting=false;portfolioSession.selected.clear();}}
const simpleHallEnter=enterSecondaryWorkspace;
enterSecondaryWorkspace=function(id,...args){if(id==='achieve'){saveGrowthJournalDraft();resetSimpleHall();}return simpleHallEnter(id,...args);};
const simpleHallChrome=installPortfolioChrome;
installPortfolioChrome=function(){
  simpleHallChrome();
  if(currentWsPavilion!=='achieve')return;
  const action=document.getElementById('ws-top-action-btn');
  if(action){
    const collection=simpleHall.view==='collection';
    action.title=collection?'新建一条珍藏':'手动新增一条荣誉成就';
    action.removeAttribute('onclick');
    action.onclick=collection?()=>openRegisterAccidentalAchievementModal():()=>openManualAchievementModal();
    const label=action.querySelector('.a-my-island-graph-tool-label');
    if(label)label.textContent=collection?'新建珍藏':'新增成就';
  }
  const crumb=document.getElementById('ws-crumb-view-leaf');
  if(crumb)crumb.textContent=simpleHall.view==='achievements'?'荣誉成就馆':'我的珍藏夹';
};
function revealHallAchievement(key,message){
  if(currentWsPavilion!=='achieve')enterSecondaryWorkspace('achieve','specialized');
  resetSimpleHall();
  const index=simpleHallEntries().findIndex(e=>e.key===key);
  if(index>=0)simpleHall.page=Math.floor(index/hallPageSize);
  simpleHall.message=message;
  updateAchieveWorkspaceLiveDOM();
  requestAnimationFrame(()=>{
    const row=[...document.querySelectorAll('.achievement-trophy-card')].find(e=>e.dataset.recordKey===key);
    row?.classList.add('is-new');row?.scrollIntoView({block:'nearest'});
  });
}
const simpleHallSubmit=submitRegisterAccidentalAchievement;
submitRegisterAccidentalAchievement=function(...args){
  const item=simpleHallSubmit(...args);
  if(item){
    item.createdAt=item.createdAt||new Date().toISOString();
    notifyIslandStateChanged();
    revealHallAchievement('highlight:'+item.id,'已收入生活高光《'+item.title+'》');
  }
  return item;
};
const simpleHallConfigure=configurePortfolioMetadata;
configurePortfolioMetadata=function(){simpleHallConfigure();const meta=PAVILION_META.achieve;if(meta){meta.specializedTitle='荣誉成就馆';meta.desc='按各场馆与生活高光分类，收录手动新增与目标评估达成沉淀的荣誉成就';}};
configurePortfolioMetadata();
