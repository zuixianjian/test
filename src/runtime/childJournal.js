// A journal date is explicit on the editor; midnight never reattributes its DOM text.
let journalEditingDate=null;
let growthJournalSubview='today';
const growthMoods=['开心','平静','难过','生气','担心','好奇','有点复杂','还说不清','暂时不想说'];
const growthMoodIcons={'开心':'😊 ','平静':'😌 ','难过':'😢 ','生气':'😠 ','担心':'😟 ','好奇':'🤔 ','有点复杂':'😶 ','还说不清':'💭 ','暂时不想说':'🤫 '};
function growthJournalWorking(date=journalEditingDate||domainDate()){
  const note=window.NOTE_STATE,draft=note.historyDrafts?.[date],entry=note.historyEntries.find(e=>e.date===date);
  if(draft)return draft;
  if(date===note.dateKey)return {date,text:note.journalText||'',mood:note.currentMood??null,energy:note.currentEnergy??null,media:note.mediaList||[],autoLogs:note.todayAutoLogs||[]};
  return entry||{date,text:'',mood:null,energy:null,media:[],autoLogs:[]};
}
function saveGrowthJournalDraft(){
  const editor=document.getElementById('note-journal-textarea');if(!editor)return;
  const date=editor.dataset.journalDate;if(!domainValidDate(date)||date>domainDate())return;
  const note=window.NOTE_STATE;
  if(date===note.dateKey)note.journalText=editor.value;
  else {
    const existing=note.historyEntries.find(e=>e.date===date),working=growthJournalWorking(date);
    const unchanged=existing&&!note.historyDrafts?.[date]&&editor.value===(existing.text||'');
    const emptyNew=!existing&&!note.historyDrafts?.[date]&&!editor.value.trim()&&!(working.media||[]).length&&working.mood==null&&working.energy==null;
    if(!unchanged&&!emptyNew){note.historyDrafts=note.historyDrafts||{};note.historyDrafts[date]={...working,text:editor.value,draft:true};}
  }
  const status=document.getElementById('note-text-counter');if(status)status.textContent=editor.value.length+' 字 · 一句话也能正式保存';notifyIslandStateChanged();
}
updateNoteTextCounter=saveGrowthJournalDraft;
function refreshGrowthJournal(){const root=document.getElementById('growth-journal-root');if(root)root.outerHTML=renderNoteSpecializedWorkspace();}
function refreshGrowthJournalDate(){
  const editor=document.getElementById('note-journal-textarea');if(editor?.dataset.journalDate===domainDate()){journalEditingDate=domainDate();refreshGrowthJournal();}
}
function openGrowthJournalDate(date){
  if(!domainValidDate(date)||date>domainDate())return false;
  saveGrowthJournalDraft();journalEditingDate=date;growthJournalSubview='today';
  for(const modal of document.querySelectorAll('.growth-modal')){if(modal.id==='family-pact-modal'&&typeof closeFamilyPactModal==='function')closeFamilyPactModal();else if(modal.id)closeGrowthDialog(modal.id);}
  if(typeof closeDayInspector==='function')closeDayInspector();
  if(typeof closeInquiryModal==='function')closeInquiryModal();
  if(typeof closeAchievementDetailModal==='function')closeAchievementDetailModal();
  enterSecondaryWorkspace('note','specialized');return true;
}
switchNoteSubView=function(mode){saveGrowthJournalDraft();growthJournalSubview=mode==='history'?'history':'today';if(growthJournalSubview==='today')journalEditingDate=domainDate();refreshGrowthJournal();};
switchNoteMood=function(mood){ensureBusinessDate();const date=journalEditingDate||domainDate(),note=window.NOTE_STATE;
  if(date===note.dateKey)note.currentMood=mood||null;
  else {note.historyDrafts=note.historyDrafts||{};note.historyDrafts[date]={...growthJournalWorking(date),mood:mood||null};}
  saveGrowthJournalDraft();refreshGrowthJournal();
};
switchNoteEnergy=function(energy){ensureBusinessDate();const value=energy===''?null:Number(energy);if(value!==null&&(!Number.isInteger(value)||value<1||value>5))return false;
  const date=journalEditingDate||domainDate(),note=window.NOTE_STATE;
  if(date===note.dateKey)note.currentEnergy=value;else {note.historyDrafts=note.historyDrafts||{};note.historyDrafts[date]={...growthJournalWorking(date),energy:value};}
  saveGrowthJournalDraft();notifyIslandStateChanged();return true;
};
sealDomainJournal=function(draft=false){
  ensureBusinessDate();saveGrowthJournalDraft();
  const note=window.NOTE_STATE,editor=document.getElementById('note-journal-textarea'),date=editor?.dataset.journalDate||journalEditingDate||note.dateKey;
  if(!domainValidDate(date)||date>domainDate())return false;
  const working=growthJournalWorking(date),text=editor?.value??working.text??'';
  if(!draft&&!text.trim()&&!working.media?.length&&working.mood==null&&working.energy==null){showIslandToast('写一句话、选一个感受或留下一段录音就可以。');return false;}
  if(mediaJobs.has('journal:'+date)){showIslandToast('附件还在保存，请稍等。');return false;}
  const index=note.historyEntries.findIndex(e=>e.date===date),previous=note.historyEntries[index];
  const content={text,mood:working.mood??null,energy:working.energy??null,media:(working.media||[]).map(m=>({...m})),autoLogs:(working.autoLogs||[]).map(l=>typeof l==='object'&&l?{...l}:l),draft};
  if(previous&&JSON.stringify(content)===JSON.stringify(Object.fromEntries(Object.keys(content).map(key=>[key,previous[key]]))))return previous;
  const entry={...content,id:previous?.id||'entry-'+date,date,updatedAt:new Date().toISOString(),subjectiveSource:'child',versions:[...(previous?.versions||[]),...(previous?[{...previous,versions:undefined}]:[])]};
  if(index>=0)note.historyEntries.splice(index,1,entry);else note.historyEntries.unshift(entry);
  if(date===note.dateKey)note.journalText=text;
  if(note.historyDrafts)delete note.historyDrafts[date];notifyIslandStateChanged();return entry;
};
saveNoteDailyEntry=function(){const before=window.NOTE_STATE.historyEntries.find(e=>e.date===(document.getElementById('note-journal-textarea')?.dataset.journalDate||journalEditingDate||window.NOTE_STATE.dateKey));const prevUpdated=before?.updatedAt;const entry=sealDomainJournal();if(!entry)return false;if(!before||entry.updatedAt!==prevUpdated)domainEvent('journal.sealed',entry.id,'保存 '+entry.date+' 的随记',{journalDate:entry.date});refreshGrowthJournal();showIslandToast('好啦！这一天的日记已经存好啦。');return true;};
function renderGrowthJournalMedia(date=journalEditingDate||domainDate()){
  return (growthJournalWorking(date).media||[]).map(m=>'<div class="growth-media-row">'+growthAction(m.name,'openDomainMedia('+JSON.stringify(m.id)+')',true)+growthAction('移出这份随记','removeNoteMedia('+JSON.stringify(m.id)+')',true)+'</div>').join('');
}
renderNoteMediaGalleryHtml=renderGrowthJournalMedia;
refreshNoteMediaGallery=function(){const gallery=document.getElementById('note-media-gallery');if(gallery)gallery.innerHTML=renderGrowthJournalMedia();};
removeNoteMedia=function(id){
  const note=window.NOTE_STATE,date=journalEditingDate||domainDate();
  if(date===note.dateKey)note.mediaList=note.mediaList.filter(m=>m.id!==id);
  else {note.historyDrafts=note.historyDrafts||{};const working=growthJournalWorking(date);note.historyDrafts[date]={...working,media:(working.media||[]).filter(m=>m.id!==id)};}
  saveGrowthJournalDraft();refreshNoteMediaGallery();notifyIslandStateChanged();
};
renderNoteHistoryEntriesHtml=function(){
  const note=window.NOTE_STATE;
  return [...note.historyEntries].sort((a,b)=>b.date.localeCompare(a.date)).map(e=>'<article class="growth-story-card"><h3>'+escapeIslandText(e.date)+(e.draft?' · 草稿':'')+'</h3><p>'+escapeIslandText(e.text||'影像或感受记录')+'</p><p class="growth-muted">感受：'+escapeIslandText(e.mood??'未填写')+' · 精力：'+escapeIslandText(e.energy??'未填写')+'</p>'+growthAction('查看或补记这一天','openGrowthJournalDate('+JSON.stringify(e.date)+')',true)+(e.media||[]).map(m=>growthAction(m.name,'openDomainMedia('+JSON.stringify(m.id)+')',true)).join('')+(e.versions?.length?'<details><summary>之前保存的版本 · '+e.versions.length+'</summary>'+e.versions.map(v=>'<p>'+escapeIslandText(v.text||'')+' · '+escapeIslandText(v.mood??'未填写')+'</p>'+(v.media||[]).map(m=>growthAction(m.name,'openDomainMedia('+JSON.stringify(m.id)+')',true)).join('')).join('')+'</details>':'')+'</article>').join('')||'<p>还没有正式保存的随记。一句话也可以开始。</p>';
};
renderNoteSpecializedWorkspace=function(){
  ensureBusinessDate();const note=window.NOTE_STATE,date=journalEditingDate||note.dateKey; journalEditingDate=date;
  const entry=growthJournalWorking(date),data=growthData(),history=growthJournalSubview==='history';
  const logs=(entry.autoLogs||[]).map(log=>'<li>'+escapeIslandText(typeof log==='string'?log:log.text)+(log.recordId?growthAction('查看打卡','openDomainRecord('+JSON.stringify(log.recordId)+')',true):log.observationId?growthAction('查看发现','openGrowthObservationDetail('+JSON.stringify(log.observationId)+')',true):log.focusId?growthAction('查看专注','openIndependentFocusRecord('+JSON.stringify(log.focusId)+')',true):log.principleId?growthAction('查看想法','openPersonalPrinciple('+JSON.stringify(log.principleId)+')',true):'')+'</li>').join('');
  return '<section id="growth-journal-root" class="growth-journal"><header class="growth-page-header"><div><h2>我的每日随记</h2><p>记录自己的经历和感受。写多写少，都可以。</p></div><div>'+growthAction('今天的随记',"switchNoteSubView('today')",true)+growthAction('以前的随记',"switchNoteSubView('history')",true)+'</div></header>'+
    (history?'<div id="note-history-list">'+renderNoteHistoryEntriesHtml()+'</div>':
    '<div class="growth-journal-card">'+(isChildSimpleMode()?'<details><summary>改日期和提问方式（选填）</summary>':'')+'<div class="growth-two-col"><label class="growth-field">正在记录哪一天？<input id="growth-journal-date" type="date" value="'+escapeIslandText(date)+'" max="'+domainDate()+'" onchange="openGrowthJournalDate(this.value)"></label><label class="growth-field">提问方式<select id="growth-mode" onchange="setGrowthMode(this.value)">'+Object.entries(growthModes).map(([key,label])=>'<option value="'+key+'"'+(data.mode===key?' selected':'')+'>'+label+'</option>').join('')+'</select></label></div>'+(isChildSimpleMode()?'</details>':'')+
    '<p class="growth-muted">正在记录：'+escapeIslandText(date)+'</p><p class="growth-prompt">'+escapeIslandText(data.mode==='simple'?'今天想记住哪件小事？':data.mode==='reflective'?'今天你观察到什么？哪些是事实，哪些还只是猜测？':'今天发生了什么？你当时有什么感受？')+'</p><label class="growth-field">我的随记<textarea id="note-journal-textarea" data-journal-date="'+escapeIslandText(date)+'" rows="5" oninput="updateNoteTextCounter()" placeholder="一句话也可以，或者加一段录音。">'+escapeIslandText(entry.text||'')+'</textarea></label><p id="note-text-counter" class="growth-muted">'+(entry.text||'').length+' 字 · 一句话也能正式保存</p>'+
    (isChildSimpleMode()?childInputDetails('加照片、录音或画图',mediaPickerControls('journal','image/*,video/*,audio/*')+'<div id="note-media-gallery">'+renderGrowthJournalMedia(date)+'</div>',Boolean(entry.media?.length)):'')+
    (isChildSimpleMode()?'<details'+(entry.mood!=null||entry.energy!=null?' open':'')+'><summary>😊 选个心情和精力（选填）</summary>':'')+'<fieldset class="growth-moods"><legend>我现在的感受（选填，没有好坏之分）</legend>'+growthMoods.map(m=>'<button type="button" aria-pressed="'+(entry.mood===m)+'" onclick="switchNoteMood('+escapeIslandText(JSON.stringify(m))+')">'+escapeIslandText((growthMoodIcons[m]||'')+m)+'</button>').join('')+growthAction('暂不填写',"switchNoteMood('')",true)+'</fieldset><label class="growth-field">精力怎么样？（选填）<select id="growth-journal-energy" onchange="switchNoteEnergy(this.value)"><option value="">尚未填写</option>'+[1,2,3,4,5].map(n=>'<option value="'+n+'"'+(entry.energy===n?' selected':'')+'>'+({1:'有点累',2:'不太有精神',3:'还可以',4:'有精神',5:'很有精神'}[n])+'</option>').join('')+'</select></label>'+(isChildSimpleMode()?'</details>':'')+
    (isChildSimpleMode()?'':'<details><summary>加照片、视频或录音（选填）</summary>'+mediaPickerControls('journal','image/*,video/*,audio/*')+'<div id="note-media-gallery">'+renderGrowthJournalMedia(date)+'</div></details>')+'<div class="growth-form-footer">'+growthAction('保存这一天的随记','saveNoteDailyEntry()')+(isChildSimpleMode()?'':growthAction('把一件事接着想一想',"openGrowthObservation('self')",true))+'</div></div><details class="growth-journal-card"><summary>系统帮我记下的活动 · '+(entry.autoLogs||[]).length+' 条</summary><ul class="growth-auto-logs">'+(logs||'<li>还没有自动归集的活动。</li>')+'</ul></details>')+'</section>';
};
// Text-only highlights are first-class memories; media is an optional original attachment.
submitRegisterAccidentalAchievement=function(){
  if(mediaJobs.has('achievement:'+window.__accidentalUploadToken)){showIslandToast('请等附件保存完成。');return false;}
  const desc=document.getElementById('achieve-acc-desc').value.trim(),title=document.getElementById('achieve-acc-title').value.trim()||desc.slice(0,30)||'一次生活记录',date=document.getElementById('achieve-acc-date').value,media=getHighlightDraftMedia();
  if(!title||title.length>30||(!desc&&!media.length)||!domainValidDate(date)||date>domainDate()){showIslandToast('写个标题，留一句话或一份影像，并选择真实日期。');return false;}
  const item={id:domainId('achievement'),date,title,desc,category:document.getElementById('achieve-acc-category').value,issuer:document.getElementById('achieve-acc-issuer').value.trim(),image:media[0]?.path||'',media:media.map(m=>({...m}))};
  window.ACHIEVEMENT_STATE.accidentalItems.unshift(item);closeRegisterAccidentalAchievementModal();updateAchieveWorkspaceLiveDOM();domainEvent('achievement.accidental',item.id,'记下一个生活高光');return item;
};
const growthOpenHighlight=openRegisterAccidentalAchievementModal;
handleAccidentalImageUpload=function(input){return handleNativeMediaFiles({files:input.files,dataset:{mediaContext:'achievement',mediaOwner:window.__accidentalUploadToken},accept:'image/*,video/*',value:''});};
openRegisterAccidentalAchievementModal=function(){
  growthOpenHighlight();const modal=document.getElementById('register-accidental-achievement-modal');if(!modal)return;
  const desc=document.getElementById('achieve-acc-desc');if(desc){desc.removeAttribute('minlength');desc.removeAttribute('maxlength');desc.placeholder='一句话说说为什么想记住它；加照片或视频也可以。';}
  const label=Array.from(modal.querySelectorAll('label')).find(el=>!el.closest('.island-media-picker')&&el.textContent==='照片或视频物证');if(label)label.textContent='照片或视频（选填）';
};
