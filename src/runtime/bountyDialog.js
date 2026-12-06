const bountyDialogRender=renderBountyModalAndBillboard;
let bountyDialogLastId=null,bountyDialogFocus=null;
const bountyGuardianDrafts=new Map();
function invalidateBountyVerification(id){
  const draft=bountyGuardianDrafts.get(id);if(draft)draft.confirmed=false;
  if(window.BOUNTY_STATE?.id===id){const confirmation=document.getElementById('domain-parent-confirm');if(confirmation)confirmation.checked=false;}
}
renderBountyModalAndBillboard=function(){
  const current=window.BOUNTY_STATE,id=current?.id||null,comment=document.getElementById('bounty-parent-comment-input'),confirmation=document.getElementById('domain-parent-confirm');
  if(bountyDialogLastId&&bountyDialogLastId!==id)bountyGuardianDrafts.set(bountyDialogLastId,{comment:comment?.value||'',confirmed:confirmation?.checked||false});
  bountyDialogRender();const b=window.BOUNTY_STATE,modal=document.getElementById('bounty-modal-backdrop');if(!modal)return;
  const cur=modal.querySelector('.bounty-current'),del=modal.querySelector('.bounty-delivery'),ver=modal.querySelector('.bounty-verification');
  if(cur)cur.hidden=!b;if(del)del.hidden=true;if(ver)ver.hidden=true;
  if(b){
    const set=(id,prop,val)=>{const el=document.getElementById(id);if(el)el[prop]=val;};
    set('bounty-modal-criteria','textContent',b.criteria);
    set('bounty-modal-contract-no','textContent','立约 '+b.createdDate+' · 到期 '+b.endDate+(b.sourceMailFrom?' · 家长发榜邮箱 '+b.sourceMailFrom:''));
    set('bounty-stage2-desc','textContent',
      b.status==='published'?'爸爸妈妈发来了这份挑战，点下方按钮接受挑战后，即可在对应场馆创建项目并规划任务。'
      :b.status==='accepted'?(b.submittedAt?'项目成果与目标达成汇总邮件已发出，正在等待爸爸妈妈回信核验。':'请先在对应场馆创建/关联项目并规划执行任务，项目结束后一键汇总执行记录与目标达成情况发给家长核验。')
      :b.status==='achieved'?'🎉 家长核验已达标！待现实中真实收到奖励后，点击下方按钮发邮件告知家长「奖励已收到」，即可圆满完结本次悬赏契约。'
      :b.status==='unmet'?'本次悬赏契约经家长核验标记为「未达标」已结案，好好复盘原因，下次重新立约再战！'
      :'🏆 家长核验达标且已回信确认收到真实奖励，本次悬赏契约已圆满闭环并沉淀到成就馆！');
    set('bounty-media-controls','innerHTML',mediaPickerControls('bounty','image/*,video/*,audio/*',b.status!=='accepted'));
    set('bounty-media-list','innerHTML',(b.evidence||[]).map(m=>'<button type="button" class="bounty-media-item" onclick="openDomainMedia('+escapeIslandText(JSON.stringify(m.id))+')">'+(m.type==='video'?'🎥':m.type==='audio'?'🎙️':'📷')+' '+escapeIslandText(m.name)+'</button>').join('')||'<p class="bounty-muted">还没有上传成果照片、视频或语音</p>');
    const sumInput=document.getElementById('bounty-child-summary-input');
    if(sumInput){if(bountyDialogLastId!==id||document.activeElement!==sumInput)sumInput.value=b.childSummary||'';sumInput.disabled=b.status!=='accepted';}
    if(bountyDialogLastId!==id){const draft=bountyGuardianDrafts.get(id);if(comment)comment.value=b.parentComment||draft?.comment||'';if(confirmation)confirmation.checked=!!draft?.confirmed;}
    if(comment)comment.disabled=b.status==='redeemed';if(confirmation)confirmation.disabled=b.status==='redeemed';
    if(b.status==='redeemed'){if(comment)comment.value=b.parentComment;if(confirmation)confirmation.checked=true;set('bounty-action-redeem-btn','disabled',true);}
  }
  const names={published:'待接受挑战',accepted:'挑战进行中',achieved:'已达标·待收奖',redeemed:'已完结·已收奖',unmet:'未达标·已结案'};
  const shortNames={published:'待接受',accepted:'进行中',achieved:'已达标待收奖',redeemed:'已完结',unmet:'未达标'};
  const allBounties=getDomainState().bounties||[];
  const statusRank={achieved:0,accepted:1,published:2,redeemed:3,unmet:4};
  const sortedBounties=[...allBounties].sort((a,b2)=>(statusRank[a.status]??9)-(statusRank[b2.status]??9));
  const switcher=document.getElementById('bounty-multi-switcher');
  if(switcher){
    switcher.hidden=sortedBounties.length<=1;
    if(sortedBounties.length>1){
      const activeCnt=sortedBounties.filter(x=>['published','accepted','achieved'].includes(x.status)).length;
      switcher.innerHTML='<span class="bounty-multi-switcher-label">📌 切换悬赏（共 '+sortedBounties.length+' 项'+(activeCnt?' · '+activeCnt+' 项待处理':'')+'）：</span>'
        +sortedBounties.map(item=>'<button type="button" class="bounty-switch-pill is-'+escapeIslandText(item.status||'published')+'" aria-pressed="'+(item.id===id)+'" onclick="selectDomainBounty('+escapeIslandText(JSON.stringify(item.id))+')">'+escapeIslandText(String(item.title||'悬赏').slice(0,14)+' · '+(shortNames[item.status]||item.status))+'</button>').join('');
    }else switcher.innerHTML='';
  }
  const hist=document.getElementById('domain-bounty-history');
  if(hist)hist.innerHTML='<h3>契约记录（共 '+sortedBounties.length+' 项）</h3><div class="bounty-history-grid">'+sortedBounties.map(item=>'<button type="button" class="bounty-history-item" aria-pressed="'+(item.id===id)+'" onclick="selectDomainBounty('+escapeIslandText(JSON.stringify(item.id))+')"><span>'+escapeIslandText(item.title)+'</span><small>'+escapeIslandText(names[item.status]||item.status)+'</small></button>').join('')+'</div>';
  bountyDialogLastId=id;syncBountyDialogPresentation();
};
const bountyDialogOpen=openBountyModal,bountyDialogClose=closeBountyModal;
openBountyModal=function(){bountyDialogFocus=document.activeElement;bountyDialogOpen();document.querySelector('#bounty-modal-backdrop .bounty-close')?.focus();};
closeBountyModal=function(){bountyDialogClose();if(bountyDialogFocus?.isConnected)bountyDialogFocus.focus({preventScroll:true});bountyDialogFocus=null;};
function handleBountyDialogKeydown(event){
  event.stopPropagation();if(event.key==='Escape'){event.preventDefault();closeBountyModal();return;}
  if(event.key==='Tab'){const list=Array.from(document.querySelectorAll('#bounty-modal-backdrop button,#bounty-modal-backdrop input,#bounty-modal-backdrop textarea,#bounty-modal-backdrop select')).filter(e=>!e.disabled&&e.getClientRects().length),first=list[0],last=list.at(-1);if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}}
}

