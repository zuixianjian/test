// Theme defaults sit below explicit global and pavilion wallpapers.
const illustratedWallpaperNames={
  today:'蓝顶村庄',week:'海岸步道',month:'四季花园',planning:'河湾沙盘',mindmap:'林间空地',
  execution:'木屋工坊',projects:'岛屿制图室',study:'海边学堂',dojo:'户外练习馆',cognition:'山顶观测站',
  cultivation:'竹林茶庭',treasury:'岛屿储藏室',tree:'灯塔海岬',note:'海边书桌',achieve:'手作展馆',
  mail:'海岛邮局',focus:'静海凉亭',indicators:'观测小站',gallery:'岛屿展廊',whiteboard:'绘画工作室',
  review:'温室观察室',tools:'村口工具站',bounty:'村庄布告站',family:'海岛会客厅',
  yearbook:'画册装订室',weekend:'周末果园',inquiry:'古籍阅览室',modules:'村庄模型工坊'
};
const illustratedPavilions=new Set(['study','dojo','cognition','cultivation','treasury','tree','note','achieve']);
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
function resolveWallpaperCss(entry,illustration){
  if(isCustomWallpaperEntry(entry)){
    const url=customWallpaperUrl(entry);
    if(url)return {configured:true,key:'custom-image',path:entry.path||'',css:'center / cover no-repeat url('+JSON.stringify(url)+'), #f7f3e8'};
  }
  if(typeof entry==='string'&&typeof WALLPAPER_PRESETS[entry]==='string'){
    return {configured:true,key:entry,path:'',css:WALLPAPER_PRESETS[entry]};
  }
  if(getIslandSettings().illustratedWallpapers===true&&illustratedWallpaperNames[illustration]){
    return {configured:true,key:'illustrated-'+illustration,path:'',css:illustratedWallpaperCss(illustration)};
  }
  return {configured:false,key:'default-grid',path:'',css:WALLPAPER_PRESETS.grid};
}
function illustratedWallpaperCss(scene){
  return 'linear-gradient(180deg,#fffcf4a8,#fffcf440 50%,#fffcf46b), center / cover no-repeat var(--island-wallpaper-'+scene+'), #f7f3e8';
}
function toggleIllustratedWallpapers(on){
  getIslandSettings().illustratedWallpapers=!!on;
  saveIslandSettings();
  applyIslandWallpaper();
  syncBgEditor();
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
function setPageWallpaper(ids,target,illustration){
  const entry=resolveWallpaperFor(target),resolved=resolveWallpaperCss(entry,illustration);
  for(const id of ids){
    const page=document.getElementById(id);if(!page)continue;
    page.style.setProperty('background',resolved.css,'important');
    page.dataset.islandWallpaper=resolved.key;
    page.dataset.islandWallpaperPath=resolved.path;
  }
}
function applyExecutionWallpaper(){
  const target=evidenceSession?.pavilionId||'all';
  setPageWallpaper(['exec-task-workspace','exec-popup-task-view'],target,'execution');
  setPageWallpaper(['exec-popup-project-view'],target,'mindmap');
}
function applyMindmapWallpaper(){
  const project=getDomainState().projects.find(p=>p.id===window.currentTertiaryProjId);
  setPageWallpaper(['tertiary-workspace-view','tertiary-canvas-stage'],project?.pavilion||'all','mindmap');
}
applyPavilionWallpaper=function(){
  const target=currentWsPavilion||'study';
  const scene=illustratedPavilions.has(target)?target:'projects';
  setPageWallpaper(['secondary-workspace-view','ws-specialized-container'],target,scene);
  setPageWallpaper(['ws-gantt-main-container'],target,'projects');
};
function applyHomeWallpaper(){
  const scene=currentGlobalView==='plan'?'planning':({day:'today',week:'week',month:'month'})[currentExecSubView]||'today';
  setPageWallpaper(['island-canvas-stage'],'all',scene);
}
applyIslandWallpaper=function(){
  const root=document.querySelector('.youth-island-plugin-root')||document.body;
  root.classList.toggle('has-illustrated-wallpapers',getIslandSettings().illustratedWallpapers===true);
  applyHomeWallpaper();
  setPageWallpaper(['gallery-stage-view'],'all','gallery');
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
const pageBackgroundSubview=switchExecSubView;
restoreBusinessViews=function(...args){const result=pageBackgroundRestore(...args);applyIslandWallpaper();return result;};
switchMainSection=function(...args){const result=pageBackgroundSection(...args);applyIslandWallpaper();return result;};
switchHomeGlobalView=function(...args){const result=pageBackgroundHome(...args);applyIslandWallpaper();return result;};
switchExecSubView=function(...args){const result=pageBackgroundSubview(...args);applyHomeWallpaper();return result;};
renderDomainExecution=function(...args){const result=pageBackgroundExecution(...args);applyExecutionWallpaper();return result;};
syncBgEditor=function(){
  syncCustomBgTargets();
  pageBackgroundEditor();
  const s=getIslandSettings();
  const illustratedToggle=document.getElementById('chk-illustrated-wallpapers');
  if(illustratedToggle)illustratedToggle.checked=s.illustratedWallpapers===true;
  const illustratedGallery=document.getElementById('island-wallpaper-gallery');
  if(illustratedGallery&&!illustratedGallery.childElementCount){
    for(const [scene,name] of Object.entries(illustratedWallpaperNames)){
      const item=document.createElement('div');
      item.className='island-wallpaper-gallery-item';
      item.style.setProperty('--island-wallpaper-thumbnail','var(--island-wallpaper-'+scene+')');
      const caption=document.createElement('span');
      caption.textContent=name;
      item.append(caption);
      illustratedGallery.append(item);
    }
  }
  const title=document.getElementById('bg-editor-title');
  if(title)title.textContent=bgTargetDisplayTitle(selectedBgTarget);
  document.querySelectorAll('#modal-bg-settings [data-bg-target]').forEach(btn=>{
    const t=btn.dataset.bgTarget;
    btn.classList.toggle('is-active',t===selectedBgTarget);
    btn.dataset.hasCustomBg=String(isCustomWallpaperEntry(s.wallpapers[t]));
  });
  const hint=document.getElementById('bg-editor-hint');
  if(hint){
    const fallback=s.illustratedWallpapers===true?'启用海岛动画插画后，未设置背景的页面按场景显示插画。':'未设置背景的页面显示网格线。';
    if(selectedBgTarget!=='all'&&s.bgGlobal)hint.textContent='全局背景已开启。为单场馆上传图片会自动切换为独立背景。'+fallback;
    else if(selectedBgTarget==='all')hint.textContent='开启全局背景可统一各主页面。'+fallback;
    else hint.textContent='未单独设置的场馆会沿用全局背景。'+fallback;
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
