// Keep original fields alive; horizontal pages replace tall, nested scroll areas.
const compactDialogPages=new Map();
let compactExecutionPages=[];
function createCompactPages(host,label){
  const viewport=document.createElement('div'),flow=document.createElement('div'),nav=document.createElement('nav');
  viewport.className='one-screen-viewport';flow.className='one-screen-flow';nav.className='one-screen-pagination';nav.setAttribute('aria-label',label+'分页');
  while(host.firstChild)flow.appendChild(host.firstChild);
  viewport.appendChild(flow);host.classList.add('one-screen-paged');host.append(viewport,nav);
  const previous=document.createElement('button'),next=document.createElement('button'),counter=document.createElement('span');
  for(const button of [previous,next]){button.type='button';button.className='modal-3d-btn parchment';}
  previous.textContent='上一页';next.textContent='下一页';counter.setAttribute('aria-live','polite');nav.append(previous,counter,next);
  let page=0,count=1,stride=1,frame=0,disposed=false;
  function paint(){page=Math.max(0,Math.min(page,count-1));flow.style.transform='translateX('+(-page*stride)+'px)';viewport.scrollLeft=0;previous.disabled=page===0;next.disabled=page===count-1;counter.textContent=label+' '+(page+1)+' / '+count;}
  function refresh(){if(disposed||!viewport.clientWidth)return;stride=viewport.clientWidth+20;flow.style.columnWidth=viewport.clientWidth+'px';count=Math.max(1,Math.ceil((flow.scrollWidth+19)/stride));paint();}
  function schedule(){cancelAnimationFrame(frame);frame=requestAnimationFrame(refresh);}
  function reveal(element){refresh();if(element&&flow.contains(element)&&viewport.clientWidth){page=Math.max(0,Math.floor((element.getBoundingClientRect().left-flow.getBoundingClientRect().left+1)/stride));paint();}}
  previous.onclick=()=>{page--;paint();};next.onclick=()=>{page++;paint();};
  const focus=event=>{reveal(event.target);requestAnimationFrame(()=>{viewport.scrollLeft=0;});};flow.addEventListener('focusin',focus);
  flow.addEventListener('toggle',schedule,true);
  const resize=new ResizeObserver(schedule),changes=new MutationObserver(schedule),additions=new MutationObserver(()=>{for(const node of [...host.childNodes])if(node!==viewport&&node!==nav)flow.appendChild(node);schedule();});resize.observe(viewport);changes.observe(flow,{childList:true,subtree:true,characterData:true});additions.observe(host,{childList:true});schedule();
  return {refresh:schedule,reveal,reset:()=>{page=0;schedule();},dispose:()=>{disposed=true;cancelAnimationFrame(frame);resize.disconnect();changes.disconnect();additions.disconnect();flow.removeEventListener('focusin',focus);flow.removeEventListener('toggle',schedule,true);}};
}
function installCompactExecution(passedSaved=null){
  const form=document.querySelector('.island-real-execution-form'),entry=form?.querySelector('.island-real-execution-entry'),standard=form?.querySelector('#island-execution-standard');if(!entry||!standard)return;
  const early=form.classList.contains('early-evaluation-form');
  const taskView=document.getElementById('exec-popup-task-view');
  form.classList.add('compact-execution');form.dataset.compactView='entry';
  const title=form.querySelector(':scope > h3');if(title){title.hidden=true;document.getElementById('exec-popup-title').title=title.textContent;}
  const standardHeading=standard.querySelector('h4');if(standardHeading)standardHeading.textContent='这次要做什么 · '+(title?.textContent||'只读');
  if(!early){
    const tabs=document.createElement('div');tabs.className='compact-execution-tabs';tabs.setAttribute('role','group');tabs.setAttribute('aria-label','任务内容');
    for(const [key,label]of [['entry','我来做'],['standard','要做什么']]){const button=document.createElement('button');button.type='button';button.className='modal-3d-btn parchment';button.textContent=label;button.setAttribute('aria-pressed',String(key==='entry'));button.onclick=()=>{form.dataset.compactView=key;tabs.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));compactExecutionPages.forEach(p=>p.refresh());};tabs.appendChild(button);}
    form.prepend(tabs);
    const shortcuts=form.querySelector(':scope > .execution-card-shortcuts');
    if(shortcuts){entry.prepend(shortcuts);shortcuts.classList.add('compact-inline-shortcuts');}
  }
  const timer=entry.querySelector('.domain-planning-row'),actions=document.createElement('div'),body=document.createElement('div');actions.className='compact-execution-actions';actions.setAttribute('role','group');actions.setAttribute('aria-label','打卡操作');body.className='compact-execution-fields';
  const isEvaluate=evidenceSession?.planningNode?.nodeType==='evaluate';
  const savedRecord=passedSaved||(evidenceSession?.saved?getDomainState().records.find(r=>r.validated===true&&(r.id===evidenceSession.task?.recordId||r.taskInstanceId===evidenceSession.taskId||(evidenceSession.nodeId&&domainRecordMatchesOccurrence(r,evidenceSession.nodeId,evidenceSession.date)))):null);
  const savedUnmet=Boolean(savedRecord&&(savedRecord.goalAchieved===false||savedRecord.outcome==='unmet'));
  for(const button of [...entry.children].filter(e=>e.matches('button'))){
    button.type='button';
    button.classList.add('modal-3d-btn',button.id==='island-real-submit'?'vermilion':'parchment');
    if(button.id==='island-real-submit'){
      const acceptance=evidenceSession?.task.acceptance||['goal','evaluate'].includes(evidenceSession?.planningNode?.nodeType),bountyPending=Boolean(evidenceSession?.pendingParentReview);
      button.textContent=bountyPending?'✓ 已交作品，等大人看看':evidenceSession?.saved?(isEvaluate?(savedUnmet?'📋 已记录：目标未达成':'✓ 已记录：目标已达成'):acceptance?'✓ 本次已验收':'✓ 本次已打卡'):(isEvaluate?'提交评估结果':acceptance?'我做好了，检查一下':'我做好了');
      button.setAttribute('aria-label',button.textContent);button.title=bountyPending?'作品已保存，请爸爸妈妈一起核对':isEvaluate?'根据实测数据记录目标评估结论（达成或未达成均可提交并解锁复盘）':acceptance?'按规划标准校验实际结果':'校验本次填写内容，通过后记录这次打卡';
    }else if((button.getAttribute('onclick')||'').includes('saveExecutionAttempt')){button.textContent=isEvaluate?'暂存阶段实测':'还没做完，先记下来';button.title=isEvaluate?'保存阶段实测数据，稍后再提交最终评估结果':'保存这次做到的部分，任务会保留为未完成';}
    else if((button.getAttribute('onclick')||'').includes('depositGoalToAchievement')){button.hidden=!evidenceSession?.saved||savedUnmet;if(isEvaluate&&evidenceSession?.saved&&!savedUnmet){const node=getDomainNode(evidenceSession.nodeId);const archived=Boolean(node?.achievementId&&window.ACHIEVEMENT_STATE?.cultivationItems?.some(a=>a.id===node.achievementId));button.textContent=archived?'🏆 已沉淀 · 查看成就':'🏆 沉淀到成就馆';}}
    actions.appendChild(button);
  }
  if(!evidenceSession?.saved&&!early){const hint=document.createElement('p');hint.className='child-task-save-hint';hint.textContent=isEvaluate?'填好实测结果后提交评估；无论目标达成还是未达成，都会如实记录并解锁后续复盘。':'做好了就检查并打卡；还没做完也能先记录，下次接着做。';actions.prepend(hint);}
  const errors=entry.querySelector('#domain-exec-errors');
  if(evidenceSession?.saved){const banner=document.createElement('div');banner.className='child-complete-banner';banner.setAttribute('role','status');banner.textContent=isEvaluate?(savedUnmet?'📋 目标评估已完成（结论：目标未达成）。已如实保存实测数据并解锁后续复盘，可以去「📝 前往项目复盘」总结原因啦。':'🎉 目标评估已完成（结论：目标已达成）！已安全存进成长记录。'):'🎉 做好啦！这次的记录已经安全存进你的成长记录里。';body.appendChild(banner);}
  for(const element of [...entry.childNodes])if(element!==timer)body.appendChild(element);
  entry.replaceChildren(...(timer?[timer]:[]),body);
  // Keep the primary actions outside the content area.
  if(early){
    const details=document.createElement('details'),summary=document.createElement('summary');
    details.className='early-evaluation-standard';summary.textContent='查看规划标准与项目记录';
    standardHeading?.remove();
    standard.replaceWith(details);details.append(summary,standard);
    const scroll=document.createElement('div');
    scroll.className='early-evaluation-scroll';
    scroll.append(taskView.querySelector('.early-evaluation-header'),form);
    taskView.replaceChildren(scroll,actions);
    return;
  }
  taskView.appendChild(actions);
  standard.classList.add('compact-planning-standard');compactExecutionPages=[createCompactPages(standard,'规划'),createCompactPages(body,'填写')];
  if(errors?.textContent)compactExecutionPages[1].reveal(errors);
}
const compactRenderExecution=renderDomainExecution;
renderDomainExecution=function(...args){compactExecutionPages.forEach(p=>p.dispose());compactExecutionPages=[];const result=compactRenderExecution(...args);installCompactExecution(args[1]||null);refreshExecutionDateAccess();return result;};
const compactSubmitExecution=submitRealExecution;
submitRealExecution=function(...args){const result=compactSubmitExecution(...args);if(!result)requestAnimationFrame(()=>{const error=document.getElementById('domain-exec-errors');if(!error?.textContent.trim())return;const form=document.querySelector('.compact-execution');if(form?.classList.contains('early-evaluation-form')){error.scrollIntoView({block:'nearest'});return;}if(form){form.dataset.compactView='entry';form.querySelectorAll('.compact-execution-tabs button').forEach((button,index)=>button.setAttribute('aria-pressed',String(index===0)));}compactExecutionPages[1]?.reveal(error);});return result;};
const compactCloseExecution=closeExecCardPopupView;
closeExecCardPopupView=function(...args){const result=compactCloseExecution(...args);compactExecutionPages.forEach(p=>p.dispose());compactExecutionPages=[];return result;};
const compactGrowthDialog=growthDialog,compactGrowthClose=closeGrowthDialog;
growthDialog=function(id,...args){const modal=compactGrowthDialog(id,...args);if(['growth-record-dialog','domain-day-records'].includes(id)){modal.classList.add('compact-record-dialog');compactDialogPages.set(id,createCompactPages(modal.querySelector('.growth-sheet-body'),'记录'));}return modal;};
closeGrowthDialog=function(id,...args){compactDialogPages.get(id)?.dispose();compactDialogPages.delete(id);return compactGrowthClose(id,...args);};
const compactWeekDetail=showWeekTaskDetail;
showWeekTaskDetail=function(...args){const result=compactWeekDetail(...args),modal=document.getElementById('task-detail-inspector-modal');if(modal){modal.classList.add('compact-task-detail');const body=modal.firstElementChild?.children[1];if(body){if(!compactDialogPages.has(modal.id))compactDialogPages.set(modal.id,createCompactPages(body,'详情'));compactDialogPages.get(modal.id).reset();}}return result;};
