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
  if(cur)cur.hidden=!b;if(del)del.hidden=!b||b.status==='published';if(ver)ver.hidden=true;
  if(b){
    const set=(id,prop,val)=>{const el=document.getElementById(id);if(el)el[prop]=val;};
    set('bounty-modal-criteria','textContent',b.criteria);
    set('bounty-modal-contract-no','textContent','立约 '+b.createdDate+' · 到期 '+b.endDate+(b.sourceMailFrom?' · 家长发榜邮箱 '+b.sourceMailFrom:''));
    set('bounty-stage2-desc','textContent',b.status==='published'?'爸爸妈妈发来了这份挑战，点下方按钮即可接受挑战并回信告知家长。':b.status==='accepted'?(b.submittedAt?'成果汇总邮件已发出，正在等待爸爸妈妈回信确认并发放奖励。':'挑战进行中：随时上传照片、视频或语音留痕，到期后一键汇总发送到家长邮箱。'):'爸爸妈妈已通过邮件确认完成并发放奖励，已永久沉淀到成就馆！');
    set('bounty-media-controls','innerHTML',mediaPickerControls('bounty','image/*,video/*,audio/*',b.status!=='accepted'));
    set('bounty-media-list','innerHTML',(b.evidence||[]).map(m=>'<button type="button" class="bounty-media-item" onclick="openDomainMedia('+escapeIslandText(JSON.stringify(m.id))+')">'+(m.type==='video'?'🎥':m.type==='audio'?'🎙️':'📷')+' '+escapeIslandText(m.name)+'</button>').join('')||'<p class="bounty-muted">还没有上传成果照片、视频或语音</p>');
    const sumInput=document.getElementById('bounty-child-summary-input');
    if(sumInput){if(bountyDialogLastId!==id||document.activeElement!==sumInput)sumInput.value=b.childSummary||'';sumInput.disabled=b.status!=='accepted';}
    if(bountyDialogLastId!==id){const draft=bountyGuardianDrafts.get(id);if(comment)comment.value=b.parentComment||draft?.comment||'';if(confirmation)confirmation.checked=!!draft?.confirmed;}
    if(comment)comment.disabled=b.status==='redeemed';if(confirmation)confirmation.disabled=b.status==='redeemed';
    if(b.status==='redeemed'){if(comment)comment.value=b.parentComment;if(confirmation)confirmation.checked=true;set('bounty-action-redeem-btn','disabled',true);}
  }
  const names={published:'待接受挑战',accepted:'挑战进行中',redeemed:'已发奖入成就馆'};
  const hist=document.getElementById('domain-bounty-history');
  if(hist)hist.innerHTML='<h3>契约记录</h3><div class="bounty-history-grid">'+getDomainState().bounties.map(item=>'<button type="button" class="bounty-history-item" aria-pressed="'+(item.id===id)+'" onclick="selectDomainBounty('+escapeIslandText(JSON.stringify(item.id))+')"><span>'+escapeIslandText(item.title)+'</span><small>'+escapeIslandText(names[item.status]||item.status)+'</small></button>').join('')+'</div>';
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
  const cur=modal.querySelector('.bounty-current'),del=modal.querySelector('.bounty-delivery'),ver=modal.querySelector('.bounty-verification');
  if(cur)cur.hidden=!bounty;
  if(del)del.hidden=!bounty||bounty.status==='published';
  if(ver)ver.hidden=true;
  const acceptBtn=document.getElementById('bounty-action-accept-btn');if(acceptBtn)acceptBtn.hidden=bounty?.status!=='published';
  const submitMailBtn=document.getElementById('bounty-action-submit-mail-btn');if(submitMailBtn)submitMailBtn.hidden=bounty?.status!=='accepted';
  const redeemBtn=document.getElementById('bounty-action-redeem-btn');if(redeemBtn)redeemBtn.hidden=true;
  const toggle=document.getElementById('bounty-compose-toggle');if(toggle)toggle.hidden=true;
  const history=document.getElementById('domain-bounty-history');if(history)history.hidden=!getDomainState().bounties.length;
  const badge=document.getElementById('bounty-modal-status-badge');
  if(badge){
    badge.textContent=!bounty?'等待家长发榜':bounty.status==='published'?'📩 待接受挑战':bounty.status==='redeemed'?'🏆 已发奖入成就馆':bounty.submittedAt?'📨 已汇总发邮件 · 待家长发奖':'⚔️ 挑战进行中';
  }
}
toggleBountyPublishForm=function(){
  showIslandToast('悬赏契约由爸爸妈妈通过邮件发布，请点击「收取家长悬赏邮件」查收。');
  syncBountyDialogPresentation();
};
const bountyPresentationSelect=selectDomainBounty,bountyPresentationSubmit=submitNewParentBounty;
selectDomainBounty=function(...args){const result=bountyPresentationSelect(...args);document.getElementById('bounty-publish-form-box').style.display='none';syncBountyDialogPresentation();return result;};
submitNewParentBounty=function(...args){const before=getDomainState().bounties.length,result=bountyPresentationSubmit(...args);if(getDomainState().bounties.length>before){document.getElementById('bounty-publish-form-box').style.display='none';syncBountyDialogPresentation();}return result;};
