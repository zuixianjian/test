// Standalone stopwatch: no task selection, task mutation or execution navigation.
let independentFocusHydratedTimer=null;
let independentFocusTick=null;
function independentFocusDraft(){
  const data=growthData();
  if(!data.focusTimer||typeof data.focusTimer!=='object')data.focusTimer={id:domainId('focus'),label:'',elapsedMs:0,runningSince:0,checkpointAt:0};
  const timer=data.focusTimer;
  if(independentFocusHydratedTimer!==timer){
    independentFocusHydratedTimer=timer;
    timer.elapsedMs=Math.max(0,Number(timer.elapsedMs)||0);
    timer.label=String(timer.label||'').slice(0,60);
    if(!timer.id)timer.id=domainId('focus');
    if(timer.runningSince){
      timer.elapsedMs+=Math.max(0,(Number(timer.checkpointAt)||Number(timer.runningSince))-Number(timer.runningSince));
      timer.runningSince=0;timer.recovered=true;
      notifyIslandStateChanged();
    }
  }
  return timer;
}
function independentFocusElapsed(timer=independentFocusDraft(),now=Date.now()){
  return timer.elapsedMs+(timer.runningSince?Math.max(0,now-timer.runningSince):0);
}
function independentFocusClock(milliseconds){
  const seconds=Math.floor(milliseconds/1000);
  return [Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(n=>String(n).padStart(2,'0')).join(':');
}
const independentFocusPresets=['📖 读书','🎨 画画','🎹 练琴','🏃 运动','✏️ 写字'];
function checkpointIndependentFocus(){
  const timer=growthData().focusTimer;
  if(timer&&independentFocusHydratedTimer===timer&&timer.runningSince){timer.checkpointAt=Date.now();}
}
function paintIndependentFocusLauncher(timer=growthData().focusTimer){
  const button=document.getElementById('launcher-btn-pomo');if(!button)return;
  const running=Boolean(timer?.runningSince),label=button.querySelector('.a-my-island-plugin-launcher-label');
  button.classList.toggle('is-focus-running',running);
  if(label)label.textContent=running?independentFocusClock(independentFocusElapsed(timer)).replace(/^00:/,''):'专注秒表';
}
function pickIndependentFocusPreset(text){
  const clean=String(text||'').replace(/^[^\u4e00-\u9fa5A-Za-z0-9]+/,'').trim();
  renameIndependentFocus(clean);
  const input=document.getElementById('independent-focus-label');if(input)input.value=clean;
}
function openIndependentFocusTimer(){
  const timer=independentFocusDraft();
  growthDialog('quick-focus-dialog','专注秒表',
    '<p class="growth-muted">点一下标签就能开始，不写名字也能直接计时。</p><div class="independent-focus-presets" role="group" aria-label="快捷选择事项">'+independentFocusPresets.map(p=>'<button type="button" class="growth-button is-secondary independent-focus-chip" onclick="pickIndependentFocusPreset('+escapeIslandText(JSON.stringify(p))+')">'+escapeIslandText(p)+'</button>').join('')+'</div><label class="growth-field" for="independent-focus-label">这次想做什么（选填）<input id="independent-focus-label" maxlength="60" value="'+escapeIslandText(timer.label)+'" placeholder="点上面按钮，或者写几个字" oninput="renameIndependentFocus(this.value)"></label>'+
    '<div class="independent-focus-clock" id="independent-focus-clock" role="timer" aria-label="已专注时间">00:00:00</div><p class="independent-focus-status" id="independent-focus-status" role="status"></p>'+
    recordDrawingControls('independent-focus-boards')+'<div class="independent-focus-actions"><button type="button" class="growth-button" id="independent-focus-toggle" onclick="toggleIndependentFocus()">开始</button>'+growthAction('结束并记录','finishIndependentFocus()',true)+growthAction('重新计时','requestIndependentFocusReset()',true)+'</div>'+
    '<div id="independent-focus-reset" class="independent-focus-reset" hidden><p>重新计时会放弃这次还没保存的时间。</p>'+growthAction('确认重新计时','resetIndependentFocus()',false,true)+growthAction('继续刚才的计时','cancelIndependentFocusReset()',true)+'</div>'+
    '<p class="growth-muted">关掉窗口也会继续计时，底栏会显示时间；做好后点“结束并记录”。</p><details><summary>保存和找回记录</summary><p>约每15秒保存一次；退出插件后恢复至最近保存点并暂停。记录在成就馆的“专注记录”里。</p></details>');
  paintIndependentFocus();scheduleIndependentFocusTick();
}
function renameIndependentFocus(label){independentFocusDraft().label=String(label).slice(0,60);notifyIslandStateChanged();}
function paintIndependentFocus(){
  const timer=independentFocusDraft(),clock=document.getElementById('independent-focus-clock');
  paintIndependentFocusLauncher(timer);
  if(!clock)return;
  clock.textContent=independentFocusClock(independentFocusElapsed(timer));
  document.getElementById('independent-focus-toggle').textContent=timer.runningSince?'暂停':timer.elapsedMs?'继续':'开始';
  document.getElementById('independent-focus-status').textContent=timer.recovered?'上次的计时还留着，点“继续”就行。':timer.runningSince?'正在专心做事…':timer.elapsedMs?'先休息一下（已暂停）':'准备好就点“开始”';
}
function scheduleIndependentFocusTick(){
  if(independentFocusTick!==null)return;
  independentFocusTick=setTimeout(()=>{
    independentFocusTick=null;
    const timer=independentFocusDraft(),now=Date.now();
    if(timer.runningSince&&now-timer.checkpointAt>=15000){timer.checkpointAt=now;notifyIslandStateChanged();}
    paintIndependentFocus();
    if(timer.runningSince||document.getElementById('quick-focus-dialog'))scheduleIndependentFocusTick();
  },1000);
}
function toggleIndependentFocus(){
  const timer=independentFocusDraft(),now=Date.now();
  if(timer.runningSince){timer.elapsedMs=independentFocusElapsed(timer,now);timer.runningSince=0;}
  else {timer.runningSince=now;timer.checkpointAt=now;if(!timer.startedAt)timer.startedAt=new Date(now).toISOString();}
  timer.recovered=false;notifyIslandStateChanged();paintIndependentFocus();scheduleIndependentFocusTick();
}
function requestIndependentFocusReset(){const el=document.getElementById('independent-focus-reset');if(el)el.hidden=false;}
function cancelIndependentFocusReset(){const el=document.getElementById('independent-focus-reset');if(el)el.hidden=true;}
function clearIndependentFocusDraft(){
  growthData().focusTimer=null;independentFocusHydratedTimer=null;
  const timer=independentFocusDraft(),input=document.getElementById('independent-focus-label');if(input)input.value=timer.label;
  const boards=document.getElementById('independent-focus-boards');if(boards){boards.recordBoards=[];renderDraftBoards(boards);}
  cancelIndependentFocusReset();notifyIslandStateChanged();paintIndependentFocus();
}
function resetIndependentFocus(){clearIndependentFocusDraft();showIslandToast('已经清零啦，准备好就点“开始”。');}
function finishIndependentFocus(){
  const timer=independentFocusDraft(),seconds=Math.floor(independentFocusElapsed(timer)/1000);
  if(seconds<1){showIslandToast('先点“开始”，至少计时 1 秒后再保存哦。');return false;}
  ensureBusinessDate();const data=growthData(),endedAt=new Date().toISOString();
  if(!data.focusSessions.some(record=>record.id===timer.id)){
    const record={id:timer.id,date:domainDate(),title:timer.label.trim()||'一次专注',focusSeconds:seconds,startedAt:timer.startedAt,endedAt,createdAt:endedAt,media:recordDraftBoards('independent-focus-boards')};
    data.focusSessions.unshift(record);
    data.focusTimer=null;
    domainEvent('focus.recorded',record.id,'记录了一次独立专注：'+record.title+' · '+independentFocusClock(seconds*1000),{focusId:record.id});
  }
  clearIndependentFocusDraft();refreshDomainProjections();notifyIslandStateChanged();showIslandToast('太棒啦！这次专注已经存进成长记录啦。');return true;
}
function standaloneFocusSeconds(state,date=null){
  return (state.growth?.focusSessions||[]).filter(record=>!date||record.date===date).reduce((sum,record)=>sum+(Number.isFinite(record.focusSeconds)&&record.focusSeconds>0?record.focusSeconds:0),0);
}
function openIndependentFocusRecord(id){
  const record=growthData().focusSessions.find(item=>item.id===id);if(!record)return false;
  growthDialog('independent-focus-record','专注记录','<h3>'+escapeIslandText(record.title)+'</h3><p>'+escapeIslandText(record.date)+'</p><p class="independent-focus-clock">'+independentFocusClock(record.focusSeconds*1000)+'</p><p class="growth-muted">这是一次独立专注记录。</p>'+growthReadOnlyMedia(record.media));return true;
}
const quickFocusRestore=restoreBusinessViews;
restoreBusinessViews=function(...args){
  const res=quickFocusRestore(...args);
  independentFocusDraft();
  paintIndependentFocusLauncher();
  return res;
};