// Presentation mode: child tablet never publishes bounties or self-approves; parent drives publish & reward via email.
function syncBountyDialogPresentation(){
  const modal=document.getElementById('bounty-modal-backdrop'),form=document.getElementById('bounty-publish-form-box');if(!modal)return;
  const bounty=window.BOUNTY_STATE;
  if(form){form.style.display='none';form.hidden=true;}
  modal.dataset.composing='false';modal.dataset.bountyState=bounty?.status||'empty';
  const cur=modal.querySelector('.bounty-current'),del=modal.querySelector('.bounty-delivery'),ver=modal.querySelector('.bounty-verification'),projGuide=document.getElementById('bounty-project-guide');
  if(cur)cur.hidden=!bounty;
  if(projGuide)projGuide.hidden=!bounty||bounty.status==='published';
  if(del)del.hidden=true;
  if(ver)ver.hidden=true;
  const acceptBtn=document.getElementById('bounty-action-accept-btn');if(acceptBtn)acceptBtn.hidden=bounty?.status!=='published';
  const submitMailBtn=document.getElementById('bounty-action-submit-mail-btn');if(submitMailBtn)submitMailBtn.hidden=bounty?.status!=='accepted';
  const rewardRecvBtn=document.getElementById('bounty-action-reward-received-btn');if(rewardRecvBtn)rewardRecvBtn.hidden=bounty?.status!=='achieved';
  const redeemBtn=document.getElementById('bounty-action-redeem-btn');if(redeemBtn)redeemBtn.hidden=true;
  const toggle=document.getElementById('bounty-compose-toggle');if(toggle)toggle.hidden=true;
  const history=document.getElementById('domain-bounty-history');if(history)history.hidden=!getDomainState().bounties.length;
  const badge=document.getElementById('bounty-modal-status-badge');
  if(badge){
    badge.textContent=!bounty?'等待家长发榜'
      :bounty.status==='published'?'📩 待接受挑战'
      :bounty.status==='achieved'?'✅ 已达标 · 待确认收到奖励'
      :bounty.status==='unmet'?'❌ 未达标 · 已结案'
      :bounty.status==='redeemed'?'🏆 已完结 · 奖励已收到'
      :bounty.submittedAt?'📨 已汇总发邮件 · 待家长核验'
      :'⚔️ 挑战进行中';
  }
  const billboard=document.getElementById('home-bounty-billboard');
  const homeTitle=document.getElementById('home-bounty-title');
  const homeReward=document.getElementById('home-bounty-reward');
  const homeTimer=document.getElementById('home-bounty-timer');
  const homeCta=document.getElementById('home-bounty-cta');
  const activeRank={achieved:0,accepted:1,published:2};
  const activeBounties=(getDomainState().bounties||[])
    .filter(x=>Object.prototype.hasOwnProperty.call(activeRank,x?.status))
    .sort((a,b2)=>activeRank[a.status]-activeRank[b2.status]||String(b2.acceptedDate||b2.createdDate||'').localeCompare(String(a.acceptedDate||a.createdDate||'')));
  const homeBounty=(bounty&&Object.prototype.hasOwnProperty.call(activeRank,bounty.status))?bounty:(activeBounties[0]||null);
  if(billboard){
    if(!homeBounty){
      billboard.hidden=true;
      billboard.style.display='none';
      billboard.dataset.activeBountyId='';
    }else{
      billboard.hidden=false;
      billboard.style.display='flex';
      billboard.dataset.activeBountyId=homeBounty.id;
      billboard.setAttribute('onclick','selectDomainBounty('+JSON.stringify(homeBounty.id)+');openBountyModal()');
      if(homeTitle)homeTitle.textContent=homeBounty.title;
      if(homeReward)homeReward.textContent=homeBounty.reward;
      const multiNote=activeBounties.length>1?(' · 共 '+activeBounties.length+' 项悬赏待处理'):'';
      if(homeTimer){
        if(homeBounty.status==='achieved')homeTimer.textContent='✅ 家长核验已达标 · 收到奖励后请回信完结'+multiNote;
        else{
          const days=Math.max(0,diffGanttDays(domainDate(),homeBounty.endDate||domainDate()));
          homeTimer.textContent='到期 '+homeBounty.endDate+' · 剩余'+days+'天'+multiNote;
        }
      }
      if(homeCta){
        if(homeBounty.status==='published'){homeCta.textContent='📩 查看悬赏并接受';homeCta.style.background='#eef4ff';homeCta.style.color='#1d4ed8';}
        else if(homeBounty.status==='accepted'){homeCta.textContent=homeBounty.submittedAt?'📨 等待家长核验':'⚔️ 查看悬赏进度';homeCta.style.background='#fff3db';homeCta.style.color='#9a4a0c';}
        else{homeCta.textContent='🎁 已达标 · 确认收奖';homeCta.style.background='#e3f6ed';homeCta.style.color='#1f6f4a';}
      }
    }
  }
  syncBountyStepBar(bounty);
}
function syncBountyStepBar(bounty){
  const setStep=(id,text,state)=>{
    const el=document.getElementById(id);if(!el)return;
    el.textContent=text;
    el.style.color='';
    el.dataset.stepState=state;
  };
  if(!bounty){
    setStep('bounty-stage1-status','① 家长邮件发榜','current');
    setStep('bounty-stage2-status','② 接受并场馆立项','pending');
    setStep('bounty-stage3-status','③ 汇总成果发邮件','pending');
    setStep('bounty-stage4-status','④ 家长核验判定','pending');
    setStep('bounty-stage5-status','⑤ 收奖回信完结','pending');
    return;
  }
  const st=bounty.status||'published';
  const hasProject=Boolean(typeof bountyLinkedProject==='function'?bountyLinkedProject(bounty):bounty.linkedProjectId);
  const submitted=Boolean(bounty.submittedAt);
  setStep('bounty-stage1-status','✓ ① 家长邮件发榜','done');
  if(st==='published'){
    setStep('bounty-stage2-status','② 待接受并立项','current');
    setStep('bounty-stage3-status','③ 汇总成果发邮件','pending');
    setStep('bounty-stage4-status','④ 家长核验判定','pending');
    setStep('bounty-stage5-status','⑤ 收奖回信完结','pending');
  }else if(st==='accepted'){
    setStep('bounty-stage2-status',hasProject?'✓ ② 已立项规划':'② 场馆立项规划',hasProject?'done':'current');
    setStep('bounty-stage3-status',submitted?'✓ ③ 已汇总发邮件':'③ 汇总成果发邮件',submitted?'done':(hasProject?'current':'pending'));
    setStep('bounty-stage4-status',submitted?'④ 等待家长核验':'④ 家长核验判定',submitted?'current':'pending');
    setStep('bounty-stage5-status','⑤ 收奖回信完结','pending');
  }else if(st==='achieved'){
    setStep('bounty-stage2-status','✓ ② 已接受挑战','done');
    setStep('bounty-stage3-status','✓ ③ 已汇总成果','done');
    setStep('bounty-stage4-status','✓ ④ 核验已达标','done');
    setStep('bounty-stage5-status','⑤ 待收奖回信','current');
  }else if(st==='redeemed'){
    setStep('bounty-stage2-status','✓ ② 已接受挑战','done');
    setStep('bounty-stage3-status','✓ ③ 已汇总成果','done');
    setStep('bounty-stage4-status','✓ ④ 核验已达标','done');
    setStep('bounty-stage5-status','✓ ⑤ 已收奖完结','done');
  }else if(st==='unmet'){
    setStep('bounty-stage2-status','✓ ② 已接受挑战','done');
    setStep('bounty-stage3-status','✓ ③ 已汇总成果','done');
    setStep('bounty-stage4-status','✕ ④ 核验未达标','unmet');
    setStep('bounty-stage5-status','— ⑤ 未达标结案','unmet');
  }
}
toggleBountyPublishForm=function(){
  showIslandToast('悬赏契约由爸爸妈妈通过邮件发布，请点击「收取家长悬赏邮件」查收。');
  syncBountyDialogPresentation();
};
const bountyPresentationSelect=selectDomainBounty,bountyPresentationSubmit=submitNewParentBounty;
selectDomainBounty=function(...args){const result=bountyPresentationSelect(...args);document.getElementById('bounty-publish-form-box').style.display='none';syncBountyDialogPresentation();return result;};
submitNewParentBounty=function(...args){const before=getDomainState().bounties.length,result=bountyPresentationSubmit(...args);if(getDomainState().bounties.length>before){document.getElementById('bounty-publish-form-box').style.display='none';syncBountyDialogPresentation();}return result;};
