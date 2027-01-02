// Stable page keys share the existing Vault settings map with global and pavilion entries.
const illustratedWallpaperNames={
  today:'蓝顶村庄',week:'海岸步道',month:'四季花园',planning:'河湾沙盘',mindmap:'林间空地',
  execution:'木屋工坊',projects:'岛屿制图室',study:'海边学堂',dojo:'户外练习馆',cognition:'山顶观测站',
  cultivation:'竹林茶庭',treasury:'岛屿储藏室',tree:'灯塔海岬',note:'海边书桌',achieve:'手作展馆',
  mail:'海岛邮局',focus:'静海凉亭',indicators:'观测小站',gallery:'岛屿展廊',whiteboard:'绘画工作室',
  review:'温室观察室',tools:'村口工具站',bounty:'村庄布告站',family:'海岛会客厅',
  yearbook:'画册装订室',weekend:'周末果园',inquiry:'古籍阅览室',modules:'村庄模型工坊'
};
const wallpaperPages=new Map(Object.entries({
  today:'今日待办',week:'周看板',month:'月日历',planning:'规划沙盘',mindmap:'项目脑图',
  projects:'项目列表',timeline:'甘特图',gallery:'打卡页面全览',whiteboard:'画图（全屏）'
}));
const wallpaperPavilions={study:'校史馆',dojo:'武道馆 / 兴趣屋',cognition:'思辨馆',cultivation:'修身阁',treasury:'藏金屋',tree:'行为规范',note:'每日随记',achieve:'成就馆'};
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
    if(url)return {key:'custom-image',path:entry.path||'',css:pictureWallpaperCss('url('+JSON.stringify(url)+')')};
  }
  if(typeof entry==='string'){
    if(Object.hasOwn(WALLPAPER_PRESETS,entry))return {key:entry,path:'',css:WALLPAPER_PRESETS[entry]};
    const scene=entry.startsWith('illustrated-')?entry.slice(12):'';
    if(Object.hasOwn(illustratedWallpaperNames,scene)){
      return {key:entry,path:'',css:pictureWallpaperCss('var(--island-wallpaper-'+scene+')')};
    }
  }
  return null;
}
function pictureWallpaperCss(image){
  return 'center / cover no-repeat '+image+', #f7f3e8';
}
function defaultSceneWallpaper(page){
  return resolveWallpaperCss('illustrated-'+(page==='timeline'?'projects':page));
}
function resolvePageWallpaper(page,pavilion='all'){
  const s=getIslandSettings(),wallpapers=s.wallpapers;
  const grid={key:'default-grid',path:'',css:WALLPAPER_PRESETS.grid};
  if(s.defaultWallpaperSet===true)return defaultSceneWallpaper(page)||grid;
  const override=!s.bgGlobal&&(resolveWallpaperCss(wallpapers['page:'+page])||resolveWallpaperCss(wallpapers[pavilion]));
  return override||resolveWallpaperCss(wallpapers.all)||(s.illustratedWallpapers===true&&defaultSceneWallpaper(page))||grid;
}
function toggleDefaultWallpaperSet(){
  if(wallpaperUploadPending)return;
  const settings=getIslandSettings();
  settings.defaultWallpaperSet=settings.defaultWallpaperSet!==true;
  saveIslandSettings();
  applyIslandWallpaper();
  syncBgEditor();
  showIslandToast(settings.defaultWallpaperSet?'已应用整套默认背景':'已退出整套默认背景，恢复各页面的设置');
}
function toggleIllustratedWallpapers(on){
  getIslandSettings().illustratedWallpapers=!!on;
  saveIslandSettings();
  applyIslandWallpaper();
  syncBgEditor();
}
function wallpaperTargetName(id){
  if(typeof id!=='string')return undefined;
  if(id==='all')return '全局背景';
  if(id==='page:whiteboard'&&!document.querySelector('.youth-island-obsidian-view-root'))return undefined;
  if(id.startsWith('page:'))return wallpaperPages.get(id.slice(5));
  if(Object.hasOwn(wallpaperPavilions,id))return wallpaperPavilions[id];
  return id.startsWith('custom-')&&!PAVILION_META[id]?.isDeleted?PAVILION_META[id]?.name:undefined;
}
function syncWallpaperTargets(select){
  const pavilions=Object.entries(wallpaperPavilions);
  for(const [id,meta] of Object.entries(PAVILION_META)){
    if(id.startsWith('custom-')&&!meta.isDeleted)pavilions.push([id,meta.name]);
  }
  const pages=Array.from(wallpaperPages,([id,name])=>['page:'+id,name]).filter(([id])=>wallpaperTargetName(id));
  const groups=[['全屏页面',pages],['场馆',pavilions]];
  const signature=JSON.stringify(groups);
  if(select.dataset.targetOptions!==signature){
    select.dataset.targetOptions=signature;
    select.replaceChildren(new Option('全局背景','all'));
    for(const [title,entries] of groups){
      const group=document.createElement('optgroup');
      group.label=title;
      group.append(...entries.map(([id,name])=>new Option(name,id)));
      select.append(group);
    }
  }
  if(select.value!==selectedBgTarget)select.value=selectedBgTarget;
}
selectBgTarget=function(id){
  selectedBgTarget=wallpaperTargetName(id)?id:'all';
  syncBgEditor();
};
function setPageWallpaper(ids,page,pavilion,presentation=''){
  const resolved=resolvePageWallpaper(page,pavilion);
  for(const id of ids){
    const page=document.getElementById(id);if(!page)continue;
    // CSS enables the selected wallpaper only while the host is in fullscreen.
    page.style.setProperty('--island-selected-wallpaper',resolved.css);
    page.dataset.islandWallpaper=resolved.key;
    page.dataset.islandWallpaperPath=resolved.path;
    if(presentation&&(resolved.key==='custom-image'||resolved.key.startsWith('illustrated-')))page.dataset.wallpaperPresentation=presentation;
    else delete page.dataset.wallpaperPresentation;
  }
}
function applyMindmapWallpaper(){
  const project=getDomainState().projects.find(p=>p.id===window.currentTertiaryProjId);
  setPageWallpaper(['tertiary-workspace-view'],'mindmap',project?.pavilion,'canvas');
}
applyPavilionWallpaper=function(){
  const target=currentWsPavilion||'study';
  const scene=Object.hasOwn(wallpaperPavilions,target)?target:'projects';
  const projects=currentWsSubView==='gantt'||PAVILION_META[target]?.hasGantt;
  const timeline=document.getElementById('ws-gantt-main-container')?.dataset.projectView==='timeline';
  const workbench=timeline?'timeline':'projects';
  setPageWallpaper(['secondary-workspace-view'],projects?workbench:scene,target,projects?'projects-shell':'workspace-shell');
  setPageWallpaper(['ws-specialized-container'],scene,target,'workspace');
  setPageWallpaper(['ws-gantt-main-container'],workbench,target,'projects');
};
function applyHomeWallpaper(){
  const scene=currentGlobalView==='plan'?'planning':({day:'today',week:'week',month:'month'})[currentExecSubView]||'today';
  const calendar=scene==='week'||scene==='month';
  setPageWallpaper(['island-canvas-stage'],scene,undefined,calendar?'calendar':'canvas');
  const stage=document.getElementById('island-canvas-stage');
  const paper=calendar&&stage?.dataset.wallpaperPresentation==='calendar';
  for(const view of ['week','month'])document.getElementById('exec-subview-'+view)?.classList.toggle('has-calendar-paper',paper);
}
applyIslandWallpaper=function(){
  const root=document.querySelector('.youth-island-obsidian-view-root');
  if(root){
    const board=resolvePageWallpaper('whiteboard');
    root.style.setProperty('--island-fullscreen-board-wallpaper',board.key==='default-grid'?'':board.css);
  }
  applyHomeWallpaper();
  setPageWallpaper(['gallery-stage-view'],'gallery',undefined,'gallery');
  applyPavilionWallpaper();applyMindmapWallpaper();
};
function saveWallpaperChoice(target,entry){
  const settings=getIslandSettings();
  let switchMessage='';
  if(entry===null)delete settings.wallpapers[target];
  else settings.wallpapers[target]=entry;
  if(target!=='all'&&entry!==null){
    if(settings.defaultWallpaperSet) switchMessage='，已切换为按页面设置';
    else if(settings.bgGlobal) switchMessage='，全局覆盖已关闭';
    settings.defaultWallpaperSet=false;
    settings.bgGlobal=false;
  }
  saveIslandSettings();
  applyIslandWallpaper();
  syncBgEditor();
  return switchMessage;
}
applyWallpaper=function(preset){
  if(wallpaperUploadPending)return false;
  if(preset!=='reset'&&(!resolveWallpaperCss(preset)||typeof preset!=='string'))return false;
  const target=selectedBgTarget,reset=preset==='reset';
  const switchMessage=saveWallpaperChoice(target,reset?null:preset);
  showIslandToast(reset?'已恢复「'+wallpaperTargetName(target)+'」默认背景':
    '已更新「'+wallpaperTargetName(target)+'」背景'+switchMessage);
  return true;
};
toggleGlobalBg=function(on){
  const settings=getIslandSettings();
  settings.bgGlobal=!!on;
  if(on)settings.defaultWallpaperSet=false;
  saveIslandSettings();
  applyIslandWallpaper();
  syncBgEditor();
  showIslandToast(on?'已开启全局覆盖':'已开启按页面设置');
};
let wallpaperUploadPending=false;
let wallpaperAlbumPending=false;
async function chooseCustomWallpaper(){
  if(!isAndroidAlbumHost()){
    document.getElementById('bg-custom-image-input')?.click();
    return;
  }
  if(wallpaperAlbumPending||wallpaperUploadPending||mediaClosing)return;
  const target=selectedBgTarget||'all',panel=document.getElementById('modal-bg-settings'),button=document.getElementById('bg-custom-upload-btn');
  wallpaperAlbumPending=true;
  button.disabled=true;
  const active=()=>panel?.isConnected&&panel.style.display!=='none'&&target===selectedBgTarget&&!mediaClosing;
  const job=(async()=>{
    try{
      const result=await importFromAndroidAlbum('image',async file=>{await saveCustomWallpaperFile(file,target);},{maxSize:20*1024*1024,limit:1,active});
      if(!result.imported&&result.skipped&&active())showIslandToast('没有选到可读取的照片，请重新选择。');
    }catch(error){if(active())showIslandToast(error.message);}
    finally{wallpaperAlbumPending=false;if(panel?.isConnected)syncBgEditor();}
  })();
  return trackMediaJob(job);
}
async function uploadCustomWallpaper(input){
  const file=input?.files?.[0];if(!file)return false;
  try{return await saveCustomWallpaperFile(file,selectedBgTarget||'all');}
  finally{input.value='';}
}
async function saveCustomWallpaperFile(file,target){
  if(wallpaperUploadPending)return false;
  const supported={png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',gif:'image/gif',bmp:'image/bmp',avif:'image/avif'};
  const mime=supported[file.name.split('.').at(-1)?.toLowerCase()];
  if(!mime||(file.type&&!Object.values(supported).includes(file.type))){
    showIslandToast('请选择 JPG / PNG / WebP 等图片文件作为背景图');return false;
  }
  if(file.size>20*1024*1024){showIslandToast('背景图片超过 20 MB，请换一张小一点的图片');return false;}
  wallpaperUploadPending=true;
  syncBgEditor();
  try{
    let entry;
    const uploadFile=file.type?file:new File([file],file.name,{type:mime});
    const probeUrl=URL.createObjectURL(uploadFile);
    try{const preview=new Image();preview.src=probeUrl;await preview.decode();}
    catch{throw new Error('无法读取这张图片，请换一张再试。');}
    finally{URL.revokeObjectURL(probeUrl);}
    if(typeof window.__saveIslandAttachment==='function'){
      const saved=await window.__saveIslandAttachment(uploadFile);
      entry={type:'image',path:saved.path,name:file.name||'自定义背景图',uploadedAt:new Date().toISOString()};
    }else{
      const dataUrl=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result||''));reader.onerror=()=>reject(new Error('读取图片失败'));reader.readAsDataURL(uploadFile);});
      entry={type:'image',path:'',dataUrl,name:file.name||'自定义背景图',uploadedAt:new Date().toISOString()};
    }
    const switchMessage=saveWallpaperChoice(target,entry);
    showIslandToast('已将《'+entry.name+'》设为「'+wallpaperTargetName(target)+'」背景'+switchMessage);
    return entry;
  }catch(error){
    showIslandToast(error?.message||'背景图上传失败，请重试');
    return false;
  }finally{
    wallpaperUploadPending=false;
    syncBgEditor();
  }
}
function clearCustomWallpaper(){
  return applyWallpaper('reset');
}
const pageBackgroundRestore=restoreBusinessViews,pageBackgroundSection=switchMainSection,pageBackgroundHome=switchHomeGlobalView,pageBackgroundOpen=openOriginalSettingsPanel;
const pageBackgroundSubview=switchExecSubView;
restoreBusinessViews=function(...args){const result=pageBackgroundRestore(...args);applyIslandWallpaper();return result;};
switchMainSection=function(...args){const result=pageBackgroundSection(...args);applyIslandWallpaper();return result;};
switchHomeGlobalView=function(...args){const result=pageBackgroundHome(...args);applyIslandWallpaper();return result;};
switchExecSubView=function(...args){const result=pageBackgroundSubview(...args);applyHomeWallpaper();return result;};
openOriginalSettingsPanel=function(type){
  if(type==='bg'){
    const panel=document.getElementById('modal-bg-settings');
    const root=document.querySelector('.youth-island-plugin-root')||document.body;
    if(panel&&panel.parentElement!==root)root.append(panel);
  }
  const result=pageBackgroundOpen(type);
  if(type==='bg'&&activeOriginalPanel==='bg')syncBgEditor();
  return result;
};
syncBgEditor=function(){
  const panel=document.getElementById('modal-bg-settings');
  if(!panel)return;
  if(!wallpaperTargetName(selectedBgTarget))selectedBgTarget='all';
  syncWallpaperTargets(document.getElementById('bg-page-target'));
  const s=getIslandSettings();
  const globalToggle=document.getElementById('chk-global-bg');
  globalToggle.checked=!!s.bgGlobal&&s.defaultWallpaperSet!==true;
  const cur=s.wallpapers[selectedBgTarget];
  const setActive=s.defaultWallpaperSet===true, pageTarget=selectedBgTarget!=='all';
  const sceneKey=selectedBgTarget.replace(/^page:/,'');
  const activeScene=setActive&&pageTarget?defaultSceneWallpaper(sceneKey.startsWith('custom-')?'projects':sceneKey):null;
  const displayedChoice=activeScene?.key??cur;
  const defaultSetButton=document.getElementById('bg-default-set');
  defaultSetButton.setAttribute('aria-pressed',String(setActive));
  defaultSetButton.disabled=wallpaperUploadPending;
  defaultSetButton.textContent=setActive?'退出整套默认背景':'使用整套默认背景';
  const hasGlobalOverride=s.bgGlobal&&!!resolveWallpaperCss(s.wallpapers.all);
  const illustratedToggle=document.getElementById('chk-illustrated-wallpapers');
  if(illustratedToggle)illustratedToggle.checked=s.illustratedWallpapers===true;
  const illustratedGallery=document.getElementById('island-wallpaper-gallery');
  if(illustratedGallery&&!illustratedGallery.childElementCount){
    for(const [scene,name] of Object.entries(illustratedWallpaperNames)){
      const item=document.createElement('button');
      item.type='button';
      item.className='island-wallpaper-gallery-item';
      item.dataset.preset='illustrated-'+scene;
      item.onclick=()=>applyWallpaper(item.dataset.preset);
      item.style.setProperty('--island-wallpaper-thumbnail','var(--island-wallpaper-'+scene+')');
      const caption=document.createElement('span');
      caption.textContent=name;
      item.append(caption);
      illustratedGallery.append(item);
    }
  }
  const title=document.getElementById('bg-editor-title');
  if(title)title.textContent=wallpaperTargetName(selectedBgTarget);
  panel.querySelectorAll('[data-preset]').forEach(btn=>{
    const active=btn.dataset.preset===displayedChoice;
    btn.setAttribute('aria-pressed',String(active));
    btn.classList.toggle('active',active);
    btn.disabled=wallpaperUploadPending;
  });
  const hint=document.getElementById('bg-editor-hint');
  if(hint){
    const fallback=s.illustratedWallpapers===true?'未设置壁纸时，显示场景插画。':'未设置壁纸时，主页面显示网格线。';
    if(setActive)hint.textContent=pageTarget?'当前配置为全屏时使用对应的默认插画。另选背景会退出整套模式。':'整套插画只在全屏时显示，弹窗使用原有底色。';
    else if(selectedBgTarget==='all')hint.textContent=(s.bgGlobal?'全局背景覆盖各全屏页面的设置。':'全屏页面未单独配置时沿用全局背景。')+fallback;
    else if(s.bgGlobal)hint.textContent=(hasGlobalOverride?'当前使用全局背景。':'全局覆盖已开启。')+'选择背景会关闭全局覆盖，之前的设置仍然保留。';
    else hint.textContent='恢复默认后，依次沿用所属场馆背景、全局背景和默认主题。';
  }
  const reset=document.getElementById('bg-wallpaper-reset'),upload=document.getElementById('bg-custom-upload-btn');
  reset.disabled=!Object.hasOwn(s.wallpapers,selectedBgTarget)||wallpaperUploadPending;
  upload.disabled=wallpaperUploadPending||wallpaperAlbumPending;
  upload.textContent=wallpaperUploadPending?'正在保存图片…':isAndroidAlbumHost()?'从相册选背景图':'上传背景图';
  const preview=document.getElementById('bg-custom-preview');
  if(preview){
    const configured=activeScene||resolveWallpaperCss(cur);
    const thumb=preview.querySelector('.bg-custom-thumb');
    const description=preview.querySelector('.bg-custom-status');
    preview.classList.toggle('has-image',!!configured);
    thumb.hidden=!configured;
    thumb.style.background=configured?.css||'';
    const option=Array.from(panel.querySelectorAll('[data-preset]')).find(btn=>btn.dataset.preset===displayedChoice);
    const name=!activeScene&&isCustomWallpaperEntry(cur)?(cur.name||'已上传图片'):option?.textContent.trim();
    description.textContent=configured?(activeScene?'套装插画 · ':'当前设置 · ')+(name||'预设背景')+
      (pageTarget&&!setActive&&s.bgGlobal?'（全局覆盖中）':!pageTarget&&setActive?'（已保存）':''):'当前使用默认背景';
  }
};
