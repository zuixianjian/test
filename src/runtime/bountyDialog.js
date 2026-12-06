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
  if(cur)cur.hidden=!b;if(del)del.hidden=!b||b.status==='published';if(ver)ver.hidden=!b||b.status==='published';
  if(b){
    const set=(id,prop,val)=>{const el=document.getElementById(id);if(el)el[prop]=val;};
    set('bounty-modal-criteria','textContent',b.criteria);
    set('bounty-modal-contract-no','textContent','立约 '+b.createdDate+' · 到期 '+b.endDate);
    set('bounty-stage2-desc','textContent',b.status==='published'?'揭榜后开始挑战；完成后提交真实物证。':b.status==='accepted'?'按约定完成挑战并提交照片或视频，等待共同验收。':'原始物证和验收记录已归档。');
    set('bounty-media-controls','innerHTML',mediaPickerControls('bounty','image/*,video/*',b.status!=='accepted'));
    set('bounty-media-list','innerHTML',(b.evidence||[]).map(m=>'<button type="button" class="bounty-media-item" onclick="openDomainMedia('+escapeIslandText(JSON.stringify(m.id))+')">'+(m.type==='video'?'🎥':'📷')+' '+escapeIslandText(m.name)+'</button>').join('')||'<p class="bounty-muted">还没有提交物证</p>');
    if(bountyDialogLastId!==id){const draft=bountyGuardianDrafts.get(id);if(comment)comment.value=b.parentComment||draft?.comment||'';if(confirmation)confirmation.checked=!!draft?.confirmed;}
    if(comment)comment.disabled=b.status==='redeemed';if(confirmation)confirmation.disabled=b.status==='redeemed';
    if(b.status==='redeemed'){if(comment)comment.value=b.parentComment;if(confirmation)confirmation.checked=true;set('bounty-action-redeem-btn','disabled',true);}
  }
  const names={published:'待揭榜',accepted:'进行中',redeemed:'已兑现'};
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

// Presentation mode stays separate from the selected contract and its evidence drafts.
function syncBountyDialogPresentation(){
  const modal=document.getElementById('bounty-modal-backdrop'),form=document.getElementById('bounty-publish-form-box');if(!modal||!form)return;
  const bounty=window.BOUNTY_STATE,composing=form.style.display!=='none';modal.dataset.composing=String(composing);modal.dataset.bountyState=bounty?.status||'empty';
  modal.querySelector('.bounty-current').hidden=composing||!bounty;
  modal.querySelector('.bounty-delivery').hidden=composing||!bounty||bounty.status==='published';
  modal.querySelector('.bounty-verification').hidden=composing||!bounty||bounty.status==='published';
  document.getElementById('bounty-action-accept-btn').hidden=composing||bounty?.status!=='published';
  document.getElementById('bounty-action-redeem-btn').hidden=composing||bounty?.status!=='accepted';
  const toggle=document.getElementById('bounty-compose-toggle');toggle.hidden=!bounty;toggle.textContent=composing?'返回当前契约':'＋ 发布新契约';toggle.setAttribute('aria-expanded',String(composing));toggle.setAttribute('aria-controls',form.id);
  const history=document.getElementById('domain-bounty-history');history.hidden=!getDomainState().bounties.length;
  const badge=document.getElementById('bounty-modal-status-badge');if(composing)badge.textContent='拟定新契约';
}
toggleBountyPublishForm=function(){
  const form=document.getElementById('bounty-publish-form-box');if(!form)return;
  form.style.display=window.BOUNTY_STATE&&form.style.display!=='none'?'none':'flex';
  if(form.style.display==='none')renderBountyModalAndBillboard();else syncBountyDialogPresentation();
  if(form.style.display!=='none')document.getElementById('bounty-new-title')?.focus({preventScroll:true});
};
const bountyPresentationSelect=selectDomainBounty,bountyPresentationSubmit=submitNewParentBounty;
selectDomainBounty=function(...args){const result=bountyPresentationSelect(...args);document.getElementById('bounty-publish-form-box').style.display='none';syncBountyDialogPresentation();return result;};
submitNewParentBounty=function(...args){const before=getDomainState().bounties.length,result=bountyPresentationSubmit(...args);if(getDomainState().bounties.length>before){document.getElementById('bounty-publish-form-box').style.display='none';syncBountyDialogPresentation();}return result;};
