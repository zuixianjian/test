// Children's own collection: factual origins remain separate from personal meaning.
let portfolioSession=null,portfolioSourceSession=null,portfolioBatchPreview=null;
const hallPageSize=24;
const hallWeekdays=new Intl.DateTimeFormat('zh-CN',{weekday:'short'});
function portfolioData(){const s=window.ACHIEVEMENT_STATE;if(!s.portfolio||s.portfolio.schemaVersion!==1||!Array.isArray(s.portfolio.items)||!s.portfolio.notes||typeof s.portfolio.notes!=='object'||Array.isArray(s.portfolio.notes))s.portfolio=normalizePortfolio(s.portfolio);return s.portfolio;}
function currentPortfolioEntries(){portfolioData();return portfolioEntries(window.ACHIEVEMENT_STATE,getDomainState());}
function portfolioStatusText(entry){return entry.status==='passed'?'有已验收来源':entry.status==='attempted'?'真实尝试 · 尚未达标':entry.status==='manual'?'手动录入荣誉档案':entry.kind==='achievement'?'历史成果档案':entry.status==='legacy'?'历史记录 · 未核验':entry.kind==='collection'?'从已有记录收藏':'自己留下的经历';}
function portfolioSelect(id,label,options,value){return '<label class="growth-field" for="'+id+'">'+label+'<select id="'+id+'">'+Object.entries(options).map(([key,name])=>'<option value="'+key+'"'+(key===value?' selected':'')+'>'+escapeIslandText(name)+'</option>').join('')+'</select></label>';}
function hallMonthKey(date){return domainValidDate(date)?date.slice(0,7):'undated';}
function hallMonthLabel(key){return key==='undated'?'日期待确认':key.slice(0,4)+' 年 '+Number(key.slice(5))+' 月';}
function hallPageEntries(entries,page){return entries.slice(page*hallPageSize,(page+1)*hallPageSize);}
function renderHallTimeline(entries,renderEntry,matches=entries){
  const months=new Map(),totals=new Map();
  for(const entry of matches){
    const key=hallMonthKey(entry.date);
    totals.set(key,(totals.get(key)||0)+1);
  }
  for(const entry of entries){
    const month=hallMonthKey(entry.date),date=month==='undated'?'':entry.date;
    if(!months.has(month))months.set(month,new Map());
    const days=months.get(month);
    if(!days.has(date))days.set(date,[]);
    days.get(date).push(entry);
  }
  return Array.from(months,([month,days])=>'<section class="hall-month" data-hall-month="'+month+'">'
    +'<header class="hall-month-heading"><h2>'+hallMonthLabel(month)+'</h2><span>'+totals.get(month)+' 条</span></header><div class="hall-days">'
    +Array.from(days,([date,items])=>'<div class="hall-day" data-hall-date="'+date+'">'+(date
      ?'<time class="hall-date" datetime="'+date+'"><strong>'+date.slice(8)+' 日</strong>'+hallWeekdays.format(new Date(date+'T12:00:00'))+'</time>'
      :'<span class="hall-date" aria-hidden="true"><strong>—</strong></span>')
      +'<div class="hall-day-entries">'+items.map(renderEntry).join('')+'</div></div>').join('')
    +'</div></section>').join('');
}
function hallImageTag(path,url,removeOnError){
  if(url)return '<img src="'+escapeIslandText(url)+'" alt="" loading="lazy" decoding="async" onerror="'+removeOnError+'">';
  if(path&&window.__loadIslandAttachmentUrl)return '<img hidden data-hall-photo-path="'+escapeIslandText(path)+'" alt="" loading="lazy" decoding="async" onerror="'+removeOnError+'">';
  return '';
}
function loadHallPhotos(container){
  if(!window.__loadIslandAttachmentUrl)return;
  for(const image of container?.querySelectorAll('[data-hall-photo-path]')||[]){
    const path=image.dataset.hallPhotoPath;
    delete image.dataset.hallPhotoPath;
    window.__loadIslandAttachmentUrl(path).then(url=>{
      if(!url||!image.isConnected)return;
      image.src=url;
      image.hidden=false;
      image.closest('.hall-compact-card')?.classList.add('has-photo');
    }).catch(()=>{});
  }
}
function hallCompactCard(entry,{category,label,icon,source,action},className=''){
  const photos=entry.media.filter(item=>item?.type==='image'&&item.path);
  let url='';
  for(const photo of photos){
    url=window.__islandAttachmentUrl?.(photo.path);
    if(url)break;
  }
  const sourceText=escapeIslandText(source);
  return '<button type="button" class="hall-compact-card '+className+(url?' has-photo':'')+'" data-record-key="'+escapeIslandText(entry.key)
    +'" data-achievement-category="'+escapeIslandText(category)+'" onclick="'+escapeIslandText(action+'('+JSON.stringify(entry.key)+')')+'">'
    +'<span class="hall-card-cover" aria-hidden="true"><span>'+escapeIslandText(icon)+'</span>'
    +hallImageTag(photos[0]?.path,url,"this.closest('.hall-compact-card').classList.remove('has-photo');this.remove()")
    +(photos.length>1?'<span class="hall-photo-count">'+photos.length+' 张</span>':'')+'</span>'
    +'<span class="hall-card-copy"><strong title="'+escapeIslandText(entry.title)+'">'+escapeIslandText(entry.title)+'</strong>'
    +'<span class="hall-card-source" title="'+sourceText+'">'+sourceText+'</span>'
    +'<span class="hall-card-meta"><span class="hall-card-category">'+escapeIslandText(label)+'</span>'
    +(entry.media.length?'<span class="hall-card-files" aria-label="'+entry.media.length+' 份附件"><span aria-hidden="true">📎</span> '+entry.media.length+'</span>':'')
    +'</span></span><span class="hall-card-chevron" aria-hidden="true"></span></button>';
}
function portfolioCard(entry){
  const s=portfolioSession,meta=portfolioThemes[entry.theme],key=escapeIslandText(entry.key),title=escapeIslandText(entry.title);
  const source=[portfolioStatusText(entry),entry.interest||portfolioMoments[entry.moment]].join(' · ');
  return '<article class="portfolio-card hall-collection-card" data-portfolio-key="'+key+'" data-theme="'+entry.theme+'">'
    +(s.selecting?'<label class="portfolio-check"><input type="checkbox" data-portfolio-select="'+key+'" aria-label="选择'+title+'"'+(s.selected.has(entry.key)?' checked':'')+' onchange="togglePortfolioSelection('+escapeIslandText(JSON.stringify(entry.key))+',this.checked)"></label>':'')
    +hallCompactCard(entry,{category:entry.theme,label:meta.label,icon:meta.icon,source,action:'openPortfolioItem'})
    +'<button type="button" class="portfolio-star" aria-label="'+(entry.favorite?'取消常看':'设为常看')+'：'+title+'" aria-pressed="'+entry.favorite+'" onclick="favoritePortfolioItem('+escapeIslandText(JSON.stringify(entry.key))+')">'+(entry.favorite?'♥':'♡')+'</button></article>';
}
renderAchieveSpecializedWorkspace=function(){
  portfolioData();if(!portfolioSession)portfolioSession={view:'all',filter:{query:'',theme:'all',moment:'all',favorite:false,from:'',to:''},selecting:false,selected:new Set(),page:0};
  const s=portfolioSession,entries=currentPortfolioEntries(),themes=Object.entries(portfolioThemes).filter(([key])=>key!=='other'||entries.some(e=>e.theme==='other'));
  return '<section class="portfolio-hall" id="portfolio-hall"><header class="portfolio-hero"><div><small>成就馆 · 每个人都有自己的节奏</small><h1>我的成长收藏</h1><p>收藏学会的本领、勇敢的尝试，和你喜欢的每一点变化。</p></div><div class="portfolio-hero-actions">'+growthAction('＋ 留住一件小事','openRegisterAccidentalAchievementModal()')+growthAction('从已有记录收藏','openPortfolioSourcePicker()',true)+'</div></header><nav class="portfolio-views" aria-label="收藏视图">'+[['all','我的收藏'],['interests','兴趣足迹'],['changes','后来的发现']].map(([key,label])=>'<button type="button" aria-pressed="'+(s.view===key)+'" onclick="setPortfolioView(\''+key+'\')">'+label+'</button>').join('')+'</nav><div class="portfolio-themes" aria-label="按生活主题找收藏"><button type="button" aria-pressed="'+(s.filter.theme==='all')+'" onclick="setPortfolioTheme(\'all\')">全部主题</button>'+themes.map(([key,meta])=>'<button type="button" aria-pressed="'+(s.filter.theme===key)+'" onclick="setPortfolioTheme(\''+key+'\')">'+meta.icon+' '+meta.label+'</button>').join('')+'</div><div class="portfolio-search"><label class="growth-field">找一件事<input type="search" id="portfolio-query" value="'+escapeIslandText(s.filter.query)+'" placeholder="名字、兴趣或自己写下的话" oninput="applyPortfolioFilters()"></label>'+portfolioSelect('portfolio-moment','收藏理由',{all:'全部理由',...portfolioMoments},s.filter.moment).replace('<select id="portfolio-moment">','<select id="portfolio-moment" onchange="applyPortfolioFilters()">')+'<button type="button" class="portfolio-favorite-filter" id="portfolio-favorites" aria-pressed="'+s.filter.favorite+'" onclick="togglePortfolioFavoriteFilter()">♡ 只看常看</button></div><details class="portfolio-date-filter"><summary>按时间找</summary><div class="growth-two-col">'+growthInput('portfolio-from','从哪一天',s.filter.from,'date').replace('<input ','<input onchange="applyPortfolioFilters()" ')+growthInput('portfolio-to','到哪一天',s.filter.to,'date').replace('<input ','<input onchange="applyPortfolioFilters()" ')+'</div></details><p id="portfolio-filter-error" role="alert"></p><div id="portfolio-selection-tools" class="portfolio-selection-tools"></div><div id="portfolio-results">'+portfolioResultsHtml()+'</div><div id="portfolio-page" class="batch-pagination"></div></section>';
};
function portfolioMatches(){
  const s=portfolioSession;
  if(s.filter.from&&s.filter.to&&s.filter.from>s.filter.to)return [];
  return filterPortfolio(currentPortfolioEntries(),s.filter).filter(e=>
    (!s.filter.month||s.filter.month==='all'||hallMonthKey(e.date)===s.filter.month)
    &&(s.view!=='changes'||e.reflections.length));
}
function portfolioResultsHtml(){
  const matches=portfolioMatches(),s=portfolioSession;
  const pages=Math.max(1,Math.ceil(matches.length/hallPageSize));s.page=Math.min(s.page,pages-1);
  const items=hallPageEntries(matches,s.page);
  if(s.view==='interests'){
    const groups=interestFootprints(items);
    return groups.length?'<p class="portfolio-explain">这些名字由你自己填写。喜欢可以变化，也可以停一停、换个方向。</p>'+groups.map(g=>'<section class="portfolio-interest"><header><h2>'+escapeIslandText(g.name)+'</h2><span>'+g.items.length+' 页自己的经历</span></header><div class="portfolio-grid">'+g.items.map(portfolioCard).join('')+'</div></section>').join(''):'<div class="portfolio-empty"><span>🎨</span><h2>你最近喜欢什么？</h2><p>打开一条收藏，在“用自己的话记住”里填上兴趣名字，就能看到这件事一路留下的足迹。</p>'+growthAction('看看我的收藏',"setPortfolioView('all')",true)+'</div>';
  }
  return items.length?renderHallTimeline(items,portfolioCard,matches):'<div class="portfolio-empty"><span>🌱</span><h2>'+(s.view==='changes'?'过些时候，再看看当时的自己':'每一件小事，都可以有它的一页')+'</h2><p>'+(s.view==='changes'?'打开收藏，写下“后来的发现”，这里会保留想法变化。':'可以留一句话、放一张照片，也可以从已有记录中选一件。没有符合筛选的收藏时，试着换个条件。')+'</p>'+growthAction('留住一件小事','openRegisterAccidentalAchievementModal()',true)+growthAction('从已有记录收藏','openPortfolioSourcePicker()',true)+'</div>';
}
function renderPortfolioResults(){
  if(!document.getElementById('portfolio-results'))return;
  const s=portfolioSession,matches=portfolioMatches(),results=document.getElementById('portfolio-results');
  results.innerHTML=portfolioResultsHtml();loadHallPhotos(results);
  document.getElementById('portfolio-filter-error').textContent=s.filter.from&&s.filter.to&&s.filter.from>s.filter.to?'起始日期不能晚于结束日期。':'';
  const tools=document.getElementById('portfolio-selection-tools');tools.innerHTML=(s.selecting?growthAction('全选当前页','selectPortfolioPage()',true)+growthAction('清空选择','clearPortfolioSelection()',true)+growthAction('批量整理','previewPortfolioBatch()',true)+growthAction('📮 发邮件给家长','sharePortfolioSelectionByMail()')+growthAction('退出选择','exitPortfolioSelection()',true):growthAction('选择与整理','enterPortfolioSelection()',true))+'<span role="status">'+(s.selecting?'已选 '+s.selected.size+' 项 · 最多500项':'找到 '+matches.length+' 页收藏')+'</span>'+(portfolioData().lastBatch?growthAction('撤销最近整理','undoPortfolioBatch()',true):'')+(portfolioData().lastRemoved?growthAction('撤销移出收藏','undoPortfolioRemoval()',true):'');
  const pages=Math.max(1,Math.ceil(matches.length/hallPageSize)),pager=document.getElementById('portfolio-page');
  pager.innerHTML=pages>1?growthAction('上一页','setPortfolioPage(-1)',true)+'<span>第 '+(s.page+1)+' / '+pages+' 页</span>'+growthAction('下一页','setPortfolioPage(1)',true):'';
  const buttons=pager.querySelectorAll('button');if(buttons.length){buttons[0].disabled=s.page===0;buttons[1].disabled=s.page===pages-1;}
}
const portfolioUpdateWorkspace=updateAchieveWorkspaceLiveDOM;
updateAchieveWorkspaceLiveDOM=function(){portfolioUpdateWorkspace();installPortfolioChrome();renderPortfolioResults();};
const portfolioRenderWorkspace=renderWorkspaceContent;
renderWorkspaceContent=function(...args){const result=portfolioRenderWorkspace(...args);installPortfolioChrome();renderPortfolioResults();return result;};
function installPortfolioChrome(){
  const page=document.getElementById('secondary-workspace-view');page?.classList.toggle('is-portfolio',currentWsPavilion==='achieve');
  if(currentWsPavilion!=='achieve')return;
  const action=document.getElementById('ws-top-action-btn');if(action){action.title='留住一件学习、生活或兴趣探索的小事';const label=action.querySelector('.a-my-island-graph-tool-label');if(label)label.textContent='留一页收藏';}
  const leaf=document.getElementById('ws-crumb-view-leaf');if(leaf)leaf.textContent='我的成长收藏';
  const more=document.querySelector('#portfolio-hall .portfolio-date-filter'),moment=document.getElementById('portfolio-moment')?.closest('label');
  if(more&&moment&&!more.contains(moment)){more.querySelector('summary').textContent='更多筛选：理由和日期';more.querySelector('.growth-two-col').prepend(moment);document.querySelector('#portfolio-hall .portfolio-search').classList.add('portfolio-search-simple');}
}
function setPortfolioView(view){if(!['all','interests','changes'].includes(view))return;portfolioSession.view=view;portfolioSession.page=0;portfolioSession.selected.clear();updateAchieveWorkspaceLiveDOM();}
function setPortfolioTheme(theme){portfolioSession.filter.theme=theme;portfolioSession.page=0;portfolioSession.selected.clear();updateAchieveWorkspaceLiveDOM();}
function applyPortfolioFilters(){const s=portfolioSession;s.filter={...s.filter,query:document.getElementById('portfolio-query').value,moment:document.getElementById('portfolio-moment').value,from:document.getElementById('portfolio-from').value,to:document.getElementById('portfolio-to').value,month:document.getElementById('portfolio-month')?.value||'all'};s.page=0;s.selected.clear();renderPortfolioResults();}
function togglePortfolioFavoriteFilter(){portfolioSession.filter.favorite=!portfolioSession.filter.favorite;portfolioSession.page=0;portfolioSession.selected.clear();document.getElementById('portfolio-favorites').setAttribute('aria-pressed',String(portfolioSession.filter.favorite));renderPortfolioResults();}
function setPortfolioPage(delta){const s=portfolioSession;s.page=Math.max(0,Math.min(s.page+delta,Math.ceil(portfolioMatches().length/hallPageSize)-1));renderPortfolioResults();document.querySelector('#portfolio-results .hall-compact-card')?.focus();}
function favoritePortfolioItem(key){const entry=currentPortfolioEntries().find(e=>e.key===key);if(!entry)return;annotatePortfolio(window.ACHIEVEMENT_STATE,getDomainState(),[key],{favorite:!entry.favorite});notifyIslandStateChanged();renderPortfolioResults();}
function portfolioJournalSnapshot(data){
  return growthReadOnlyFields([['心情',data.mood],['精力',data.energy],['保存状态',data.draft?'草稿':'已保存']])
    +growthReadOnlySection('随记正文',data.text?'<p class="growth-story">'+escapeIslandText(data.text)+'</p>':'')
    +growthReadOnlySection('当时的活动',growthReadOnlyList((data.autoLogs||[]).map(log=>typeof log==='string'?log:log?.text)))
    +growthReadOnlySection('照片、视频和录音',growthReadOnlyMedia(data.media))
    +growthReadOnlySection('之前保存的版本',(data.versions||[]).map(version=>
      '<article class="growth-story-card">'+growthReadOnlyFields([
        ['保存时间',formatLocalLedgerTime(version.savedAt||version.updatedAt)],['心情',version.mood],['精力',version.energy]
      ])+(version.text?'<p>'+escapeIslandText(version.text)+'</p>':'')+growthReadOnlyMedia(version.media)+'</article>'
    ).join(''));
}
function portfolioSourceSnapshotHtml(entry){
  const snapshot=entry.sourceSnapshot;
  if(!snapshot)return '';
  const kind=snapshot.kind||entry.sourceRef?.kind,data=snapshot.data;
  let content;
  if(data&&kind==='record')content=growthExecutionRecordDetails(data);
  else if(data&&kind==='observation')content=observationContent(data);
  else if(data&&kind==='journal')content=portfolioJournalSnapshot(data);
  else if(data&&kind==='principle'){
    content='<p class="growth-story">'+escapeIslandText(snapshot.body||personalPrincipleBody(data))+'</p>'
      +growthReadOnlySection('当时关联的经历',growthReadOnlyList((data.sourceRefs||[]).map(ref=>[ref.date,ref.title].filter(Boolean).join(' · '))))
      +growthReadOnlySection('照片、视频和录音',growthReadOnlyMedia(data.media))
      +growthReadOnlySection('之前的规范版本',(data.versions||[]).map(version=>
        '<article class="growth-story-card"><h4>'+escapeIslandText([version.date,version.title].filter(Boolean).join(' · '))+'</h4>'+
        '<p>'+escapeIslandText(personalPrincipleBody(version))+'</p>'+growthReadOnlyMedia(version.media)+'</article>'
      ).join(''));
  }else content='<p class="growth-story">'+escapeIslandText(snapshot.body||entry.description||'当时没有保存更多内容。')+'</p>';
  return '<details class="growth-readonly-details portfolio-source-snapshot"><summary>收藏时的来源与内容</summary>'+
    growthReadOnlyFields([['记录名称',snapshot.title],['记录类型',historyKindNames[kind]],['记录日期',snapshot.date||entry.sourceRef?.date]])+
    content+'</details>';
}
function portfolioDetailMedia(items){
  const photos=items.filter(item=>item?.id&&item.type==='image'&&item.path);
  const other=items.filter(item=>item?.id&&!photos.includes(item));
  return (photos.length?'<section><h3>照片 · '+photos.length+' 张</h3><div class="hall-photo-gallery">'+photos.map(photo=>{
    const url=window.__islandAttachmentUrl?.(photo.path),name=escapeIslandText(photo.name||'照片');
    return '<button type="button" class="hall-photo-preview" aria-label="查看原图 '+name+'" title="'+name+'" onclick="'
      +escapeIslandText('openDomainMedia('+JSON.stringify(photo.id)+')')+'"><span>'+name+'</span>'
      +hallImageTag(photo.path,url,'this.remove()')+'</button>';
  }).join('')+'</div></section>':'')
    +(other.length?'<section><h3>其他附件 · '+other.length+' 份</h3>'+growthReadOnlyMedia(other)+'</section>':'');
}
function portfolioDetailHtml(entry,showTitle=true){
  const honorCategory=entry.kind==='highlight'?'生活高光':entry.raw.projectTypeLabel||PAVILION_META[entry.raw.projectType]?.name;
  const meta=[domainValidDate(entry.date)?entry.date:'日期待确认',honorCategory||portfolioThemes[entry.theme].label].join(' · ');
  const source=entry.raw.projectName||entry.raw.issuer||historyKindNames[entry.sourceRef?.kind];
  const key=JSON.stringify(entry.key);
  const canAnnotate=domainValidDate(entry.date);
  return '<article class="portfolio-detail">'
    +(showTitle?'<p class="portfolio-detail-meta">'+escapeIslandText(meta)+'</p><h2>'+escapeIslandText(entry.title)+'</h2>':'')
    +(entry.description?'<p class="portfolio-story">'+escapeIslandText(entry.description)+'</p>':'')
    +'<section><h3>来源</h3><p class="hall-detail-source">'+escapeIslandText([portfolioStatusText(entry),source].filter(Boolean).join(' · '))+'</p></section>'
    +(entry.metrics.length?'<section><h3>验收指标</h3><dl class="hall-detail-metrics">'+entry.metrics.map(metric=>{
      const target=metric.target??metric.targetValue,actual=metric.actual??metric.measurement;
      const unit=metric.unit||'';
      return '<div><dt>'+escapeIslandText(metric.name||'指标')+'</dt><dd>实测 '+escapeIslandText(growthMetricValue(actual,unit))
        +'　目标 '+escapeIslandText(growthMetricValue(target,unit))+'</dd></div>';
    }).join('')+'</dl></section>':'')
    +portfolioDetailMedia(entry.media)
    +(entry.meaning?'<section><h3>我想记住</h3><p class="portfolio-story">'+escapeIslandText(entry.meaning)+'</p></section>':'')
    +(entry.interest?'<p>和我的兴趣“'+escapeIslandText(entry.interest)+'”有关</p>':'')
    +'<div class="portfolio-detail-actions">'
    +(entry.sourceProjectId?growthAction('定位源项目','jumpFromAchieveToProjectWorkspace('+JSON.stringify(entry.raw.projectType)+','+JSON.stringify(entry.id)+')',true):'')
    +(canAnnotate?growthAction('寄信给家长','sharePortfolioKeysByMail('+JSON.stringify([entry.key])+')',true):'')
    +(entry.sourceRef?growthAction('查看原始记录','openPortfolioOriginal('+key+')',true):entry.sourceRecordId?growthAction('查看当时的执行记录','openDomainRecord('+JSON.stringify(entry.sourceRecordId)+')',true):'')
    +(canAnnotate?growthAction('用自己的话记住','openPortfolioMeaning('+key+')',true)+growthAction('写下后来的发现','openPortfolioReflection('+key+')',true):'')
    +(entry.kind==='collection'?growthAction('移出收藏','confirmPortfolioRemoval('+key+')',true):'')+'</div>'
    +(entry.reflections.length?'<section><h3>后来的发现</h3>'+entry.reflections.map(r=>'<article class="portfolio-reflection"><small>'+escapeIslandText(r.date)+'</small><p class="portfolio-story">'+escapeIslandText(r.noticed)+'</p>'+(r.next?'<p>接下来想试：'+escapeIslandText(r.next)+'</p>':'')+growthReadOnlyMedia(r.media)+'</article>').join('')+'</section>':'')
    +portfolioSourceSnapshotHtml(entry)+'</article>';
}
renderAchievementModalBody=function(type,item){
  const kind=type==='cultivation'?'achievement':'highlight';
  let entry=currentPortfolioEntries().find(e=>e.key===kind+':'+item.id);
  if(!entry&&item){
    const note=portfolioData().notes[kind+':'+item.id]||{};
    entry={key:kind+':'+item.id,id:item.id,kind,date:domainValidDate(item.date)?item.date:'日期待确认',title:String(item.title||'旧记录'),description:String(item.desc||item.description||''),theme:portfolioThemes[note.theme]?note.theme:portfolioDefaultTheme(item),moment:portfolioMoments[note.moment]?note.moment:'remember',interest:String(note.interest||''),meaning:String(note.meaning||''),favorite:!!note.favorite,reflections:Array.isArray(note.reflections)?note.reflections:[],versions:note.versions||[],media:item.media||[],metrics:item.metrics||[],sourceRef:null,sourceRecordId:item.sourceRecordId||null,sourceProjectId:item.sourceProjectId||null,sourceNodeId:item.sourceNodeId||null,sourceSnapshot:null,status:'legacy',raw:item,note};
  }
  if(!entry)return '<p>这条历史收藏暂时无法读取。</p>';
  document.getElementById('portfolio-detail-title').textContent=entry.title;
  const category=kind==='highlight'?'生活高光':item.projectTypeLabel||PAVILION_META[item.projectType]?.name;
  document.getElementById('portfolio-detail-caption').textContent=[entry.date,category].filter(Boolean).join(' · ');
  return portfolioDetailHtml(entry,false);
};
function openPortfolioItem(key){const entry=currentPortfolioEntries().find(e=>e.key===key);if(!entry)return false;if(entry.kind==='achievement'||entry.kind==='highlight'){openAchievementDetailModal(entry.kind==='achievement'?'cultivation':'accidental',entry.id);return true;}const dialog=growthDialog('portfolio-entry-dialog','看看当时的自己',portfolioDetailHtml(entry));dialog.dataset.portfolioKey=key;loadHallPhotos(dialog);return true;}
function openPortfolioOriginal(key){
  const entry=currentPortfolioEntries().find(item=>item.key===key),ref=entry?.sourceRef;
  if(!ref)return false;
  const source=currentHistoryEntries().find(item=>item.kind===ref.kind&&item.id===ref.id);
  if(source){
    closeGrowthDialog('portfolio-entry-dialog');closeAchievementDetailModal();
    return openManagedHistoryItem(source.key);
  }
  if(!entry.sourceSnapshot){showIslandToast('没有找到这条原始记录。');return false;}
  if(document.getElementById('portfolio-entry-dialog')?.dataset.portfolioKey!==key)openPortfolioItem(key);
  const details=document.querySelector('#portfolio-entry-dialog .portfolio-source-snapshot');
  if(!details)return false;
  details.open=true;
  details.querySelector('summary')?.focus();
  showIslandToast('原记录已不可用，正在查看收藏时的内容。');
  return true;
}
function openPortfolioMeaning(key){const e=currentPortfolioEntries().find(e=>e.key===key);if(!e)return;growthDialog('portfolio-meaning-dialog','用自己的话记住','<p>'+escapeIslandText(e.title)+'</p>'+portfolioSelect('portfolio-edit-theme','生活主题',Object.fromEntries(Object.entries(portfolioThemes).map(([k,v])=>[k,v.label])),e.theme)+portfolioSelect('portfolio-edit-moment','收藏理由',portfolioMoments,e.moment)+growthInput('portfolio-edit-meaning','这对我有什么意义？（选填）',e.meaning)+growthInput('portfolio-edit-interest','和哪个兴趣有关？（选填，最多24字）',e.interest,'text')+(e.kind==='highlight'?'<details><summary>修改我录入的这件事（保留之前版本）</summary>'+growthInput('portfolio-edit-title','名称',e.title,'text')+growthInput('portfolio-edit-date','发生日期',e.date,'date')+growthInput('portfolio-edit-description','发生了什么',e.description)+'</details>':'')+'<p id="portfolio-meaning-error" role="alert"></p>'+growthAction('保存自己的理解','savePortfolioMeaning('+JSON.stringify(key)+')'));}
function savePortfolioMeaning(key){try{const entry=currentPortfolioEntries().find(e=>e.key===key);if(entry?.kind==='highlight'){const patch={title:document.getElementById('portfolio-edit-title').value,date:document.getElementById('portfolio-edit-date').value,desc:document.getElementById('portfolio-edit-description').value},validation=JSON.parse(JSON.stringify(window.ACHIEVEMENT_STATE));revisePortfolioMemory(validation,entry.id,patch);annotatePortfolio(validation,getDomainState(),[key],{theme:document.getElementById('portfolio-edit-theme').value,moment:document.getElementById('portfolio-edit-moment').value,meaning:document.getElementById('portfolio-edit-meaning').value,interest:document.getElementById('portfolio-edit-interest').value});revisePortfolioMemory(window.ACHIEVEMENT_STATE,entry.id,patch);}annotatePortfolio(window.ACHIEVEMENT_STATE,getDomainState(),[key],{theme:document.getElementById('portfolio-edit-theme').value,moment:document.getElementById('portfolio-edit-moment').value,meaning:document.getElementById('portfolio-edit-meaning').value,interest:document.getElementById('portfolio-edit-interest').value});}catch(error){document.getElementById('portfolio-meaning-error').textContent=error.message;return false;}closeGrowthDialog('portfolio-meaning-dialog');notifyIslandStateChanged();updateAchieveWorkspaceLiveDOM();refreshOpenPortfolioItem(key);return true;}
function openPortfolioReflection(key){const e=currentPortfolioEntries().find(e=>e.key===key);if(!e)return;growthDialog('portfolio-reflection-dialog','后来，你发现了什么？','<p>回看 '+escapeIslandText(e.date+' · '+e.title)+'</p>'+growthInput('portfolio-reflection-noticed','和那时相比，我现在有了什么发现？')+growthInput('portfolio-reflection-next','接下来想试什么，也可以先停一停（选填）')+recordDrawingControls('portfolio-reflection-boards')+'<p id="portfolio-reflection-error" role="alert"></p>'+growthAction('留下这次发现','savePortfolioReflection('+JSON.stringify(key)+')'));}
function savePortfolioReflection(key){try{appendPortfolioReflection(window.ACHIEVEMENT_STATE,getDomainState(),key,document.getElementById('portfolio-reflection-noticed').value,document.getElementById('portfolio-reflection-next').value,undefined,recordDraftBoards('portfolio-reflection-boards'));}catch(error){document.getElementById('portfolio-reflection-error').textContent=error.message;return false;}closeGrowthDialog('portfolio-reflection-dialog');domainEvent('portfolio.reflected',key,'为一页收藏留下后来的发现');updateAchieveWorkspaceLiveDOM();refreshOpenPortfolioItem(key);return true;}
function refreshOpenPortfolioItem(key){const e=currentPortfolioEntries().find(e=>e.key===key);if(!e)return;const body=document.getElementById('achievement-detail-modal-body');if(document.getElementById('achievement-detail-modal')?.style.display==='flex'&&window.activeDomainAchievementId===e.id){body.innerHTML=renderAchievementModalBody(e.kind==='achievement'?'cultivation':'accidental',e.raw);loadHallPhotos(body);}const own=document.querySelector('#portfolio-entry-dialog .growth-sheet-body');if(own){own.innerHTML=portfolioDetailHtml(e);loadHallPhotos(own);}}
function openPortfolioSourcePicker(){portfolioSourceSession={query:'',kind:'all',page:0,preview:null};growthDialog('portfolio-source-dialog','从已有记录里，挑一件想留下的事','<p>收藏保留来源和当时内容。一次尝试也可以收藏，不会变成验收通过。</p><div class="growth-two-col"><label class="growth-field">搜索记录<input id="portfolio-source-query" type="search" oninput="filterPortfolioSources()"></label>'+portfolioSelect('portfolio-source-kind','记录类型',{all:'全部记录',observation:'观察与发现',record:'执行与尝试',journal:'每日随记',principle:'我的原则'},'all').replace('<select id="portfolio-source-kind">','<select id="portfolio-source-kind" onchange="filterPortfolioSources()">')+'</div><div id="portfolio-source-results"></div><div id="portfolio-source-pages" class="batch-pagination"></div>');renderPortfolioSources();}
function portfolioSources(){const s=portfolioSourceSession;return filterHistoryEntries(currentHistoryEntries().filter(e=>['observation','record','journal','principle'].includes(e.kind)),{query:s.query,kind:s.kind});}
function filterPortfolioSources(){Object.assign(portfolioSourceSession,{query:document.getElementById('portfolio-source-query').value,kind:document.getElementById('portfolio-source-kind').value,page:0});renderPortfolioSources();}
function renderPortfolioSources(){const matches=portfolioSources(),s=portfolioSourceSession;s.page=Math.max(0,Math.min(s.page,Math.ceil(matches.length/12)-1));document.getElementById('portfolio-source-results').innerHTML=matches.slice(s.page*12,(s.page+1)*12).map(e=>'<article class="portfolio-source-card"><small>'+escapeIslandText(e.date+' · '+(historyKindNames[e.kind]||'记录')+' · '+(historyStatusNames[e.status]||'已记录'))+'</small><h3>'+escapeIslandText(e.title)+'</h3><p>'+escapeIslandText(e.body.slice(0,140))+'</p>'+growthAction('看看并收藏','previewPortfolioSource('+JSON.stringify(e.key)+')',true)+'</article>').join('')||'<p>这里还没有记录。可以先留住一件小事，或到首页记一件事。</p>';document.getElementById('portfolio-source-pages').innerHTML=growthAction('上一页','setPortfolioSourcePage(-1)',true)+'<span>第 '+(s.page+1)+' / '+Math.max(1,Math.ceil(matches.length/12))+' 页</span>'+growthAction('下一页','setPortfolioSourcePage(1)',true);}
function setPortfolioSourcePage(delta){portfolioSourceSession.page+=delta;renderPortfolioSources();}
function previewPortfolioSource(key){const e=currentHistoryEntries().find(e=>e.key===key);if(!e)return false;portfolioSourceSession.preview={key,fingerprint:JSON.stringify(e.data)};growthDialog('portfolio-source-preview','这件事，想留下吗？','<p>'+escapeIslandText(e.date+' · '+(historyStatusNames[e.status]||'已记录'))+'</p><h3>'+escapeIslandText(e.title)+'</h3><p class="portfolio-story">'+escapeIslandText(e.body||'保存了影像或感受。')+'</p><p>保留当时内容和来源，不修改原记录或完成进度。</p><p id="portfolio-source-error" role="alert"></p>'+growthAction('收藏这条经历','savePortfolioSource()'));return e;}
function savePortfolioSource(){const preview=portfolioSourceSession?.preview,e=currentHistoryEntries().find(e=>e.key===preview?.key);if(!e||JSON.stringify(e.data)!==preview.fingerprint){document.getElementById('portfolio-source-error').textContent='原记录已变化，请重新查看后再收藏。';return false;}const result=collectPortfolioSource(window.ACHIEVEMENT_STATE,e);closeGrowthDialog('portfolio-source-preview');closeGrowthDialog('portfolio-source-dialog');if(result.created)domainEvent('portfolio.collected',result.item.id,'收藏一段已有的成长经历');updateAchieveWorkspaceLiveDOM();openPortfolioItem('collection:'+result.item.id);return result.item;}
function enterPortfolioSelection(){portfolioSession.selecting=true;renderPortfolioResults();}
function exitPortfolioSelection(){portfolioSession.selecting=false;portfolioSession.selected.clear();renderPortfolioResults();}
function clearPortfolioSelection(){portfolioSession.selected.clear();renderPortfolioResults();}
function togglePortfolioSelection(key,checked){const s=portfolioSession;if(checked&&s.selected.size>=500){showIslandToast('一次最多选择500项，请分批整理。');renderPortfolioResults();return;}s.selected[checked?'add':'delete'](key);renderPortfolioResults();}
function selectPortfolioPage(){const s=portfolioSession,items=hallPageEntries(portfolioMatches(),s.page);if(new Set([...s.selected,...items.map(e=>e.key)]).size>500){showIslandToast('一次最多500项，请缩小筛选范围。');return false;}items.forEach(e=>s.selected.add(e.key));renderPortfolioResults();return true;}
function portfolioNotesFingerprint(keys){const p=portfolioData();return JSON.stringify(keys.map(key=>({key,note:p.notes[key]||null,raw:currentPortfolioEntries().find(e=>e.key===key)?.raw||null})));}
function previewPortfolioBatch(){const keys=[...portfolioSession.selected],entries=currentPortfolioEntries().filter(e=>keys.includes(e.key));if(!entries.length){showIslandToast('先选择想整理的收藏。');return false;}portfolioBatchPreview={keys,fingerprint:portfolioNotesFingerprint(keys)};growthDialog('portfolio-batch-dialog','整理这些收藏','<p>将处理 '+entries.length+' 页收藏，不改变原始记录、真实结果或媒体。</p><div class="batch-object-list">'+entries.map(e=>'<p>'+escapeIslandText(e.title)+'</p>').join('')+'</div>'+portfolioSelect('portfolio-batch-theme','统一主题',{'':'不修改主题',...Object.fromEntries(Object.entries(portfolioThemes).map(([k,v])=>[k,v.label]))},'')+portfolioSelect('portfolio-batch-favorite','常看设置',{'':'不修改常看',yes:'都设为常看',no:'都取消常看'},'')+'<p id="portfolio-batch-error" role="alert"></p>'+growthAction('确认整理','applyPortfolioBatch()'));return true;}
function applyPortfolioBatch(){const preview=portfolioBatchPreview,error=document.getElementById('portfolio-batch-error');if(!preview||preview.fingerprint!==portfolioNotesFingerprint(preview.keys)){if(error)error.textContent='收藏内容已变化，请重新预览。';return false;}const theme=document.getElementById('portfolio-batch-theme').value,favorite=document.getElementById('portfolio-batch-favorite').value,patch={};if(theme)patch.theme=theme;if(favorite)patch.favorite=favorite==='yes';if(!Object.keys(patch).length){error.textContent='请选择要调整的主题或常看设置。';return false;}const p=portfolioData(),before=preview.keys.map(key=>({key,note:p.notes[key]?JSON.parse(JSON.stringify(p.notes[key])):null}));annotatePortfolio(window.ACHIEVEMENT_STATE,getDomainState(),preview.keys,patch);portfolioData().lastBatch={keys:preview.keys,before,after:portfolioNotesFingerprint(preview.keys)};closeGrowthDialog('portfolio-batch-dialog');portfolioBatchPreview=null;notifyIslandStateChanged();renderPortfolioResults();return true;}
function undoPortfolioBatch(){const p=portfolioData(),batch=p.lastBatch;if(!batch)return false;if(portfolioNotesFingerprint(batch.keys)!==batch.after){showIslandToast('其中的收藏后来有修改，不能覆盖这些修改。');return false;}for(const item of batch.before){if(item.note)p.notes[item.key]=item.note;else delete p.notes[item.key];}delete p.lastBatch;notifyIslandStateChanged();renderPortfolioResults();return true;}
function sharePortfolioSelectionByMail(){return sharePortfolioKeysByMail([...portfolioSession.selected]);}
function sharePortfolioKeysByMail(keys){if(!keys?.length){showIslandToast('请先选择要发给爸爸妈妈的收藏。');return false;}return composeMailFromHistoryKeys(keys);}
function exportPortfolioSelection(){return exportPortfolioKeys([...portfolioSession.selected]);}
function exportPortfolioKeys(keys){if(!keys.length){showIslandToast('先选择要导出的收藏。');return false;}historyManagementSession={selected:new Set(keys),filter:{source:'portfolio'},exporting:false,exportSnapshot:null};return previewHistoryExport();}
function confirmPortfolioRemoval(key){const e=currentPortfolioEntries().find(e=>e.key===key);if(e?.kind!=='collection')return false;growthDialog('portfolio-remove-dialog','移出这页收藏？','<p>'+escapeIslandText(e.title)+'</p><p>只移出这页收藏，原始记录与原件保留。可撤销最近一次移出。</p>'+growthAction('确认移出收藏','removePortfolioItem('+JSON.stringify(key)+')'));return true;}
function removePortfolioItem(key){const p=portfolioData(),item=p.items.find(i=>'collection:'+i.id===key);if(!item)return false;p.lastRemoved={item:JSON.parse(JSON.stringify(item)),note:p.notes[key]?JSON.parse(JSON.stringify(p.notes[key])):null};p.items=p.items.filter(i=>i.id!==item.id);delete p.notes[key];closeGrowthDialog('portfolio-remove-dialog');closeGrowthDialog('portfolio-entry-dialog');portfolioSession?.selected.delete(key);notifyIslandStateChanged();updateAchieveWorkspaceLiveDOM();return true;}
function undoPortfolioRemoval(){const p=portfolioData(),removed=p.lastRemoved;if(!removed)return false;if(p.items.some(i=>i.id===removed.item.id||i.sourceRef?.kind===removed.item.sourceRef?.kind&&i.sourceRef?.id===removed.item.sourceRef?.id)){showIslandToast('这段经历已经重新收藏，未重复恢复。');return false;}p.items.unshift(removed.item);if(removed.note)p.notes['collection:'+removed.item.id]=removed.note;delete p.lastRemoved;notifyIslandStateChanged();updateAchieveWorkspaceLiveDOM();return true;}
const portfolioOpenHighlight=openRegisterAccidentalAchievementModal;
openRegisterAccidentalAchievementModal=function(){
  portfolioOpenHighlight();
  const date=document.getElementById('achieve-acc-date'),simple=isChildSimpleMode();
  if(!date.value)date.value=domainDate();
  date.max=domainDate();
  if(portfolioSession?.filter.theme&&portfolioSession.filter.theme!=='all'&&portfolioSession.filter.theme!=='other')document.getElementById('achieve-acc-category').value=portfolioSession.filter.theme;
  document.getElementById('portfolio-highlight-moment').value='remember';
  document.getElementById('portfolio-highlight-meaning').value='';
  document.getElementById('portfolio-highlight-interest').value='';
  document.getElementById('portfolio-highlight-basics').open=!simple;
  document.getElementById('portfolio-highlight-media').open=!simple;
  document.querySelector('#register-accidental-achievement-modal section>label').textContent='照片、视频或录音（选填）';
  installPortfolioModalKeys('register-accidental-achievement-modal',closeRegisterAccidentalAchievementModal);
  document.getElementById(simple?'achieve-acc-desc':'achieve-acc-title').focus();
};
const portfolioSubmitHighlight=submitRegisterAccidentalAchievement;
submitRegisterAccidentalAchievement=function(){const values={theme:document.getElementById('achieve-acc-category').value,moment:document.getElementById('portfolio-highlight-moment').value,meaning:document.getElementById('portfolio-highlight-meaning').value,interest:document.getElementById('portfolio-highlight-interest').value};if(!portfolioThemes[values.theme]||!portfolioMoments[values.moment]||values.meaning.length>1000||values.interest.trim().length>24){showIslandToast('请检查主题、收藏理由和选填文字长度。');return false;}const item=portfolioSubmitHighlight();if(item){annotatePortfolio(window.ACHIEVEMENT_STATE,getDomainState(),['highlight:'+item.id],values);notifyIslandStateChanged();updateAchieveWorkspaceLiveDOM();}return item;};
function installPortfolioModalKeys(id,close){const modal=document.getElementById(id);modal.__returnFocus=document.activeElement;modal.onkeydown=event=>{event.stopPropagation();if(event.key==='Escape'){event.preventDefault();close();return;}if(event.key==='Tab'){const controls=Array.from(modal.querySelectorAll('button,input,select,textarea,summary')).filter(e=>!e.disabled&&e.getClientRects().length),first=controls[0],last=controls.at(-1);if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}}};}
const portfolioOpenDetail=openAchievementDetailModal;
openAchievementDetailModal=function(...args){portfolioOpenDetail(...args);const modal=document.getElementById('achievement-detail-modal');if(modal?.style.display!=='flex')return;loadHallPhotos(modal);installPortfolioModalKeys('achievement-detail-modal',closeAchievementDetailModal);modal.querySelector('button')?.focus();};
const portfolioCloseDetail=closeAchievementDetailModal,portfolioCloseHighlight=closeRegisterAccidentalAchievementModal;
closeAchievementDetailModal=function(){const focus=document.getElementById('achievement-detail-modal')?.__returnFocus;portfolioCloseDetail();focus?.isConnected&&focus.focus();};
closeRegisterAccidentalAchievementModal=function(){const focus=document.getElementById('register-accidental-achievement-modal')?.__returnFocus;portfolioCloseHighlight();focus?.isConnected&&focus.focus();};
const portfolioAllMedia=allDomainMedia;
allDomainMedia=function(){return [...portfolioAllMedia(),...Object.values(portfolioData().notes).flatMap(note=>(note.reflections||[]).flatMap(r=>r.media||[])),...portfolioData().items.flatMap(i=>[...(i.media||[]),...(i.sourceSnapshot?.data?.media||[]),...(i.sourceSnapshot?.data?.versions||[]).flatMap(v=>v.media||[])])];};
const portfolioRestore=restoreBusinessViews;
function configurePortfolioMetadata(){const meta=PAVILION_META.achieve;if(meta){meta.specializedTitle='我的成长收藏';meta.desc='学习、生活与兴趣探索的经历收藏和变化回看';}}
restoreBusinessViews=function(...args){configurePortfolioMetadata();const result=portfolioRestore(...args);portfolioData();return result;};
configurePortfolioMetadata();
