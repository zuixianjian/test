// A quick timer always belongs to a real, startable task occurrence.
let quickFocusPage=0;
function quickFocusTasks(){const today=domainDate();return domainTasks().filter(t=>t.nodeId&&['ready','overdue'].includes(t.status)).sort((a,b)=>(a.date===today?0:1)-(b.date===today?0:1)||a.date.localeCompare(b.date)||a.title.localeCompare(b.title));}
function openQuickFocusPicker(){quickFocusPage=0;growthDialog('quick-focus-dialog','专注秒表','<p>选择这次要做的事。计时记录实际投入，完成后仍需提交打卡。</p><div id="quick-focus-list"></div><div class="quick-focus-pagination" id="quick-focus-pagination"></div>');renderQuickFocusTasks();}
function renderQuickFocusTasks(){
  const tasks=quickFocusTasks(),pages=Math.max(1,Math.ceil(tasks.length/4));quickFocusPage=Math.max(0,Math.min(quickFocusPage,pages-1));
  document.getElementById('quick-focus-list').innerHTML=tasks.slice(quickFocusPage*4,quickFocusPage*4+4).map(t=>'<button type="button" class="modal-3d-btn parchment quick-focus-task" onclick="startQuickFocusTask('+escapeIslandText(JSON.stringify(t.id))+')"><strong>'+escapeIslandText(t.title)+'</strong><span>'+escapeIslandText(t.date+' · '+(t.date===domainDate()?'今日待办':'补做任务'))+'</span></button>').join('')||'<p>当前没有可以开始的待办。先安排一项任务，再来计时。</p>'+growthAction('去规划任务','openQuickFocusPlanning()',true);
  const nav=document.getElementById('quick-focus-pagination');nav.innerHTML=pages>1?growthAction('上一页','pageQuickFocus(-1)',true)+'<span>第 '+(quickFocusPage+1)+' / '+pages+' 页</span>'+growthAction('下一页','pageQuickFocus(1)',true):'';
  const buttons=nav.querySelectorAll('button');if(buttons.length){buttons[0].disabled=quickFocusPage===0;buttons[1].disabled=quickFocusPage===pages-1;}
}
function pageQuickFocus(delta){quickFocusPage+=delta;renderQuickFocusTasks();}
function startQuickFocusTask(id){
  if(!quickFocusTasks().some(t=>t.id===id)){showIslandToast('任务已更新，请重新选择。');renderQuickFocusTasks();return false;}
  closeGrowthDialog('quick-focus-dialog');if(openDomainTask(id)!==true||!evidenceSession||evidenceSession.saved)return false;
  if(!evidenceSession.startedAt)toggleEvidenceTimer();document.getElementById('island-real-timer')?.focus({preventScroll:true});showIslandToast('已开始专注计时，结束后可提交打卡或记录尝试。');return true;
}
function openQuickFocusPlanning(){closeGrowthDialog('quick-focus-dialog');switchMainSection('island');switchHomeGlobalView('plan');}
