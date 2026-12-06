// The hall is a read projection of original records; collection is optional.
const simpleHallKindNames={...historyKindNames,highlight:'生活记录',collection:'收藏记录',record:'打卡与尝试'};
let simpleHall={view:'records',query:'',kind:'all',page:0,message:''};
function simpleHallEntries(){
  const entries=currentHistoryEntries().map(e=>({...e})),note=window.NOTE_STATE,notes=portfolioData().notes;
  const meaningful=e=>String(e.text||'').trim()||e.media?.length||e.mood!=null||e.energy!=null;
  const drafts={...(note.historyDrafts||{})};
  if(domainValidDate(note.dateKey))drafts[note.dateKey]=growthJournalWorking(note.dateKey);
  for(const [date,draft]of Object.entries(drafts)){
    if(!domainValidDate(date)||date>domainDate()||!meaningful(draft))continue;
    const index=entries.findIndex(e=>e.kind==='journal'&&e.date===date),old=entries[index];
    if(old&&JSON.stringify([old.data.text||'',old.data.media||[],old.data.mood??null,old.data.energy??null])===JSON.stringify([draft.text||'',draft.media||[],draft.mood??null,draft.energy??null]))continue;
    const id=old?.id||'entry-'+date,entry={key:'journal:'+id,id,kind:'journal',date,title:draft.text?.slice(0,90)||'照片、录音或感受随记',body:draft.text||'',status:'draft',data:{...draft,id,date}};
    if(index>=0)entries[index]=entry;else entries.push(entry);
  }
  // Old undated highlights remain discoverable without inventing a date.
  for(const [kind,items]of [['highlight',window.ACHIEVEMENT_STATE.accidentalItems||[]],['achievement',window.ACHIEVEMENT_STATE.cultivationItems||[]]])for(const data of items){
    const key=kind+':'+data.id;if(data.id&&!entries.some(e=>e.key===key))entries.push({key,id:data.id,kind,date:domainValidDate(data.date)?data.date:'',title:String(data.title||'旧记录'),body:String(data.desc||data.description||''),status:'legacy',data});
  }
  const map=new Map(entries.map(e=>[e.key,e]));
  for(const e of entries){e.links=[];e.searchText=[e.title,e.body,e.date,...(e.data?.media||[]).map(m=>m.name)].join('\n');}
  for(const e of entries){
    const ref=e.kind==='collection'?e.data.sourceRef:e.kind==='achievement'&&e.data.sourceRecordId?{kind:'record',id:e.data.sourceRecordId}:null,target=ref&&map.get(ref.kind+':'+ref.id);
    if(target&&target!==e){e.representedBy=target.key;target.links.push({key:e.key,kind:e.kind,title:e.title});target.searchText+='\n'+e.searchText;}
    const annotated=notes[e.key];if(annotated){e.searchText+='\n'+[annotated.meaning,annotated.interest,...(annotated.reflections||[]).flatMap(r=>[r.noticed,r.next])].join('\n');if(e.representedBy)map.get(e.representedBy).searchText+='\n'+e.searchText;}
  }
  const query=simpleHall.query.trim().toLocaleLowerCase();
  const matches=entries.filter(e=>(simpleHall.kind==='all'||e.kind===simpleHall.kind)&&(!query||e.searchText.toLocaleLowerCase().includes(query))),visible=new Set(matches.map(e=>e.key));
  return matches.filter(e=>!e.representedBy||!visible.has(e.representedBy)).sort((a,b)=>String(b.date).localeCompare(String(a.date))||String(b.data.completedAt||b.data.createdAt||b.data.updatedAt||'').localeCompare(String(a.data.completedAt||a.data.createdAt||a.data.updatedAt||''))||a.key.localeCompare(b.key));
}
function simpleHallHeader(){return '<header class="portfolio-hero"><div><small>成就馆</small><h1>我的成长记录</h1><p>打卡、随记和生活中的小事，都可以在这里找到；也能回看自己的前后变化与年度画册。</p></div><div class="portfolio-hero-actions">'+growthAction('＋ 记一件事',isChildSimpleMode()?"openGrowthObservation('self')":'openRegisterAccidentalAchievementModal()')+'</div></header><nav class="simple-hall-tabs" aria-label="记录范围">'+[['records','全部记录'],['collection','成果与收藏'],['compare','🎞️ 成长对照与年鉴']].map(([key,label])=>'<button type="button" class="modal-3d-btn parchment" aria-pressed="'+(simpleHall.view===key)+'" onclick="setSimpleHallView(\''+key+'\')">'+label+'</button>').join('')+'</nav>';}
function renderGrowthComparisonView(){
  const state=getDomainState(),comparisons=buildGrowthComparisons(state),year=domainDate().slice(0,4);
  const years=[...new Set([year,...(state.records||[]).map(r=>String(r.date||'').slice(0,4)),...(growthData().principles||[]).map(p=>String(p.date||'').slice(0,4))].filter(y=>/^\d{4}$/.test(y)))].sort().reverse();
  const cards=comparisons.map(c=>{
    const pav=PAVILION_META[c.pavilionId]||{icon:'🧭',name:'成长项目'};
    const side=(label,r)=>'<div class="growth-compare-side"><small>'+escapeIslandText(label+' · '+r.date)+(Number(r.focusSeconds)>0?' · ⏱ '+Math.max(1,Math.floor(r.focusSeconds/60))+'分钟':'')+'</small><p>'+escapeIslandText(r.reflection||'完成了这一次打卡记录')+'</p>'+((r.metrics||[]).length?'<p class="growth-muted">'+escapeIslandText(r.metrics.map(m=>m.name+'：'+m.actual).join('；'))+'</p>':'')+((r.media||[]).length?'<p class="growth-muted">📎 '+r.media.length+' 份原件</p>':'')+growthAction('查看当时记录','openDomainRecord('+JSON.stringify(r.id)+')',true)+'</div>';
    return '<article class="growth-compare-card"><header><div><span class="growth-compare-badge">'+escapeIslandText(pav.icon+' '+pav.name)+'</span><h3>'+escapeIslandText(c.title)+'</h3></div><small>累计 '+c.count+' 次真实记录 · 跨越 '+c.spanDays+' 天 · 专注 '+c.totalMinutes+' 分钟</small></header><div class="growth-compare-grid">'+side('🌱 第一次',c.first)+side('🌟 最近一次',c.latest)+'</div></article>';
  }).join('')||'<div class="portfolio-empty"><h2>等同一个项目留下 2 次以上记录，就会出现前后对照</h2><p>不用急着和别人比，只要和“以前的自己”比一比，就能看见真实的成长。</p></div>';
  return '<section class="portfolio-hall simple-achievement-hall" id="portfolio-hall">'+simpleHallHeader()
    +'<section class="growth-yearbook-banner"><div><h3>📖 小岛年度成长画册（10 年可读 Markdown）</h3><p>把一整年的真实打卡、前后对照、个人行为规范、生活高光照片和亲子来信汇成一本标准 Markdown 纪念册，永久保存在你的 Obsidian 仓库中。</p></div><div class="growth-yearbook-controls"><select id="yearbook-year-select">'+years.map(y=>'<option value="'+y+'">'+y+' 年</option>').join('')+'</select>'+growthAction('📥 导出年度画册到 Vault','exportGrowthYearbook()')+growthAction('📮 寄信分享给爸爸妈妈','shareGrowthYearbookByMail()',true)+'</div></section>'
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
  return '<section class="portfolio-hall simple-achievement-hall" id="portfolio-hall">'+simpleHallHeader()+'<div class="simple-hall-search"><label>搜索记录<input id="simple-hall-query" type="search" value="'+escapeIslandText(simpleHall.query)+'" placeholder="标题、内容、日期或附件名字" oninput="filterSimpleHall()"></label><label>记录类型<select id="simple-hall-kind" onchange="filterSimpleHall()"><option value="all">全部类型</option>'+Object.entries(simpleHallKindNames).map(([key,label])=>'<option value="'+key+'"'+(simpleHall.kind===key?' selected':'')+'>'+escapeIslandText(label)+'</option>').join('')+'</select></label></div><p id="simple-hall-message" role="status"></p><div class="simple-hall-summary"><span id="simple-hall-count"></span><button type="button" class="modal-3d-btn parchment" id="simple-hall-reset" onclick="resetSimpleHallFilters()">清空筛选</button></div><div id="simple-hall-results"></div><div id="simple-hall-pagination" class="batch-pagination"></div><details class="simple-hall-optional"><summary>更多操作</summary>'+growthAction('📮 选择记录发邮件给家长','openGrowthHistory()',true)+'</details></section>';
};
function renderSimpleHallRecords(){
  const results=document.getElementById('simple-hall-results');if(!results)return;
  const matches=simpleHallEntries(),pages=Math.max(1,Math.ceil(matches.length/20));simpleHall.page=Math.max(0,Math.min(simpleHall.page,pages-1));
  const labels=isChildSimpleMode()?{passed:'✓ 已做好',attempted:'一次尝试',draft:'还没点保存（草稿）',recorded:'已保存',legacy:'以前的记录'}:{passed:'已验收通过',attempted:'一次真实尝试',draft:'草稿 · 尚未正式保存',recorded:'已保存',legacy:'旧记录 · 尚未核验'};
  results.innerHTML=matches.slice(simpleHall.page*20,(simpleHall.page+1)*20).map(e=>'<article class="simple-hall-record" data-record-key="'+escapeIslandText(e.key)+'"><div><small>'+escapeIslandText((e.date||'日期待确认')+' · '+(simpleHallKindNames[e.kind]||'记录')+' · '+(labels[e.status]||'已记录'))+'</small><h2>'+escapeIslandText(e.title)+'</h2><p>'+escapeIslandText(e.body.slice(0,180)||((e.data.media||[]).length?'留下了照片、视频或录音。':'留下了当时的感受。'))+'</p>'+((e.data.media||[]).length?'<span class="simple-hall-media">'+e.data.media.length+' 份附件</span>':'')+'</div><div class="simple-hall-record-actions">'+growthAction('查看内容','openSimpleHallRecord('+JSON.stringify(e.key)+')',true)+e.links.map(link=>growthAction(link.kind==='achievement'?'查看成果':'查看收藏','openSimpleHallRecord('+JSON.stringify(link.key)+')',true)).join('')+'</div></article>').join('')||'<div class="portfolio-empty"><h2>'+(simpleHall.query||simpleHall.kind!=='all'?'没有找到符合条件的记录':'从一件小事开始')+'</h2><p>'+(simpleHall.query||simpleHall.kind!=='all'?'试试清空筛选，或换一个关键词。':'保存后的打卡、观察、随记和生活记录会在这里出现，不需要再收藏一次。')+'</p>'+growthAction('＋ 记一件事',isChildSimpleMode()?"openGrowthObservation('self')":'openRegisterAccidentalAchievementModal()',true)+'</div>';
  document.getElementById('simple-hall-count').textContent='共 '+matches.length+' 条 · 按发生日期从新到旧';document.getElementById('simple-hall-message').textContent=simpleHall.message;
  document.getElementById('simple-hall-reset').hidden=!simpleHall.query&&simpleHall.kind==='all';
  document.getElementById('simple-hall-pagination').innerHTML=pages>1?growthAction('上一页','pageSimpleHall(-1)',true)+'<span>第 '+(simpleHall.page+1)+' / '+pages+' 页</span>'+growthAction('下一页','pageSimpleHall(1)',true):'';
  const buttons=document.querySelectorAll('#simple-hall-pagination button');if(buttons.length){buttons[0].disabled=simpleHall.page===0;buttons[1].disabled=simpleHall.page===pages-1;}
}
renderPortfolioResults=function(){if(simpleHall.view==='records')return renderSimpleHallRecords();return simpleHallLegacyResults();};
function filterSimpleHall(){simpleHall.query=document.getElementById('simple-hall-query').value;simpleHall.kind=document.getElementById('simple-hall-kind').value;simpleHall.page=0;simpleHall.message='';renderSimpleHallRecords();}
function resetSimpleHallFilters(){simpleHall.query='';simpleHall.kind='all';simpleHall.page=0;document.getElementById('simple-hall-query').value='';document.getElementById('simple-hall-kind').value='all';renderSimpleHallRecords();}
function pageSimpleHall(delta){simpleHall.page+=delta;renderSimpleHallRecords();document.getElementById('simple-hall-results')?.scrollIntoView({block:'start'});}
function setSimpleHallView(view){simpleHall.view=['collection','compare'].includes(view)?view:'records';simpleHall.page=0;updateAchieveWorkspaceLiveDOM();}
function openSimpleHallRecord(key){
  const colon=key.indexOf(':'),kind=key.slice(0,colon),id=key.slice(colon+1);
  if(kind==='journal'){const entry=simpleHallEntries().find(e=>e.key===key);return entry?openGrowthJournalDate(entry.date):false;}
  if(kind==='highlight'||kind==='achievement'){openAchievementDetailModal(kind==='highlight'?'accidental':'cultivation',id);return true;}
  return openManagedHistoryItem(key);
}
function resetSimpleHall(){simpleHall={view:'records',query:'',kind:'all',page:0,message:''};if(portfolioSession){portfolioSession.view='all';portfolioSession.filter={query:'',theme:'all',moment:'all',favorite:false,from:'',to:''};portfolioSession.page=0;portfolioSession.selecting=false;portfolioSession.selected.clear();}}
const simpleHallEnter=enterSecondaryWorkspace;
enterSecondaryWorkspace=function(id,...args){if(id==='achieve'){saveGrowthJournalDraft();resetSimpleHall();}return simpleHallEnter(id,...args);};
const simpleHallChrome=installPortfolioChrome;
installPortfolioChrome=function(){simpleHallChrome();if(currentWsPavilion!=='achieve')return;const label=document.querySelector('#ws-top-action-btn .a-my-island-graph-tool-label');if(label)label.textContent='记一件事';const crumb=document.getElementById('ws-crumb-view-leaf');if(crumb)crumb.textContent=simpleHall.view==='records'?'全部成长记录':simpleHall.view==='compare'?'成长对照与年鉴':'成果与收藏';};
const simpleHallSubmit=submitRegisterAccidentalAchievement;
submitRegisterAccidentalAchievement=function(...args){const item=simpleHallSubmit(...args);if(item){item.createdAt=item.createdAt||new Date().toISOString();notifyIslandStateChanged();resetSimpleHall();simpleHall.message='已保存：'+item.title;const entries=simpleHallEntries(),index=entries.findIndex(e=>e.key==='highlight:'+item.id);if(index>=0)simpleHall.page=Math.floor(index/20);if(currentWsPavilion!=='achieve'){saveGrowthJournalDraft();simpleHallEnter('achieve','specialized');}else updateAchieveWorkspaceLiveDOM();requestAnimationFrame(()=>{const row=[...document.querySelectorAll('.simple-hall-record')].find(e=>e.dataset.recordKey==='highlight:'+item.id);row?.classList.add('is-new');row?.scrollIntoView({block:'nearest'});});}return item;};
const simpleHallConfigure=configurePortfolioMetadata;
configurePortfolioMetadata=function(){simpleHallConfigure();const meta=PAVILION_META.achieve;if(meta){meta.specializedTitle='成长记录';meta.desc='直接找回打卡、随记、观察和生活记录，收藏可选';}};
configurePortfolioMetadata();

const simpleHallOpenHighlight=openRegisterAccidentalAchievementModal;
openRegisterAccidentalAchievementModal=function(...args){const result=simpleHallOpenHighlight(...args);if(simpleHall.view==='records')document.getElementById('achieve-acc-category').value='other';return result;};

const childHallOpenHighlight=openRegisterAccidentalAchievementModal;
openRegisterAccidentalAchievementModal=function(...args){if(isChildSimpleMode()&&currentWsPavilion==='achieve')return openGrowthObservation('self');return childHallOpenHighlight(...args);};
