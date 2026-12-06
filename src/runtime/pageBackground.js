// Every page uses the same fallback; installed scene assets are not user settings.
// Users may pick preset wallpapers OR upload their own image per pavilion (or globally).
const pageBackgroundSettings=getIslandSettings;
getIslandSettings=function(){
  if(!window.USER_PROFILE_STATE||typeof window.USER_PROFILE_STATE!=='object')window.USER_PROFILE_STATE={nickname:'晨曦岛民',avatarEmoji:'👦',checkinRecords:[],violationRecords:[],freezeRecords:[],approvedFreezeDays:[]};
  const settings=pageBackgroundSettings();
  if(!settings.wallpapers||typeof settings.wallpapers!=='object'||Array.isArray(settings.wallpapers))settings.wallpapers={};
  return settings;
};
function isCustomWallpaperEntry(entry){
  return Boolean(entry&&typeof entry==='object'&&entry.type==='image'&&(entry.path||entry.dataUrl));
}
function customWallpaperUrl(entry){
  if(!isCustomWallpaperEntry(entry))return '';
  if(entry.path&&typeof window.__islandAttachmentUrl==='function'){
    const resolved=window.__islandAttachmentUrl(entry.path);
    if(resolved)return resolved;
  }
  return entry.dataUrl||entry.path||'';
}
function resolveWallpaperCss(entry){
  if(isCustomWallpaperEntry(entry)){
    const url=customWallpaperUrl(entry);
    if(url)return {configured:true,key:'custom-image',path:entry.path||'',css:'center / cover no-repeat url('+JSON.stringify(url)+'), #f7f3e8'};
  }
  if(typeof entry==='string'&&typeof WALLPAPER_PRESETS[entry]==='string'){
    return {configured:true,key:entry,path:'',css:WALLPAPER_PRESETS[entry]};
  }
  return {configured:false,key:'default-grid',path:'',css:WALLPAPER_PRESETS.grid};
}
function bgTargetDisplayTitle(id){
  if(id==='all')return '我的小岛 · 全局背景';
  if(typeof BG_TARGET_TITLES!=='undefined'&&BG_TARGET_TITLES[id])return BG_TARGET_TITLES[id];
  const meta=PAVILION_META?.[id];
  if(meta)return (meta.icon||'✨')+' '+meta.name+' · 场馆背景';
  return '我的小岛 · 全局背景';
}
function syncCustomBgTargets(){
  const grid=document.querySelector('#modal-bg-settings .a-my-island-background-settings-grid');if(!grid)return;
  grid.querySelectorAll('[data-bg-custom-target="true"]').forEach(el=>el.remove());
  for(const [id,meta]of Object.entries(PAVILION_META||{})){
    if(!id.startsWith('custom-')||meta.isDeleted)continue;
    if(typeof BG_TARGET_TITLES!=='undefined')BG_TARGET_TITLES[id]=(meta.icon||'✨')+' '+meta.name+' · 场馆背景';
    const btn=document.createElement('button');
    btn.type='button';
    btn.className='a-my-island-background-settings-card';
    btn.dataset.bgTarget=id;
    btn.dataset.bgCustomTarget='true';
    btn.onclick=()=>selectBgTarget(id);
    btn.innerHTML='<span style="font-size:20px;">'+escapeIslandText(meta.icon||'✨')+'</span><span>'+escapeIslandText(meta.name)+'</span>';
    grid.appendChild(btn);
  }
}
const pageBackgroundSelectTarget=selectBgTarget;
selectBgTarget=function(id){
  syncCustomBgTargets();
  if(id==='all'||(typeof BG_TARGET_TITLES!=='undefined'&&BG_TARGET_TITLES[id])||(PAVILION_META?.[id]&&!PAVILION_META[id].isDeleted)){
    selectedBgTarget=id;
  }else{
    selectedBgTarget='all';
  }
  syncBgEditor();
};
function setPageWallpaper(ids,target){
  const entry=resolveWallpaperFor(target),resolved=resolveWallpaperCss(entry);
  for(const id of ids){
    const page=document.getElementById(id);if(!page)continue;
    page.style.setProperty('background',resolved.css,'important');
    page.dataset.islandWallpaper=resolved.key;
    page.dataset.islandWallpaperPath=resolved.path;
  }
}
function applyExecutionWallpaper(){
  const target=evidenceSession?.pavilionId||'all';
  setPageWallpaper(['exec-task-workspace','exec-popup-task-view','exec-popup-project-view'],target);
}
function applyMindmapWallpaper(){
  const project=getDomainState().projects.find(p=>p.id===window.currentTertiaryProjId);
  setPageWallpaper(['tertiary-workspace-view','tertiary-canvas-stage'],project?.pavilion||'all');
}
applyPavilionWallpaper=function(){
  setPageWallpaper(['secondary-workspace-view','ws-specialized-container'],currentWsPavilion||'study');
};
applyIslandWallpaper=function(){
  setPageWallpaper(['island-canvas-stage','gallery-stage-view'],'all');
  applyPavilionWallpaper();applyMindmapWallpaper();applyExecutionWallpaper();
};
async function uploadCustomWallpaper(input){
  const file=input?.files?.[0];if(!file)return false;
  const isImg=/^image\//i.test(file.type)||/\.(png|jpe?g|webp|gif|bmp)$/i.test(file.name||'');
  if(!isImg){showIslandToast('请选择 JPG / PNG / WebP 等图片文件作为背景图');if(input)input.value='';return false;}
  if(file.size>20*1024*1024){showIslandToast('背景图片超过 20 MB，请换一张小一点的图片哦');if(input)input.value='';return false;}
  const target=selectedBgTarget||'all';
  try{
    let entry;
    if(typeof window.__saveIslandAttachment==='function'){
      let uploadFile=file;
      if(!file.type){
        const ext=(String(file.name||'').split('.').pop()||'png').toLowerCase();
        const mimeMap={png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',gif:'image/gif',bmp:'image/bmp'};
        const inferred=mimeMap[ext]||'image/png';
        if(typeof File==='function')uploadFile=new File([file],file.name||('wallpaper.'+ext),{type:inferred});
      }
      const saved=await window.__saveIslandAttachment(uploadFile);
      entry={type:'image',path:saved.path,name:file.name||'自定义背景图',uploadedAt:new Date().toISOString()};
    }else{
      const dataUrl=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result||''));reader.onerror=()=>reject(new Error('读取图片失败'));reader.readAsDataURL(file);});
      entry={type:'image',path:'',dataUrl,name:file.name||'自定义背景图',uploadedAt:new Date().toISOString()};
    }
    const s=getIslandSettings();
    s.wallpapers[target]=entry;
    let switchedToPerPavilion=false;
    if(target!=='all'&&s.bgGlobal){s.bgGlobal=false;switchedToPerPavilion=true;}
    saveIslandSettings();
    applyIslandWallpaper();
    syncBgEditor();
    const targetName=bgTargetDisplayTitle(target).split(' · ')[0];
    showIslandToast(switchedToPerPavilion
      ? '🖼️ 已将《'+entry.name+'》设为「'+targetName+'」背景图，并已切换为分场馆独立背景！'
      : '🖼️ 已将《'+entry.name+'》设为「'+targetName+'」背景图！');
    return entry;
  }catch(error){
    showIslandToast(error?.message||'背景图上传失败，请重试');
    return false;
  }finally{
    if(input)input.value='';
  }
}
function clearCustomWallpaper(){
  const s=getIslandSettings(),target=selectedBgTarget||'all';
  delete s.wallpapers[target];
  saveIslandSettings();
  applyIslandWallpaper();
  syncBgEditor();
  showIslandToast('已清除「'+bgTargetDisplayTitle(target).split(' · ')[0]+'」的自定义背景图');
  return true;
}
const pageBackgroundRestore=restoreBusinessViews,pageBackgroundSection=switchMainSection,pageBackgroundHome=switchHomeGlobalView,pageBackgroundExecution=renderDomainExecution,pageBackgroundEditor=syncBgEditor;
restoreBusinessViews=function(...args){const result=pageBackgroundRestore(...args);applyIslandWallpaper();return result;};
switchMainSection=function(...args){const result=pageBackgroundSection(...args);applyIslandWallpaper();return result;};
switchHomeGlobalView=function(...args){const result=pageBackgroundHome(...args);applyIslandWallpaper();return result;};
renderDomainExecution=function(...args){const result=pageBackgroundExecution(...args);applyExecutionWallpaper();return result;};
syncBgEditor=function(){
  syncCustomBgTargets();
  pageBackgroundEditor();
  const s=getIslandSettings();
  const title=document.getElementById('bg-editor-title');
  if(title)title.textContent=bgTargetDisplayTitle(selectedBgTarget);
  document.querySelectorAll('#modal-bg-settings [data-bg-target]').forEach(btn=>{
    const t=btn.dataset.bgTarget;
    btn.classList.toggle('is-active',t===selectedBgTarget);
    btn.dataset.hasCustomBg=String(isCustomWallpaperEntry(s.wallpapers[t]));
  });
  const hint=document.getElementById('bg-editor-hint');
  if(hint){
    if(selectedBgTarget!=='all'&&s.bgGlobal)hint.textContent='全局背景已开启；所有页面使用全局设置，未设置全局背景时显示网格线（为单场馆上传图片将自动切为独立背景）。';
    else if(selectedBgTarget==='all')hint.textContent='未设置全局背景时默认显示网格线；开启全局背景可统一所有页面。';
    else hint.textContent='未单独设置时沿用全局背景；全局也未设置时显示网格线。';
  }
  const cur=s.wallpapers[selectedBgTarget],preview=document.getElementById('bg-custom-preview'),clearBtn=document.getElementById('bg-custom-clear-btn');
  if(clearBtn)clearBtn.style.display=isCustomWallpaperEntry(cur)?'inline-flex':'none';
  if(preview){
    if(isCustomWallpaperEntry(cur)){
      const url=customWallpaperUrl(cur);
      preview.classList.add('has-image');
      preview.innerHTML='<div class="bg-custom-thumb" style="background-image:url('+escapeIslandText(JSON.stringify(url))+')"></div><div class="bg-custom-meta"><strong>🖼️ 当前自定义背景图</strong><span>'+escapeIslandText(cur.name||cur.path||'已上传图片')+'</span></div>';
    }else{
      preview.classList.remove('has-image');
      preview.textContent='支持 JPG / PNG / WebP，上传后自动保存并应用到当前选中的场馆背景。';
    }
  }
};
