// Search, scoped selection and email sharing for factual history.
let historyManagementSession=null;
const HISTORY_MAIL_MAX_ITEMS=50;
const HISTORY_MAIL_MAX_MEDIA=10;
const historyKindNames={focus:'专注记录',observation:'观察与发现',record:'执行与尝试',journal:'每日随记',week:'每周回看',principle:'个人行为规范',highlight:'生活收藏',achievement:'成果档案',collection:'从记录收藏',inquiry:'古籍寻答'};
const historyStatusNames={passed:'已验收通过',unmet:'评估未达成',attempted:'真实尝试',manual:'手动荣誉档案',legacy:'历史未核验',draft:'草稿',recorded:'已记录'};
function currentHistoryEntries(){return historyEntries(getDomainState(),window.NOTE_STATE,window.ACHIEVEMENT_STATE);}
openGrowthHistory=function(){
  historyManagementSession={entries:currentHistoryEntries(),filter:{query:'',from:'',to:'',kind:'all',topic:'all',status:'all'},selected:new Set(),selecting:false,page:0,pageSize:20,exporting:false,exportSnapshot:null};
  const topics=[...new Set(historyManagementSession.entries.map(e=>e.topic).filter(Boolean))];
  growthDialog('growth-history-dialog','我的成长记录 · 检索与邮件分享','<p>按日期、主题和类型找回经历；勾选想分享的记录后，可直接编辑成邮件发送到爸爸妈妈的邮箱。</p><div class="history-filters"><label class="growth-field">搜索文字<input type="search" id="history-search" placeholder="标题、内容或后来的发现" oninput="applyHistoryFilters()"></label><label class="growth-field">记录类型<select id="history-kind" onchange="applyHistoryFilters()"><option value="all">全部类型</option>'+Object.entries(historyKindNames).map(([key,label])=>'<option value="'+key+'">'+label+'</option>').join('')+'</select></label><label class="growth-field">主题／场馆<select id="history-topic" onchange="applyHistoryFilters()"><option value="all">全部主题</option>'+topics.map(topic=>'<option value="'+escapeIslandText(topic)+'">'+escapeIslandText(growthTopics[topic]||portfolioThemes[topic]?.label||PAVILION_META[topic]?.name||topic)+'</option>').join('')+'</select></label><label class="growth-field">记录状态<select id="history-status" onchange="applyHistoryFilters()"><option value="all">全部状态</option>'+Object.entries(historyStatusNames).map(([key,label])=>'<option value="'+key+'">'+label+'</option>').join('')+'</select></label>'+growthInput('history-from','从哪一天','','date').replace('<input ','<input onchange="applyHistoryFilters()" ')+growthInput('history-to','到哪一天','','date').replace('<input ','<input onchange="applyHistoryFilters()" ')+'</div><p id="history-filter-error" role="alert"></p><div class="history-selection-toolbar"><span id="history-selection-count" role="status"></span></div><div id="history-results"></div><div id="history-pagination" class="batch-pagination"></div>');
  const filters=document.querySelector('#growth-history-dialog .history-filters'),more=document.createElement('details'),summary=document.createElement('summary'),extra=document.createElement('div');
  more.className='history-more-filters';summary.textContent='更多筛选：日期、主题和状态';extra.className='history-filters';more.append(summary,extra);
  for(const id of ['history-topic','history-status','history-from','history-to']){const label=document.getElementById(id)?.closest('label');if(label)extra.appendChild(label);}
  filters?.after(more);renderManagedHistoryRows();return true;
};
function applyHistoryFilters(){
  const s=historyManagementSession;if(!s)return;
  s.entries=currentHistoryEntries();
  s.filter={query:document.getElementById('history-search')?.value||'',kind:document.getElementById('history-kind')?.value||'all',topic:document.getElementById('history-topic')?.value||'all',status:document.getElementById('history-status')?.value||'all',from:document.getElementById('history-from')?.value||'',to:document.getElementById('history-to')?.value||''};
  s.selected.clear();s.page=0;renderManagedHistoryRows();
}
function managedHistoryMatches(refresh=false){
  const s=historyManagementSession;if(!s)return [];
  if(refresh||!Array.isArray(s.entries))s.entries=currentHistoryEntries();
  const error=s.filter.from&&s.filter.to&&s.filter.from>s.filter.to?'起始日期不能晚于结束日期。':'';
  const errEl=document.getElementById('history-filter-error');if(errEl)errEl.textContent=error;
  return error?[]:filterHistoryEntries(s.entries,s.filter);
}
function updateHistorySelectionCount(){
  const s=historyManagementSession;if(!s)return;
  const countEl=document.getElementById('history-selection-count');
  if(countEl)countEl.textContent=s.selecting?'当前筛选已选 '+s.selected.size+' 条（单封邮件最多 '+HISTORY_MAIL_MAX_ITEMS+' 条）':'';
  document.querySelectorAll('#history-results [data-history-key]').forEach(input=>{input.checked=s.selected.has(input.dataset.historyKey);});
}
function renderManagedHistoryRows(){
  const s=historyManagementSession,resultsEl=document.getElementById('history-results');if(!s||!resultsEl)return;
  const matches=managedHistoryMatches(false),pages=Math.max(1,Math.ceil(matches.length/s.pageSize));s.page=Math.max(0,Math.min(s.page,pages-1));
  const page=matches.slice(s.page*s.pageSize,(s.page+1)*s.pageSize);
  const toolbar=document.querySelector('#growth-history-dialog .history-selection-toolbar');
  if(toolbar){
    toolbar.innerHTML=(s.selecting
      ? growthAction('全选当前页','selectHistoryPage()',true)
        +growthAction('选择全部筛选结果','selectFilteredHistory()',true)
        +growthAction('清空选择','clearHistorySelection()',true)
        +growthAction('退出选择','exitHistorySelection()',true)
        +growthAction('📮 编辑成邮件发送给家长','composeMailFromSelectedHistory()')
      : growthAction('📮 选择记录发邮件给家长','enterHistorySelection()')
    )+'<span id="history-selection-count" role="status"></span>';
  }
  resultsEl.innerHTML=page.map(e=>'<article class="growth-story-card history-result"><'+(s.selecting?'label':'div')+' class="batch-select-row">'+(s.selecting?'<input type="checkbox" data-history-key="'+escapeIslandText(e.key)+'" aria-label="选择'+escapeIslandText(e.title)+'" onchange="toggleHistorySelection('+escapeIslandText(JSON.stringify(e.key))+',this.checked)">':'')+'<span><small>'+escapeIslandText(e.date+' · '+(historyKindNames[e.kind]||'成长记录')+' · '+(historyStatusNames[e.status]||'已记录'))+'</small><strong>'+escapeIslandText(e.title.slice(0,140))+'</strong></span></'+(s.selecting?'label':'div')+'><p>'+escapeIslandText(e.body.slice(0,150))+'</p><div class="mailbox-toolbar">'+growthAction('查看原始内容','openManagedHistoryItem('+JSON.stringify(e.key)+')',true)+growthAction('📮 发邮件给家长','composeMailFromHistoryKeys(['+JSON.stringify(e.key)+'])',true)+'</div></article>').join('')||'<p>没有符合条件的记录，可以换个关键词或日期。</p>';
  const paginationEl=document.getElementById('history-pagination');
  if(paginationEl)paginationEl.innerHTML=growthAction('上一页','setHistoryPage(-1)',true)+'<span id="history-page-status" tabindex="-1">共 '+matches.length+' 条 · 第 '+(s.page+1)+' / '+pages+' 页</span>'+growthAction('下一页','setHistoryPage(1)',true);
  updateHistorySelectionCount();
}
function setHistoryPage(delta){if(!historyManagementSession)return;historyManagementSession.page+=delta;renderManagedHistoryRows();document.getElementById('history-page-status')?.focus();}
function toggleHistorySelection(key,checked){const s=historyManagementSession;if(!s)return;if(checked&&s.selected.size>=HISTORY_MAIL_MAX_ITEMS){showIslandToast('单封邮件最多选择 '+HISTORY_MAIL_MAX_ITEMS+' 条记录，请分批发送。');updateHistorySelectionCount();return;}s.selected[checked?'add':'delete'](key);updateHistorySelectionCount();}
function selectHistoryPage(){const s=historyManagementSession;if(!s)return false;const matches=managedHistoryMatches(false).slice(s.page*s.pageSize,(s.page+1)*s.pageSize),next=new Set([...s.selected,...matches.map(e=>e.key)]);if(next.size>HISTORY_MAIL_MAX_ITEMS){showIslandToast('单封邮件最多选择 '+HISTORY_MAIL_MAX_ITEMS+' 条记录，请缩小范围。');return false;}s.selected=next;updateHistorySelectionCount();return true;}
function selectFilteredHistory(){const s=historyManagementSession;if(!s)return false;const matches=managedHistoryMatches(false);if(matches.length>HISTORY_MAIL_MAX_ITEMS){showIslandToast('筛选结果超过 '+HISTORY_MAIL_MAX_ITEMS+' 条，请用日期或主题缩小范围后再发送邮件。');return false;}s.selected=new Set(matches.map(e=>e.key));updateHistorySelectionCount();return true;}
function clearHistorySelection(){historyManagementSession?.selected.clear();updateHistorySelectionCount();}
function enterHistorySelection(){if(!historyManagementSession)return;historyManagementSession.selecting=true;renderManagedHistoryRows();}
function exitHistorySelection(){if(!historyManagementSession)return;historyManagementSession.selected.clear();historyManagementSession.selecting=false;renderManagedHistoryRows();}
function buildHistoryMailDraft(entries){
  const cfg=typeof familyMailConfig==='function'?familyMailConfig():{parentName:'爸爸妈妈'};
  const parentLabel=cfg.parentName||'爸爸妈妈';
  const subject=entries.length===1
    ? '成长记录分享：'+String(entries[0].title||'我的记录').slice(0,48)+'（'+entries[0].date+'）'
    : '成长记录分享（共 '+entries.length+' 条 · '+domainDate()+'）';
  const lines=[
    parentLabel+'好！',
    entries.length===1?'我想和你们分享这条成长记录：':'我想和你们分享这 '+entries.length+' 条成长记录：',
    ''
  ];
  entries.forEach((e,idx)=>{
    const kindLabel=historyKindNames[e.kind]||'成长记录';
    const statusLabel=historyStatusNames[e.status]||'';
    const header=(idx+1)+'. 【'+e.date+' · '+kindLabel+(statusLabel?' · '+statusLabel:'')+'】'+String(e.title||'未命名记录').slice(0,100);
    lines.push(header);
    const bodyText=String(e.body||'').trim();
    if(bodyText)lines.push('   '+bodyText.replace(/\r?\n+/g,'\n   ').slice(0,360));
    const entryMedia=collectionMedia([e]);
    if(entryMedia.length)lines.push('   📎 附件（'+entryMedia.length+' 份）：'+entryMedia.map(m=>m.name).slice(0,4).join('、'));
    lines.push('');
  });
  const allMedia=collectionMedia(entries);
  const media=allMedia.slice(0,HISTORY_MAIL_MAX_MEDIA);
  if(allMedia.length>HISTORY_MAIL_MAX_MEDIA){
    lines.push('（提示：本次记录共含 '+allMedia.length+' 份原件，邮件自动附带前 '+HISTORY_MAIL_MAX_MEDIA+' 份，可在下方自由增删。）');
  }
  return {
    dialogTitle:'📮 编辑成长记录邮件并发送给'+parentLabel,
    category:'share',
    subject,
    body:lines.join('\n').trim(),
    media,
    sourceRefs:entries.map(e=>({kind:e.kind,id:e.id,date:e.date}))
  };
}
function composeMailFromHistoryKeys(keys){
  const list=[...new Set((keys||[]).filter(Boolean))];
  if(!list.length){showIslandToast('请先勾选要发送给爸爸妈妈的记录。');return false;}
  if(list.length>HISTORY_MAIL_MAX_ITEMS){showIslandToast('单封邮件最多分享 '+HISTORY_MAIL_MAX_ITEMS+' 条记录，请缩小筛选或分批发送。');return false;}
  const all=currentHistoryEntries();
  const entries=list.map(key=>all.find(e=>e.key===key)).filter(Boolean);
  if(!entries.length){showIslandToast('所选记录暂时找不到，请重新打开列表后再选。');return false;}
  entries.sort((a,b)=>String(b.date).localeCompare(String(a.date))||a.key.localeCompare(b.key));
  const draft=buildHistoryMailDraft(entries);
  closeGrowthDialog('growth-history-dialog');
  closeGrowthDialog('portfolio-entry-dialog');
  if(typeof closeAchievementDetailModal==='function')closeAchievementDetailModal();
  if(typeof openComposeFamilyMail==='function')return openComposeFamilyMail(draft);
  showIslandToast('邮件编辑模块尚未加载，请稍后重试。');
  return false;
}
function composeMailFromSelectedHistory(){
  const s=historyManagementSession;
  if(!s?.selected?.size){showIslandToast('请先勾选要发送给爸爸妈妈的记录。');return false;}
  return composeMailFromHistoryKeys([...s.selected]);
}
function openManagedHistoryItem(key){
  if(String(key||'').startsWith('inquiry:')){
    const id=key.slice(8),item=(window.INQUIRY_POOL_STATE||[]).find(i=>i.id===id);
    if(!item){showIslandToast('没有找到这条古籍寻答记录。');return false;}
    closeGrowthDialog('growth-history-dialog');closeGrowthDialog('principle-detail');
    if(typeof openInquiryModal==='function')openInquiryModal();
    return true;
  }
  const entry=currentHistoryEntries().find(e=>e.key===key);if(!entry)return false;
  if(entry.kind==='focus')return openIndependentFocusRecord(entry.id);
  if(entry.kind==='collection')return openPortfolioItem(entry.key);
  if(entry.kind==='principle')return openPersonalPrinciple(entry.id);
  if(entry.kind==='record')return openDomainRecord(entry.id);
  if(entry.kind==='observation')return openGrowthObservationDetail(entry.id);
  if(entry.kind==='journal'){closeGrowthDialog('growth-history-dialog');return openGrowthJournalDate(entry.date);}
  if(entry.kind==='highlight'||entry.kind==='achievement'){
    closeGrowthDialog('growth-history-dialog');
    openAchievementDetailModal(entry.kind==='highlight'?'accidental':'cultivation',entry.id);
    const detail=document.getElementById('achievement-detail-modal');
    if(detail&&Array.from(document.querySelectorAll('.growth-modal')).some(e=>e.getClientRects().length))detail.style.zIndex='29500';
    return true;
  }
  const w=entry.data;growthDialog('history-week-detail','这一周的发现','<p>'+escapeIslandText(w.weekStart)+' 起的一周</p><h3>我的发现</h3><p>'+escapeIslandText(w.noticed||'未填写')+'</p><h3>想法的变化</h3><p>'+escapeIslandText(w.changed||'未填写')+'</p><h3>接下来</h3><p>'+escapeIslandText(w.next||'未填写')+'</p>'+(w.sourceRefs||[]).map(ref=>growthAction(ref.date+' · 查看本周记录','openManagedHistoryItem('+JSON.stringify(({observation:'observation',record:'record',journal:'journal'}[ref.kind]||ref.kind)+':'+ref.id)+')',true)).join(''));return true;
}
function previewHistoryExport(){
  const s=historyManagementSession;if(!s?.selected.size){showIslandToast('先选择要导出的记录。');return false;}
  const current=currentHistoryEntries(),entries=[...s.selected].map(key=>current.find(e=>e.key===key));
  if(entries.some(e=>!e)){showIslandToast('记录已变化，请重新打开历史列表。');return false;}
  s.exportSnapshot={entries:JSON.parse(JSON.stringify(entries)),fingerprint:JSON.stringify(entries.map(e=>({key:e.key,data:e.data}))),filter:{...s.filter}};
  const media=collectionMedia(entries),bytes=media.reduce((sum,m)=>sum+(Number(m.size)||0),0);
  growthDialog('history-export-dialog','确认导出范围','<p>所选 '+entries.length+' 条记录，涉及 '+media.length+' 份不同原件，原件已知大小约 '+(bytes/1048576).toFixed(1)+' MB。</p><div class="batch-object-list">'+entries.map(e=>'<p>'+escapeIslandText(e.date+' · '+historyKindNames[e.kind]+' · '+e.title.slice(0,90))+'</p>').join('')+'</div><label class="batch-select-row"><input id="history-export-media" type="checkbox"><span>把所选记录的原件一起打包（总包最多100MB）</span></label><p class="growth-muted">不勾选时只导出文档、原始数据和原件引用。不会自动加入未选中的日记或来源内容；遇到缺失原件会停止含原件导出，方便你核实后重试。</p>'+growthAction('生成ZIP合集','exportSelectedHistory()')+'<p id="history-export-result" role="status"></p>');return s.exportSnapshot;
}
function exportArchiveSafeName(name){return String(name||'original').replace(/[\\/:*?"<>|\x00-\x1f]/g,'_').slice(0,90)||'original';}
async function performSelectedHistoryExport(session,includeMedia){
  const snapshot=session.exportSnapshot,entries=snapshot.entries,current=currentHistoryEntries(),latest=entries.map(e=>current.find(item=>item.key===e.key));
  if(latest.some(e=>!e)||JSON.stringify(latest.map(e=>({key:e.key,data:e.data})))!==snapshot.fingerprint)throw Error('所选内容后来已更新，请重新预览后再导出。');
  if(entries.length>500)throw Error('一次最多500项，请分批导出');
  const files=[],targets={},media=collectionMedia(entries);let mediaBytes=0;
  if(includeMedia){
    if(media.reduce((sum,m)=>sum+(Number(m.size)||0),0)>100*1024*1024)throw Error('原件已超过100MB，请缩小范围。');
    if(!window.__readIslandAttachment&&media.length)throw Error('当前环境无法读取原件，可明确选择仅导出文档。');
    for(let i=0;i<media.length;i++){
      const m=media[i];let data;try{data=new Uint8Array(await window.__readIslandAttachment(m.path));}catch{throw Error('无法读取原件“'+m.name+'”，未生成合集；请核实后重试，或取消包含原件。');}
      mediaBytes+=data.length;if(mediaBytes>100*1024*1024)throw Error('原件实际大小超过100MB，请分批导出。');
      const name='media/'+String(i+1).padStart(4,'0')+'-'+exportArchiveSafeName(m.name);targets[m.path]=name;files.push({name,data});
      const status=document.getElementById('history-export-result');if(status)status.textContent='正在读取原件 '+(i+1)+' / '+media.length;
    }
  }
  const generatedAt=new Date().toISOString(),exportId=domainId('collection'),index=[];
  for(let i=0;i<entries.length;i++){const e=entries[i],name='items/'+String(i+1).padStart(4,'0')+'-'+e.kind+'.md';files.push({name,data:collectionItemMarkdown(e,targets)});index.push('- ['+String(e.date+' '+e.title.slice(0,80)).replace(/[\[\]\r\n]/g,' ')+']('+name+')');}
  const manifest={schemaVersion:1,exportId,generatedAt,includeOriginals:includeMedia,filters:snapshot.filter,selection:entries.map(e=>({kind:e.kind,id:e.id,date:e.date})),media:media.map(m=>({id:m.id,name:m.name,sourcePath:m.path,archivePath:targets[m.path]||null})),items:entries.map(e=>({kind:e.kind,id:e.id,date:e.date,data:e.data}))};
  files.push({name:'index.md',data:'# 成长记录合集\n\n生成于：'+generatedAt+'\n\n'+(includeMedia?'包含所选记录可读取的原件。':'本包仅含文档与原始数据，原件未随包导出。')+'\n未选择的来源内容不会自动加入。\n\n'+index.join('\n')+'\n'});
  files.push({name:'sources.json',data:JSON.stringify(manifest,null,2)});
  const bytes=buildStoredZip(files),fileName='growth-'+domainDate()+'-'+exportId+'.zip';
  if(window.__exportIslandArchive){const path=await window.__exportIslandArchive('exports/'+fileName,bytes);return {path,fileName,items:entries.length,bytes:bytes.length,includeMedia};}
  const blob=new Blob([bytes],{type:'application/zip'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=fileName;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return {downloadRequested:true,fileName,items:entries.length,bytes:bytes.length,includeMedia};
}
async function exportSelectedHistory(){
  const s=historyManagementSession;if(!s?.exportSnapshot||s.exporting)return false;
  s.exporting=true;const dialog=document.getElementById('history-export-dialog');dialog?.querySelectorAll('button,input').forEach(e=>e.disabled=true);
  const includeMedia=document.getElementById('history-export-media').checked,job=performSelectedHistoryExport(s,includeMedia);mediaPromises.add(job);
  try{const result=await job;const output=document.getElementById('history-export-result');if(output)output.textContent=result.path?'合集已保存到：'+result.path:'已发起浏览器下载：'+result.fileName;return result;}
  catch(error){const output=document.getElementById('history-export-result');if(output)output.textContent='未生成合集：'+error.message;return false;}
  finally{s.exporting=false;mediaPromises.delete(job);dialog?.querySelectorAll('button,input').forEach(e=>e.disabled=false);}
}
const managementCloseDialog=closeGrowthDialog;
closeGrowthDialog=function(id){if(id==='history-export-dialog'&&historyManagementSession?.exporting){showIslandToast('正在生成合集，完成后可以关闭。');return;}return managementCloseDialog(id);};
