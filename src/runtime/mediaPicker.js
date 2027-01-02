// Separate ordinary media selection from direct camera requests. No simulated uploads.
const mediaJobs=new Set();
const mediaPromises=new Set();
let mediaClosing=false;
function handleNativeMediaFiles(input){
  if(mediaClosing)return Promise.resolve(false);
  return trackMediaJob(processNativeMediaFiles(input));
}
function trackMediaJob(job){
  mediaPromises.add(job);
  job.then(()=>mediaPromises.delete(job),()=>mediaPromises.delete(job));return job;
}
function chooseAndroidRecordMedia(button){
  if(mediaClosing||button.disabled)return Promise.resolve(false);
  const kind=button.dataset.mediaSource==='gallery-video'?'video':'image';
  return trackMediaJob(processNativeMediaFiles(button,kind));
}
async function flushMediaBeforeClose(){
  mediaClosing=true;
  await Promise.allSettled([...mediaPromises,window.__closeCheckinBoardEditor?.()]);
}
function mediaOwner(context){
  if(context==='execution')return evidenceSession?.taskId||'';
  if(context==='bounty')return window.BOUNTY_STATE?.id||'';
  if(context==='journal')return typeof journalEditingDate!=='undefined'&&journalEditingDate?journalEditingDate:window.NOTE_STATE.dateKey||domainDate();
  if(context==='observation')return getDomainState().growth?.draft?.id||'';
  if(context==='achievement')return window.__accidentalUploadToken||'';
  if(context==='manual-achievement')return document.getElementById('manual-achievement-dialog')?.dataset.mediaOwner||'';
  if(context==='resource')return window.currentTertiaryProjId||'';
  if(context==='mail')return typeof familyMailDraft!=='undefined'&&familyMailDraft?.id?familyMailDraft.id:'';
  if(context==='inquiry')return window.__inquiryDraftToken||'';
  if(context==='principle')return typeof principleEditorSession!=='undefined'&&principleEditorSession?(principleEditorSession.id||'new-principle'):'';
  return context;
}
function mediaPickerControls(context,accept='image/*,video/*',disabled=false){
  const owner=mediaOwner(context),busy=mediaJobs.has(context+':'+owner),off=disabled||busy||mediaClosing;
  const input=(source,label,types,capture='')=>'<label class="island-media-source" aria-disabled="'+off+'">'+label+'<input class="island-native-media-input" type="file" accept="'+types+'" '+(capture?'capture="'+capture+'"':'multiple')+' data-media-context="'+context+'" data-media-owner="'+escapeIslandText(owner)+'" data-media-source="'+source+'" aria-label="'+label+'" onchange="handleNativeMediaFiles(this)"'+(off?' disabled':'')+'></label>';
  const album=(source,label)=>'<button type="button" class="island-media-source" data-media-context="'+context+'" data-media-owner="'+escapeIslandText(owner)+'" data-media-source="'+source+'" onclick="chooseAndroidRecordMedia(this)"'+(off?' disabled':'')+'>'+label+'</button>';
  const audioOnly=context==='execution'&&accept==='audio/*';
  const directRec=['journal','observation','achievement','mail','inquiry','principle','bounty'].includes(context);
  const withVoice=directRec||['execution','manual-achievement'].includes(context);
  const gallery=isAndroidAlbumHost()?album('gallery-photo','🖼 从相册选照片')+album('gallery-video','🎞 从相册选视频'):
    input('gallery','🖼 选择照片/视频',accept.replace(',audio/*',''));
  const sources=audioOnly?input('audio','🎵 选择录音','audio/*')+input('recording','🎙 录制音频','audio/*','user'):
    gallery+input('photo','📷 拍摄照片','image/*','environment')+input('video','🎥 拍摄视频','video/*','environment')+
    (withVoice?input('audio','🎙 选择录音','audio/*')+(directRec?input('recording','🎙 录制音频','audio/*','user'):''):'');
  const drawing=!disabled?'<button type="button" class="island-media-source" data-checkin-drawing data-drawing-owner="'+escapeIslandText(owner)+'" onclick="'+escapeIslandText('openCheckinDrawing('+JSON.stringify(context)+',"",this)')+'"'+(off?' disabled':'')+'>✏️ 画图</button>':'';
  return '<div class="island-media-picker" data-picker-context="'+context+'" aria-busy="'+busy+'">'+(accept==='board'?'':sources)+drawing+'<span class="island-media-status" role="status">'+(busy?'正在保存原件…':audioOnly?'原件保存到当前知识库；系统不支持直接录制时，可先录音再选择文件':'原件保存到当前知识库')+'</span></div>';
}
function mediaFileWithType(file){
  return normalizePickedMediaFile(file);
}
function getHighlightDraftMedia(){
  const list=window.__accidentalDomainMediaList;
  return Array.isArray(list)&&list.length?list:window.__accidentalDomainMedia?[window.__accidentalDomainMedia]:[];
}
function renderHighlightDraftMedia(){
  const preview=document.getElementById('achieve-acc-image-preview');if(!preview)return;
  const list=getHighlightDraftMedia();preview.style.display=list.length?'block':'none';
  preview.innerHTML='<p>已保存 '+list.length+' 份原件，按下面的顺序关联到这条高光。</p>'+list.map((m,i)=>'<div class="highlight-draft-item">'+growthAction(m.name,'openDomainMedia('+JSON.stringify(m.id)+')',true)+growthAction('上移','moveHighlightDraftMedia('+JSON.stringify(m.id)+',-1)',true)+growthAction('下移','moveHighlightDraftMedia('+JSON.stringify(m.id)+',1)',true)+growthAction('移出这条记录','removeHighlightDraftMedia('+JSON.stringify(m.id)+')',true)+'</div>').join('');
}
function removeHighlightDraftMedia(id){if(mediaJobs.has('achievement:'+window.__accidentalUploadToken))return false;window.__accidentalDomainMediaList=getHighlightDraftMedia().filter(m=>m.id!==id);window.__accidentalDomainMedia=window.__accidentalDomainMediaList.at(-1)||null;renderHighlightDraftMedia();return true;}
function moveHighlightDraftMedia(id,delta){if(mediaJobs.has('achievement:'+window.__accidentalUploadToken))return false;const list=[...getHighlightDraftMedia()],index=list.findIndex(m=>m.id===id),next=index+delta;if(index<0||next<0||next>=list.length)return false;[list[index],list[next]]=[list[next],list[index]];window.__accidentalDomainMediaList=list;window.__accidentalDomainMedia=list.at(-1)||null;renderHighlightDraftMedia();return true;}
function refreshMediaBusy(context,owner){
  const busy=mediaJobs.has(context+':'+owner),expired=context==='execution'&&evidenceSession?.taskId===owner&&domainTaskExpired({...evidenceSession.task,date:evidenceSession.date});
  document.querySelectorAll('[data-checkin-drawing]').forEach(button=>{
    if(button.dataset.drawingOwner===owner&&button.closest('.island-media-picker')?.dataset.pickerContext===context)
      button.disabled=busy||expired;
  });
  document.querySelectorAll('.island-media-picker [data-media-context]').forEach(control=>{
    if(control.dataset.mediaContext!==context||control.dataset.mediaOwner!==owner)return;
    control.disabled=busy||expired||(context==='execution'&&!!evidenceSession?.saved)||(context==='bounty'&&window.BOUNTY_STATE?.status!=='accepted');
    if(control instanceof HTMLInputElement)control.parentElement.setAttribute('aria-disabled',String(control.disabled));
    const picker=control.closest('.island-media-picker');
    picker.setAttribute('aria-busy',String(busy));
    picker.querySelector('.island-media-status').textContent=busy?'正在读取或保存原件…':expired?'计划日已过期，不能新增打卡物证':'原件保存到当前知识库';
  });
  if(context==='execution'&&evidenceSession?.taskId===owner){
    const submit=document.getElementById('island-real-submit');if(submit)submit.disabled=busy||expired||evidenceSession.saved;
    if(expired)refreshExecutionDateAccess();
  }
  if(context==='bounty'&&window.BOUNTY_STATE?.id===owner){const button=document.getElementById('bounty-action-redeem-btn');if(button)button.disabled=busy||window.BOUNTY_STATE.status!=='accepted';}
  if(context==='achievement'&&window.__accidentalUploadToken===owner){const button=document.querySelector('#register-accidental-achievement-modal [onclick="submitRegisterAccidentalAchievement()"]');if(button)button.disabled=busy;}
  if(context==='manual-achievement'&&mediaOwner(context)===owner){const button=document.querySelector('#manual-achievement-dialog [onclick="submitManualAchievement()"]');if(button)button.disabled=busy;}
}
async function processNativeMediaFiles(control,albumKind){
  const files=Array.from(control.files||[]),context=control.dataset.mediaContext,owner=control.dataset.mediaOwner,key=context+':'+owner;
  if((!albumKind&&!files.length)||mediaJobs.has(key))return false;
  const session=context==='execution'?evidenceSession:null,bounty=context==='bounty'?getDomainState().bounties.find(b=>b.id===owner):null;
  if(context==='execution'&&(!session||session.taskId!==owner||session.saved))return false;
  if(context==='execution'&&!requireExecutionDate({...session.task,date:session.date}))return false;
  if(context==='bounty'&&bounty?.status!=='accepted')return false;
  if(context==='resource'&&window.currentTertiaryProjId!==owner)return false;
  if(context==='achievement'&&window.__accidentalUploadToken!==owner)return false;
  if(context==='manual-achievement'&&(!owner||mediaOwner(context)!==owner))return false;
  if(context==='observation'&&getDomainState().growth?.draft?.id!==owner)return false;
  if(context==='mail'&&(!familyMailDraft||familyMailDraft.id!==owner))return false;
  if(context==='inquiry'&&window.__inquiryDraftToken!==owner)return false;
  if(context==='principle'&&(!principleEditorSession||(principleEditorSession.id||'new-principle')!==owner))return false;
  mediaJobs.add(key);refreshMediaBusy(context,owner);
  const save=async file=>{
    const media=await persistDomainMedia(file);
    storeRecordMedia(context,owner,media,session,bounty);
  };
  try{
    if(albumKind){
      const active=()=>!mediaClosing&&mediaOwner(context)===owner&&(
        context==='execution'?evidenceSession===session&&!session.saved&&!domainTaskExpired({...session.task,date:session.date}):
        context==='bounty'?bounty.status==='accepted':true
      );
      const result=await importFromAndroidAlbum(albumKind,save,{active});
      if(result.skipped&&active())showIslandToast(result.imported?'已保存符合类型的原件，跳过了其他文件。':albumKind==='video'?'没有选到可读取的视频。若相册只显示照片，请更新 Obsidian 应用。':'没有选到可读取的照片，请重新选择。');
      return result.imported>0;
    }
    for(const original of files){
      const file=mediaFileWithType(original),accept=control.accept.split(',');
      if(!accept.some(a=>a.endsWith('/*')?file.type.startsWith(a.slice(0,-1)):file.type===a))throw new Error('请选择此入口支持的照片、视频或录音');
      await save(file);
    }
    return true;
  }catch(error){if(!mediaClosing)showIslandToast(albumKind?error.message:'附件保存失败：'+error.message);return false;}
  finally{if(!albumKind)control.value='';mediaJobs.delete(key);refreshMediaBusy(context,owner);}
}
function storeRecordMedia(context,owner,media,session,bounty){
  if(context==='execution'){
    const active=evidenceSession?.taskId===owner&&!evidenceSession.saved?evidenceSession:session;
    active.media.push(media);
    if(active===evidenceSession){renderDomainEvidence();saveExecutionDraft();}
    else getDomainState().drafts[owner]={...(getDomainState().drafts[owner]||{}),media:[...active.media]};
  }else if(context==='bounty'){
    bounty.evidence=[...(bounty.evidence||[]),media];bounty.evidencePath=media.path;bounty.evidenceName=media.name;bounty.evidenceUploaded=true;
    invalidateBountyVerification(owner);
    if(window.BOUNTY_STATE?.id===owner)renderBountyModalAndBillboard();
  }else if(context==='journal'){
    ensureBusinessDate();const note=window.NOTE_STATE;
    if(note.dateKey===owner)note.mediaList.unshift(media);
    else {note.historyDrafts=note.historyDrafts||{};const entry=growthJournalWorking(owner);note.historyDrafts[owner]={...entry,media:[...(entry.media||[]),media]};}
    if(mediaOwner('journal')===owner)refreshNoteMediaGallery();
  }else if(context==='observation'){
    const draft=getDomainState().growth?.draft;if(draft?.id!==owner)throw new Error('记录草稿已改变，请重新选择附件');
    draft.media=draft.media||[];draft.media.push(media);const gallery=document.getElementById('growth-observation-media');if(gallery)gallery.innerHTML=renderGrowthDraftMedia();
  }else if(context==='achievement'){
    if(window.__accidentalUploadToken!==owner)throw new Error('该高光记录已关闭，请重新选择附件');
    window.__accidentalDomainMediaList=[...getHighlightDraftMedia(),media];window.__accidentalDomainMedia=media;renderHighlightDraftMedia();
  }else if(context==='manual-achievement'){
    if(mediaOwner(context)!==owner)throw new Error('该成就记录已关闭，请重新选择附件');
    manualAchievementMedia.push(media);renderManualAchievementMediaList();
  }else if(context==='resource'){
    if(window.currentTertiaryProjId!==owner)throw new Error('项目已切换，请在目标项目重新选择资料');
    if(!planningWriteAllowed())throw new Error('请返回规划视图插入资料');
    createTertiaryCustomPlanningCard({nodeType:'text',title:'资料 · '+media.name.slice(0,23),cardPayload:media.type==='board'?{resourceMedia:[media]}:undefined,content:attachmentMarkdown(media)});
  }else if(context==='mail'){
    if(!familyMailDraft||familyMailDraft.id!==owner)throw new Error('写信窗口已关闭，请重新选择附件');
    familyMailDraft.media=familyMailDraft.media||[];familyMailDraft.media.push(media);
    if(typeof renderFamilyMailDraftMedia==='function')renderFamilyMailDraftMedia();
  }else if(context==='inquiry'){
    if(window.__inquiryDraftToken!==owner)throw new Error('提问窗口已关闭，请重新选择附件');
    window.__inquiryDraftMedia=[...(window.__inquiryDraftMedia||[]),media];
    if(typeof renderInquiryDraftMedia==='function')renderInquiryDraftMedia();
  }else if(context==='principle'){
    if(!principleEditorSession||(principleEditorSession.id||'new-principle')!==owner)throw new Error('规范编辑窗口已关闭，请重新选择附件');
    principleEditorSession.media=[...(principleEditorSession.media||[]),media];
    if(typeof capturePrincipleDraft==='function')capturePrincipleDraft();
    if(typeof renderPrincipleDraftMedia==='function')renderPrincipleDraftMedia();
  }
  notifyIslandStateChanged();
}
function openMediaSourceDialog(context){
  document.getElementById('island-media-source-dialog')?.remove();
  const dialog=document.createElement('div');dialog.id='island-media-source-dialog';dialog.className='domain-modal';dialog.innerHTML='<div class="note-card-box"><h3>添加资料</h3>'+mediaPickerControls(context)+'<button type="button" onclick="document.getElementById(\'island-media-source-dialog\').remove()">完成 / 关闭</button></div>';
  (document.querySelector('.youth-island-plugin-root')||document.body).append(dialog);
}
uploadBountyEvidence=function(){const input=document.querySelector('#bounty-media-controls :is([data-media-source="gallery"],[data-media-source="gallery-photo"])');if(input&&!input.disabled)input.click();};
createImageEvidencePrompt=function(){if(planningWriteAllowed())openMediaSourceDialog('resource');};
const nativeMediaNoteRenderer=renderNoteSpecializedWorkspace;
renderNoteSpecializedWorkspace=function(){const holder=document.createElement('div');holder.innerHTML=nativeMediaNoteRenderer();const input=holder.querySelector('#note-photo-file-input');if(input)input.parentElement.innerHTML=mediaPickerControls('journal');return holder.innerHTML;};
renderNoteMediaGalleryHtml=function(){return window.NOTE_STATE.mediaList.map(m=>'<div class="note-history-card"><button class="ui-btn" onclick="openDomainMedia('+escapeIslandText(JSON.stringify(m.id))+')">'+escapeIslandText(m.name)+'</button><span>'+escapeIslandText(m.type==='image'?'照片原件':m.duration==null?'视频 / 录音原件':Math.round(m.duration)+'秒')+'</span><button class="ui-btn" onclick="removeNoteMedia('+escapeIslandText(JSON.stringify(m.id))+')">移除</button></div>').join('');};
const nativeMediaAchievementOpen=openRegisterAccidentalAchievementModal;
openRegisterAccidentalAchievementModal=function(){nativeMediaAchievementOpen();window.__accidentalUploadToken=domainId('highlight');window.__accidentalDomainMedia=null;window.__accidentalDomainMediaList=[];const input=document.getElementById('accidental-image-file');if(input){const container=input.parentElement;container.innerHTML=mediaPickerControls('achievement');container.parentElement.querySelector('label').textContent='照片或视频物证';}else{const controls=document.querySelector('#register-accidental-achievement-modal .island-media-picker');if(controls)controls.outerHTML=mediaPickerControls('achievement');}renderHighlightDraftMedia();};
const nativeMediaAchievementClose=closeRegisterAccidentalAchievementModal;
closeRegisterAccidentalAchievementModal=function(){window.__accidentalUploadToken=null;window.__accidentalDomainMedia=null;window.__accidentalDomainMediaList=[];return nativeMediaAchievementClose();};
const mediaSubmitAchievement=submitRegisterAccidentalAchievement;
submitRegisterAccidentalAchievement=function(){if(mediaJobs.has('achievement:'+window.__accidentalUploadToken)){showIslandToast('请等待原件保存完成');return false;}return mediaSubmitAchievement();};
const mediaSubmitExecution=submitRealExecution;
submitRealExecution=function(){if(evidenceSession&&mediaJobs.has('execution:'+evidenceSession.taskId)){showIslandToast('请等待原件保存完成');return false;}return mediaSubmitExecution();};
const mediaRedeemBounty=completeBountyDemo;
completeBountyDemo=function(){if(mediaJobs.has('bounty:'+window.BOUNTY_STATE?.id)){showIslandToast('请等待原件保存完成');return false;}return mediaRedeemBounty();};
