// A completed exercise is an action outcome. Only the child's feedback resolves a question.
const inquiryFeedbackNames={unresolved:'还没有变化',improved:'有一点帮助',resolved:'我觉得解决了',new_question:'有了新的问题',resting:'先放一放'};
function renderInquiryDraftMedia(){
  const box=document.getElementById('inquiry-draft-media-list');if(!box)return;
  const list=window.__inquiryDraftMedia||[];
  box.innerHTML=list.length?list.map(m=>'<span class="mail-attachment-pill">'+growthAction('📎 '+m.name,'openDomainMedia('+JSON.stringify(m.id)+')',true)+'</span>').join(''):'';
}
const growthOpenInquiry=openInquiryModal;
openInquiryModal=function(){growthOpenInquiry();const modal=document.getElementById('inquiry-pool-modal');if(!modal)return;
  window.__inquiryDraftToken=domainId('inquiry-draft');window.__inquiryDraftMedia=[];
  const heading=modal.querySelector('h2,h3,.inquiry-modal-title')||modal.querySelector('div > div > span:nth-of-type(2)')||modal.querySelector('span[style*="font-size:15px"]');
  if(heading)heading.textContent='我的问题 · 一起想想';
  const banner=modal.querySelector('div[style*="border-left:4px solid"]');
  if(banner)banner.textContent='记下一个想和爸爸妈妈一起想的问题。';
  const submit=modal.querySelector('button[onclick*="submitNewInquiry"]');
  if(submit)submit.textContent='✨ 记下这个问题';
  const listHeading=Array.from(modal.querySelectorAll('div')).find(el=>el.children.length===0&&el.textContent.includes('问道池待化解困惑'));
  if(listHeading)listHeading.textContent='📝 我记下的问题';
  const closeBtn=modal.querySelector('button[onclick="closeInquiryModal()"]');
  if(closeBtn&&closeBtn.textContent.trim()==='✕'){closeBtn.classList.add('modal-close-chip');closeBtn.removeAttribute('style');}
  const footerBtn=Array.from(modal.querySelectorAll('button[onclick="closeInquiryModal()"]')).find(b=>b.textContent.trim()!=='✕');
  if(footerBtn){footerBtn.textContent='收起';footerBtn.className='modal-3d-btn parchment';footerBtn.removeAttribute('style');}
  const select=document.getElementById('inquiry-new-cat');
  if(select&&!select.querySelector('[value="观察世界"]')){
    for(const label of ['观察世界','辨别信息','选择与责任']){
      const option=document.createElement('option');option.value=label;option.textContent=label;select.appendChild(option);
    }
    select.value='观察世界';
  }
  if(select&&submit&&!select.closest('details')){
    const details=document.createElement('details');details.className='child-input-details';
    const summary=document.createElement('summary');summary.textContent='改分类（选填）';
    const control=select.closest('.island-select-control')||select;
    const label=document.createElement('label');label.className='growth-field';label.textContent='问题分类';label.append(control);
    select.setAttribute('aria-label','问题分类');control.querySelector('.island-select-trigger')?.setAttribute('aria-label','问题分类');
    details.append(summary,label);submit.parentElement.before(details);
  }
  let mediaHost=document.getElementById('inquiry-voice-photo-box');
  const textArea=document.getElementById('inquiry-new-text');
  if(!mediaHost&&textArea){
    mediaHost=document.createElement('div');mediaHost.id='inquiry-voice-photo-box';mediaHost.className='mail-compose-media';
    textArea.insertAdjacentElement('afterend',mediaHost);
  }
  if(mediaHost)mediaHost.innerHTML=childInputDetails('用照片、录音或画图记录',mediaPickerControls('inquiry','image/*,video/*,audio/*')+'<div id="inquiry-draft-media-list"></div>');
};
submitNewInquiry=function(){
  const rawText=document.getElementById('inquiry-new-text')?.value.trim()||'',category=document.getElementById('inquiry-new-cat')?.value||'观察世界',media=[...(window.__inquiryDraftMedia||[])];
  if(!rawText&&!media.length){showIslandToast('写下一句想问的话，或录一段语音 / 拍一张照片就可以记下啦。');return false;}
  const text=rawText||(media.some(m=>m.type==='board')?'✏️ 画下的一个问题':media.some(m=>m.type==='audio')?'🎙️ 我的语音提问':'📷 拍照记下的一个小问题');
  const guides={'同伴交往':'先分清发生了什么、自己的感受和希望守住的边界。你可以温和表达拒绝，遇到反复被侵犯或感到不安全时，请可信任的大人帮助。','情绪自控':'感受本身没有好坏。可以先休息，试着说出感受和需要，再决定要不要行动。','学业毅力':'先看看困难出在哪一步、方法是否合适，也可以请求帮助或休息。','生活自律':'看看身体、环境和已有约定，和家人商量一个愿意尝试的小改变。','观察世界':'哪些是你亲眼观察到的，哪些是猜测？还可以怎样观察或查证？','辨别信息':'谁说的？有什么依据？能找到另一个可靠来源吗？暂时不确定也可以。','选择与责任':'有哪些选择？会影响谁？你最在意什么？别人可能有怎样的需要？'};
  const inquiry={id:domainId('inquiry'),date:domainDate(),createdAt:new Date().toISOString(),cat:category,question:text,guide:guides[category]||guides['观察世界'],classic:'',classicFull:'',converted:false,resolutionStatus:'pending',media,followups:[]};
  window.INQUIRY_POOL_STATE.unshift(inquiry);if(document.getElementById('inquiry-new-text'))document.getElementById('inquiry-new-text').value='';window.__inquiryDraftMedia=[];renderInquiryDraftMedia();domainEvent('inquiry.created',inquiry.id,'记下一个想继续了解的问题');renderInquiryPoolList();return inquiry;
};
renderInquiryPoolList=function(){
  const list=document.getElementById('inquiry-items-list');if(!list)return;
  const items=window.INQUIRY_POOL_STATE||[],state=getDomainState(),badge=document.getElementById('inquiry-count-badge');if(badge)badge.textContent=items.filter(i=>!['resolved','resting'].includes(i.resolutionStatus)).length+' 个继续探索的问题';
  list.innerHTML=items.map(inquiry=>{
    const project=state.projects.find(p=>p.id===inquiry.linkedProjectId),progress=project?computeProjectProgressAndStatus(project):null;
    if(inquiry.resolutionStatus==='resolved'&&!inquiry.followups?.some(f=>f.status==='resolved')){inquiry.legacyResolutionStatus='resolved';inquiry.resolutionStatus=project?'practicing':'pending';}
    const status={pending:'还在想',practicing:'正在试一试',improved:'有一点帮助',resolved:'自己确认已解决',resting:'先放一放',unresolved:'还没有变化',new_question:'有了新的问题'}[inquiry.resolutionStatus]||'还在想';
    return '<article class="growth-story-card"><h3>'+escapeIslandText(inquiry.question)+'</h3><p>'+escapeIslandText(inquiry.guide||'和可信任的人一起想一想，允许有不同看法。')+'</p>'+(inquiry.classicFull||inquiry.classic?'<details><summary>当时保存的经典参考（可讨论）</summary><p>'+escapeIslandText(inquiry.classicFull||inquiry.classic)+'</p></details>':'')+'<p><strong>'+status+'</strong>'+(progress?' · 行动'+(progress.complete?'已完成，问题是否改善由你决定':'进行中 '+progress.progress+'%'):'')+'</p>'+
      (project?growthAction('看看关联行动','closeInquiryModal();enterTertiaryWorkspace('+JSON.stringify(project.id)+')',true):growthInput('growth-inquiry-action-'+inquiry.id,'如果愿意，我想先试……（也可不建计划）','先观察一件相关的小事')+growthAction('把这个小行动放进计划','convertInquiryToPlan('+JSON.stringify(inquiry.id)+')',true))+
      ((inquiry.media||[]).length?'<div class="mailbox-msg-media">'+(inquiry.media||[]).map(m=>growthAction('📎 '+m.name,'openDomainMedia('+JSON.stringify(m.id)+')',true)).join('')+'</div>':'')+
      growthAction('📮 寄信和爸爸妈妈一起想','closeInquiryModal();openShareItemByMail('+JSON.stringify({category:'share',dialogTitle:'📮 把这个问题寄给爸爸妈妈一起想',subject:'我想请教一个问题：'+inquiry.question.slice(0,40),body:'爸爸妈妈好！我最近有一个好奇/困惑：\n'+inquiry.question+'\n\n你们是怎么想的呢？',media:inquiry.media||[]})+')',true)+
      '<details><summary>后来有变化吗？</summary><label class="growth-field">我的感受<select id="growth-inquiry-status-'+inquiry.id+'"><option value="">请选择，也可以以后再答</option>'+Object.entries(inquiryFeedbackNames).map(([key,label])=>'<option value="'+key+'">'+label+'</option>').join('')+'</select></label>'+growthInput('growth-inquiry-feedback-'+inquiry.id,'想补充的话（选填）')+recordDrawingControls('growth-inquiry-boards-'+inquiry.id)+growthAction('保存我的反馈','saveInquiryFeedback('+JSON.stringify(inquiry.id)+')')+'</details>'+
      (inquiry.followups||[]).map(f=>'<p class="growth-muted">'+escapeIslandText(f.date+' · '+inquiryFeedbackNames[f.status]+' '+(f.text||''))+'</p>'+growthReadOnlyMedia(f.media)).join('')+'</article>';
  }).join('')||'<p>好奇、困惑和暂时不知道，都可以记录在这里。</p>';
};
convertInquiryToPlan=function(id){
  const state=getDomainState(),inquiry=window.INQUIRY_POOL_STATE.find(i=>i.id===id||i.question===id);if(!inquiry)return false;
  if(inquiry.linkedProjectId&&state.projects.some(p=>p.id===inquiry.linkedProjectId)){closeInquiryModal();enterTertiaryWorkspace(inquiry.linkedProjectId);return inquiry.linkedProjectId;}
  const action=document.getElementById('growth-inquiry-action-'+inquiry.id)?.value.trim()||'先观察一件相关的小事';
  const project={id:domainId('project'),title:('试一试 · '+inquiry.question).slice(0,30),desc:'来自自己的问题：'+inquiry.question,pavilion:'cultivation',category:'修身立宪',startDate:domainDate(),endDate:domainShift(domainDate(),6),sourceInquiryId:inquiry.id,completedDays:[],isArchived:false,createdAt:new Date().toISOString()};
  const node=domainNode({title:action.slice(0,30),nodeType:'custom',plannedDate:domainDate(),evidenceType:'none',description:action,customFieldsSchema:[{key:'observation',label:'我实际试了什么或观察到了什么',type:'text',required:true}]},project);
  syncProjectDerivedDates(project,[node]);
  state.projects.push(project);state.nodesByProject[project.id]=[node];window.PROJECT_CANVAS_STORE[project.id]={nodes:[node],edges:[],cardsHtml:''};inquiry.converted=true;inquiry.linkedProjectId=project.id;if(!['resolved','resting'].includes(inquiry.resolutionStatus))inquiry.resolutionStatus='practicing';closeInquiryModal();refreshDomainProjections();if(typeof updatePavilionBadges==='function')updatePavilionBadges();enterTertiaryWorkspace(project.id);domainEvent('inquiry.converted',inquiry.id,'把自己的一个小行动放进计划',{projectId:project.id});return project.id;
};
function saveInquiryFeedback(id){
  const inquiry=window.INQUIRY_POOL_STATE.find(i=>i.id===id),status=document.getElementById('growth-inquiry-status-'+id)?.value,text=document.getElementById('growth-inquiry-feedback-'+id)?.value.trim()||'';
  if(!inquiry||!inquiryFeedbackNames[status]){showIslandToast('请选择自己的感受，也可以以后再答。');return false;}
  const item={id:domainId('inquiry-feedback'),date:domainDate(),createdAt:new Date().toISOString(),status,text,media:recordDraftBoards('growth-inquiry-boards-'+id)};inquiry.followups=inquiry.followups||[];inquiry.followups.push(item);inquiry.resolutionStatus=status;domainEvent('inquiry.feedback',inquiry.id,'为一个问题留下自己的反馈',{feedbackId:item.id});renderInquiryPoolList();return item;
}
const clauseActorNames={child:'孩子',guardian:'家长',together:'一起'};
openFamilyProfile=function(){
  const family=getDomainState().family;
  const people=growthInput('domain-child','孩子姓名',family.childName,'text')+growthInput('domain-guardians','家长姓名',family.guardianNames,'text');
  growthDialog('domain-family-editor','一起约定，各自负责',
    growthInput('domain-clauses','约定写在这里，一行一条',family.clauses.map(c=>(clauseActorNames[c.actor]||'孩子')+'：'+c.text).join('\n'))+
    '<p class="growth-muted">例如「家长：先听完孩子的想法」或「一起：有分歧先休息」。直接写一句就记为孩子的约定。</p>'+
    (family.childName&&family.guardianNames?childInputDetails('确认人 · '+family.childName+'、'+family.guardianNames,people):people)+
    '<label><input id="domain-family-signed" type="checkbox">双方都理解、自愿同意本次约定</label><p id="domain-family-error" role="alert"></p>'+
    growthAction('共同确认这个版本','saveFamilyProfile()'));
};
saveFamilyProfile=function(){
  const modal=document.getElementById('domain-family-editor');if(!modal)return false;
  const childField=modal.querySelector('#domain-child'),guardianField=modal.querySelector('#domain-guardians'),clauseField=modal.querySelector('#domain-clauses'),confirmField=modal.querySelector('#domain-family-signed');
  const child=childField.value.trim(),guardians=guardianField.value.trim(),lines=clauseField.value.split('\n').map(s=>s.trim()).filter(line=>line&&!/^(孩子|家长|一起)[:：]$/.test(line));
  const invalid=!lines.length?[clauseField,'先写下一条约定。']:!child?[childField,'请填写孩子姓名。']:!guardians?[guardianField,'请填写家长姓名。']:!confirmField.checked?[confirmField,'请双方读过约定后一起确认。']:null;
  if(invalid){
    const [field,message]=invalid,details=field.closest('details');
    if(details)details.open=true;
    modal.querySelector('#domain-family-error').textContent=message;field.focus();return false;
  }
  const old=getDomainState().family,clauses=lines.map(line=>{const match=line.match(/^(孩子|家长|一起)[:：]\s*(.+)$/),actor=match?({孩子:'child',家长:'guardian',一起:'together'}[match[1]]):'child',text=match?match[2]:line;return {id:old.clauses.find(c=>c.text===text&&(c.actor||'child')===actor)?.id||domainId('clause'),text,actor};});
  getDomainState().family={childName:child,guardianNames:guardians,version:(old.version||0)+1,signedAt:new Date().toISOString(),clauses,versions:[...(old.versions||[]),...(old.signedAt?[{...old,versions:undefined}]:[])]};closeGrowthDialog('domain-family-editor');domainEvent('family.signed',String(getDomainState().family.version),'共同确认了一个新的家庭约定版本');openFamilyPactModal();return true;
};
openFamilyPactModal=function(){
  const modal=document.getElementById('family-pact-modal'),state=getDomainState(),f=state.family,violations=window.USER_PROFILE_STATE.violationRecords||[];if(!modal)return;
  const history=violations.map(v=>{
    const status=v.repairStatus||'planned',canClose=repairCanClose(v,state),closed=status==='confirmed';
    const confirmation=closed?'<p>'+escapeIslandText(v.repairNote||'')+'</p>'+growthReadOnlyMedia(v.repairMedia):canClose?childInputDetails('一起回看这次行动',
      growthInput('repair-note-'+v.id,'我们怎样修复了影响？')+recordDrawingControls('repair-boards-'+v.id)+
      '<label><input type="checkbox" id="repair-child-'+v.id+'">孩子确认已一起回看</label><label><input type="checkbox" id="repair-guardian-'+v.id+'">家长确认已一起回看</label>'+
      growthAction('共同确认这次修复','confirmFamilyRepair('+JSON.stringify(v.id)+')',true)):'';
    return '<article class="growth-story-card"><p>'+escapeIslandText(v.date||v.time?.slice(0,10)||'历史日期')+' · '+escapeIslandText(v.reason)+'</p>'+growthReadOnlyMedia(v.media)+'<p>责任主体：'+escapeIslandText(clauseActorNames[v.actor]||'孩子')+' · '+(closed?'双方已确认修复':canClose?'行动已完成，等待一起回看':'还在沟通或尝试改善')+'</p>'+(v.remedyProjectId?growthAction('看看约定的改善行动','closeFamilyPactModal();enterTertiaryWorkspace('+JSON.stringify(v.remedyProjectId)+')',true):'')+confirmation+'</article>';
  }).join('');
  modal.innerHTML='<div class="growth-sheet"><header><h2>我们的家庭约定 · '+(f.signedAt?'第'+f.version+'版':'尚未确认')+'</h2>'+growthAction('关闭','closeFamilyPactModal()',true)+'</header><div class="growth-sheet-body"><p>'+escapeIslandText((f.childName||'孩子')+' 与 '+(f.guardianNames||'家长'))+'</p><ul>'+f.clauses.map(c=>'<li>'+escapeIslandText((clauseActorNames[c.actor]||'孩子')+'：'+c.text)+'</li>').join('')+'</ul>'+growthAction('一起修改约定','openFamilyProfile()',true)+growthAction('📮 寄邮件协商家庭约定','closeFamilyPactModal();openShareItemByMail('+JSON.stringify({category:'share',dialogTitle:'📮 给爸爸妈妈写信协商家庭约定',subject:'想和爸爸妈妈商量我们的家庭约定（第'+(f.version||0)+'版）',body:'爸爸妈妈好！我想一起商量我们的家庭约定：\n'+(f.clauses||[]).map((c,i)=>(i+1)+'. '+(clauseActorNames[c.actor]||'孩子')+'：'+c.text).join('\n')+'\n\n我的想法是：'})+')',true)+growthAction('导出约定','printFamilyPact()',true)+
    '<details><summary>有件事没有按约定做到，想一起商量</summary><p>记录具体事实和需要修复的影响，不评价谁是“好孩子”。</p><label class="growth-field">这次涉及的约定<select id="pact-violation-clause">'+f.clauses.map(c=>'<option value="'+c.id+'">'+escapeIslandText((clauseActorNames[c.actor]||'孩子')+'：'+c.text)+'</option>').join('')+'</select></label>'+growthInput('pact-violation-reason','发生了什么？','', 'text')+recordDrawingControls('repair-fact-boards')+growthInput('pact-remedy-action','我们商量愿意尝试的改善行动','', 'text')+growthInput('pact-remedy-days','尝试几天？（1～30天，可调整）',1,'number')+'<label><input id="pact-violation-confirm-chk" type="checkbox">双方已平静核实，并同意这个改善行动</label>'+growthAction('记录并试一试','submitPactViolationAdjudication()')+'</details><section id="pact-violation-history-list"><h3>以前的沟通与修复</h3>'+(history||'<p>还没有记录。</p>')+'</section><p class="growth-muted">这是本机共同记录，不提供家长身份认证，也不是法律签署。历史记录不会扣减今天的约定进度。</p></div></div>';
  modal.classList.add('growth-modal');modal.style.display='flex';
};
submitPactViolationAdjudication=function(){
  const state=getDomainState(),f=state.family,reason=document.getElementById('pact-violation-reason')?.value.trim(),clause=f.clauses.find(c=>c.id===document.getElementById('pact-violation-clause')?.value),action=document.getElementById('pact-remedy-action')?.value.trim(),days=Number(document.getElementById('pact-remedy-days')?.value??1);
  if(!f.signedAt||!clause||!reason||!action||!Number.isInteger(days)||days<1||days>30||!document.getElementById('pact-violation-confirm-chk')?.checked){showIslandToast('请共同确认事实、具体改善行动和1～30天的安排。');return false;}
  const id=domainId('repair'),repairEnd=domainShift(domainDate(),days-1),project={id:domainId('project'),title:('一起改善 · '+action).slice(0,30),pavilion:'cultivation',category:'修身立宪',desc:reason,startDate:domainDate(),endDate:repairEnd,completedDays:[],isArchived:false,sourceViolationId:id};
  const node=domainNode({title:action.slice(0,30),nodeType:'habit',plannedDate:domainDate(),endDate:days===1?'':repairEnd,frequency:days===1?'once':'daily',evidenceType:'none',description:'责任主体：'+(clauseActorNames[clause.actor]||'孩子')+'。'+reason,checklistItems:[action]},project);
  syncProjectDerivedDates(project,[node]);
  state.projects.push(project);state.nodesByProject[project.id]=[node];window.PROJECT_CANVAS_STORE[project.id]={nodes:[node],edges:[],cardsHtml:''};
  const record={id,date:domainDate(),time:new Date().toISOString(),clauseId:clause.id,clause:clause.text,actor:clause.actor||'child',reason,familyVersion:f.version,remedyProjectId:project.id,repairStatus:'planned',media:recordDraftBoards('repair-fact-boards')};window.USER_PROFILE_STATE.violationRecords.unshift(record);window.USER_PROFILE_STATE.violationCount=window.USER_PROFILE_STATE.violationRecords.length;domainEvent('family.repair-planned',id,'共同约定了一个改善行动',{projectId:project.id});refreshDomainProjections();if(typeof updatePavilionBadges==='function')updatePavilionBadges();openFamilyPactModal();return record;
};
function confirmFamilyRepair(id){
  const record=window.USER_PROFILE_STATE.violationRecords.find(v=>v.id===id);if(!record)return false;if(record.repairStatus==='confirmed')return record;
  const note=document.getElementById('repair-note-'+id)?.value.trim(),media=recordDraftBoards('repair-boards-'+id);if(!repairCanClose(record,getDomainState())||!document.getElementById('repair-child-'+id)?.checked||!document.getElementById('repair-guardian-'+id)?.checked||(!note&&!media.length)){showIslandToast('先完成商量的行动，再由双方回看并各自确认怎样修复了影响。');return false;}
  record.repairStatus='confirmed';record.repairNote=note;record.repairMedia=media;record.repairConfirmedAt=new Date().toISOString();record.repairConfirmedBy={child:true,guardian:true};domainEvent('family.repair-confirmed',id,'双方回看并确认了一次修复',{projectId:record.remedyProjectId});if(document.getElementById('family-pact-modal')?.style.display==='flex')openFamilyPactModal();if(typeof principleDetailSession!=='undefined'&&principleDetailSession?.id&&document.getElementById('principle-detail'))openPersonalPrinciple(principleDetailSession.id);return record;
}
printFamilyPact=async function(){const f=getDomainState().family;if(!f.signedAt){showIslandToast('请先共同确认约定。');return false;}const repairs=window.USER_PROFILE_STATE.violationRecords||[];const body='# 我们的家庭约定\n\n孩子：'+f.childName+'\n家长：'+f.guardianNames+'\n版本：'+f.version+'\n共同确认时间：'+f.signedAt+'\n\n'+f.clauses.map(c=>'- '+(clauseActorNames[c.actor]||'孩子')+'：'+c.text+'（'+c.id+'）').join('\n')+'\n\n## 沟通与修复\n'+repairs.map(r=>'- '+r.date+' '+r.reason+'；责任主体：'+(clauseActorNames[r.actor]||'孩子')+'；原约定版本：'+r.familyVersion+'；改善项目：'+r.remedyProjectId+'；'+(r.repairStatus==='confirmed'?'双方确认修复':'待共同回看')+'；'+(r.repairNote||'')+'\n'+[...(r.media||[]),...(r.repairMedia||[])].map(attachmentMarkdown).join('\n')).join('\n');return exportDomainDocument('exports/family-pact-v'+f.version+'.md','我们的家庭约定',body);};
function openGrowthProjectEnd(id){
  const p=getDomainState().projects.find(p=>p.id===id);if(!p)return false;const error=projectLifecycleError(p,'ended',computeProjectProgressAndStatus(p));if(error){showIslandToast(error);return false;}
  const modal=growthDialog('growth-project-end','结束这次探索','<p>会保留已有经历和记录，停止派发剩余任务。以后仍可以继续；恢复不会自动延长原计划周期。</p>'+growthInput('growth-project-end-reason','为什么想先结束？（选填）')+recordDrawingControls('project-end-boards')+growthAction('确认结束探索','confirmGrowthProjectEnd('+JSON.stringify(id)+')',false,true));modal.dataset.projectId=id;modal.dataset.projectToken=projectBatchToken(p);return true;
}
function setGrowthProjectStatus(id,status){
  const p=getDomainState().projects.find(p=>p.id===id);if(!p||!['active','paused','ended'].includes(status))return false;
  const error=projectLifecycleError(p,status,computeProjectProgressAndStatus(p));if(error){showIslandToast(error);return false;}
  if(evidenceSession?.projectId===id)closeExecCardPopupView();
  p.status=status;p.lifecycleUpdatedAt=new Date().toISOString();p.lifecycleHistory=p.lifecycleHistory||[];p.lifecycleHistory.push({status,at:p.lifecycleUpdatedAt,reason:document.getElementById('growth-project-end-reason')?.value.trim()||'',media:status==='ended'?recordDraftBoards('project-end-boards'):[]});
  closeGrowthDialog('growth-project-end');refreshDomainProjections();renderGanttChart();domainEvent('project.lifecycle',id,({active:'继续探索',paused:'暂停探索',ended:'结束本次探索'})[status]+'《'+p.title+'》',{projectId:id});return true;
}
const growthHUD=recalcAndRenderGlobalHUD;
recalcAndRenderGlobalHUD=function(){growthHUD();document.querySelectorAll('.hud-stat-item.rate > span:last-child').forEach(el=>el.textContent=window.USER_PROFILE_STATE.totalTodayCount?'今日约定 '+window.USER_PROFILE_STATE.fulfillmentRate+'%':'今天暂无约定');document.querySelectorAll('.hud-stat-item.rate').forEach(el=>el.title='今天的任务进展，与品德和历史违约无关；点击共同约定');};
