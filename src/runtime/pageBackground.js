// Stable page keys share the existing Vault settings map with global and pavilion entries.
const illustratedWallpaperNames={
  today:'蓝顶村庄',week:'海岸步道',month:'四季花园',planning:'河湾沙盘',mindmap:'林间空地',
  execution:'木屋工坊',projects:'岛屿制图室',study:'海边学堂',dojo:'户外练习馆',cognition:'山顶观测站',
  cultivation:'竹林茶庭',treasury:'岛屿储藏室',tree:'灯塔海岬',note:'海边书桌',achieve:'手作展馆',
  mail:'海岛邮局',focus:'静海凉亭',indicators:'观测小站',gallery:'岛屿展廊',whiteboard:'绘画工作室',
  review:'温室观察室',tools:'村口工具站',bounty:'村庄布告站',family:'海岛会客厅',
  yearbook:'画册装订室',weekend:'周末果园',inquiry:'古籍阅览室',modules:'村庄模型工坊'
};
const wallpaperGroups={
  navigation:{title:'首页与工作台',pages:{
    today:'今日待办',week:'周看板',month:'月日历',planning:'规划沙盘',mindmap:'项目脑图',
    'execution-project':'执行关联项目',execution:'执行工位',projects:'项目列表',timeline:'甘特图',
    gallery:'打卡页面全览',modules:'模块管理',tools:'更多工具','project-editor':'项目编辑',
    'node-editor':'节点编辑','node-templates':'节点模板','batch-planning':'批量排期与项目管理'
  }},
  growth:{title:'成长与记录',pages:{
    observation:'记一件事',followup:'观察回访',review:'每周回看',history:'成长记录',record:'原始记录',
    yearbook:'成长记录导出',focus:'专注秒表',whiteboard:'画图',reader:'查看画图',indicators:'指标趋势',
    'indicator-library':'指标库','indicator-review':'指标复盘',inquiry:'古籍寻答',
    'calendar-detail':'日历详情','task-detail':'任务详情','media-preview':'媒体查看','principle-detail':'行为规范详情'
  }},
  family:{title:'亲子与成果',pages:{
    mail:'亲子信箱',compose:'写邮件',family:'家庭公约',weekend:'周末共规划',
    bounty:'悬赏契约',challenges:'亲子挑战','achievement-detail':'成就详情','achievement-editor':'记录成就'
  }}
};
const wallpaperPages=new Map(Object.values(wallpaperGroups).flatMap(group=>Object.entries(group.pages)));
const wallpaperScenes={
  'execution-project':'mindmap',timeline:'projects',observation:'review',followup:'review',
  history:'gallery',record:'gallery',reader:'whiteboard','indicator-library':'indicators',
  'indicator-review':'indicators',compose:'mail',challenges:'bounty','achievement-detail':'achieve',
  'achievement-editor':'achieve','project-editor':'projects','batch-planning':'projects',
  'node-editor':'mindmap','node-templates':'mindmap','calendar-detail':'month','task-detail':'execution',
  'media-preview':'gallery','principle-detail':'tree'
};
const wallpaperDialogs={
  tools:'#child-more-tools .growth-sheet',
  modules:':is(.module-management-dialog .growth-sheet,#add-module-modal .workbench-window,#modal-tertiary-create-module .workbench-window)',
  'project-editor':':is(#add-project-modal .workbench-window,#project-lifecycle-wizard .growth-sheet,#growth-project-end .growth-sheet)',
  'node-editor':'#modal-tertiary-add-node .node-creator-window',
  'node-templates':':is(#node-template-library,#node-template-save-dialog,#node-template-delete) .growth-sheet',
  'batch-planning':':is(#batch-project-dialog,#batch-schedule-dialog) .growth-sheet',
  observation:':is(#growth-observation-dialog,#growth-observation-detail) .growth-sheet',
  followup:'#growth-followup-dialog .growth-sheet',
  review:':is(#growth-week-dialog,#history-week-detail,#growth-week-bridge) .growth-sheet',
  history:'#growth-history-dialog .growth-sheet',
  record:':is(#growth-record-dialog,#project-checkin-records-dialog,#domain-day-records) .growth-sheet',
  yearbook:'#history-export-dialog .growth-sheet',
  focus:':is(#quick-focus-dialog,#independent-focus-record) .growth-sheet',
  whiteboard:':is(.island-embedded-drawing .island-drawing-header,.checkin-drawing-modal .growth-sheet>header)',
  reader:'.checkin-board-reader-modal .growth-sheet>header',
  indicators:'#indicator-trends .growth-sheet',
  'indicator-library':':is(#indicator-library,#indicator-definition) .growth-sheet',
  'indicator-review':'#indicator-review .growth-sheet',
  inquiry:'#inquiry-pool-modal>div',
  'calendar-detail':'#day-inspector-modal>div',
  'task-detail':'#task-detail-inspector-modal>div',
  'media-preview':'#note-media-preview-modal>div',
  'principle-detail':':is(#principle-detail,#principle-editor,#principle-action-history) .growth-sheet',
  mail:'#family-mailbox-dialog .growth-sheet',
  compose:'#family-mail-compose .growth-sheet',
  family:':is(#family-pact-modal>:is(.growth-sheet,.domain-pact-sheet),#domain-family-editor .growth-sheet)',
  weekend:'#weekend-planning-wizard .growth-sheet',
  bounty:'#bounty-modal-backdrop .bounty-dialog-body',
  challenges:'#growth-challenges-dialog .growth-sheet',
  'achievement-detail':'#achievement-detail-modal .portfolio-modal-sheet',
  'achievement-editor':':is(#register-accidental-achievement-modal .portfolio-modal-sheet,#manual-achievement-dialog .growth-sheet)'
};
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
  return resolveWallpaperCss('illustrated-'+(wallpaperScenes[page]||page));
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
  if(id.startsWith('page:'))return wallpaperPages.get(id.slice(5));
  if(Object.hasOwn(wallpaperPavilions,id))return wallpaperPavilions[id];
  return id.startsWith('custom-')&&!PAVILION_META[id]?.isDeleted?PAVILION_META[id]?.name:undefined;
}
function syncWallpaperTargets(select){
  const pavilions=Object.entries(wallpaperPavilions);
  for(const [id,meta] of Object.entries(PAVILION_META)){
    if(id.startsWith('custom-')&&!meta.isDeleted)pavilions.push([id,meta.name]);
  }
  const groups=[...Object.values(wallpaperGroups).map(({title,pages})=>[title,Object.entries(pages).map(([id,name])=>['page:'+id,name])]),['场馆与独立页面',pavilions]];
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
function setPageWallpaper(ids,page,pavilion){
  const resolved=resolvePageWallpaper(page,pavilion);
  for(const id of ids){
    const page=document.getElementById(id);if(!page)continue;
    page.style.setProperty('background',resolved.css,'important');
    page.dataset.islandWallpaper=resolved.key;
    page.dataset.islandWallpaperPath=resolved.path;
    page.toggleAttribute('data-wallpaper-picture',resolved.key==='custom-image'||resolved.key.startsWith('illustrated-'));
  }
}
function applyExecutionWallpaper(){
  const target=evidenceSession?.pavilionId||'all';
  setPageWallpaper(['exec-task-workspace','exec-popup-task-view'],'execution',target);
  setPageWallpaper(['exec-popup-project-view'],'execution-project',target);
}
function applyMindmapWallpaper(){
  const project=getDomainState().projects.find(p=>p.id===window.currentTertiaryProjId);
  setPageWallpaper(['tertiary-workspace-view','tertiary-canvas-stage'],'mindmap',project?.pavilion);
}
applyPavilionWallpaper=function(){
  const target=currentWsPavilion||'study';
  const scene=Object.hasOwn(wallpaperPavilions,target)?target:'projects';
  setPageWallpaper(['secondary-workspace-view','ws-specialized-container'],scene,target);
  const timeline=document.getElementById('ws-gantt-main-container')?.dataset.projectView==='timeline';
  setPageWallpaper(['ws-gantt-main-container'],timeline?'timeline':'projects',target);
};
function applyHomeWallpaper(){
  const scene=currentGlobalView==='plan'?'planning':({day:'today',week:'week',month:'month'})[currentExecSubView]||'today';
  setPageWallpaper(['island-canvas-stage'],scene);
}
applyIslandWallpaper=function(){
  const style=document.getElementById('island-dialog-wallpapers');
  if(style){
    style.textContent=Object.entries(wallpaperDialogs).flatMap(([page,selector])=>{
      const wallpaper=resolvePageWallpaper(page);
      if(wallpaper.key==='default-grid')return [];
      const sheet='.youth-island-plugin-root :is('+selector+')';
      return [sheet+'{background:'+wallpaper.css+'!important;}',
        sheet+' > .growth-sheet-body{margin:8px 12px 12px;border-radius:12px;background-color:var(--island-wallpaper-content-paper);}',
        sheet+' > header > :is(h2,.island-drawing-actions){padding:4px 9px;border-radius:8px;background-color:var(--island-wallpaper-content-paper);}'];
    }).join('\n');
  }
  applyHomeWallpaper();
  setPageWallpaper(['gallery-stage-view'],'gallery');
  applyPavilionWallpaper();applyMindmapWallpaper();applyExecutionWallpaper();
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
async function uploadCustomWallpaper(input){
  const file=input?.files?.[0];if(!file||wallpaperUploadPending)return false;
  const supported={png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',gif:'image/gif',bmp:'image/bmp',avif:'image/avif'};
  const mime=supported[file.name.split('.').at(-1)?.toLowerCase()];
  if(!mime||(file.type&&!Object.values(supported).includes(file.type))){
    showIslandToast('请选择 JPG / PNG / WebP 等图片文件作为背景图');input.value='';return false;
  }
  if(file.size>20*1024*1024){showIslandToast('背景图片超过 20 MB，请换一张小一点的图片');input.value='';return false;}
  const target=selectedBgTarget||'all';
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
    input.value='';
    syncBgEditor();
  }
}
function clearCustomWallpaper(){
  return applyWallpaper('reset');
}
const pageBackgroundRestore=restoreBusinessViews,pageBackgroundSection=switchMainSection,pageBackgroundHome=switchHomeGlobalView,pageBackgroundExecution=renderDomainExecution,pageBackgroundOpen=openOriginalSettingsPanel;
const pageBackgroundSubview=switchExecSubView;
restoreBusinessViews=function(...args){const result=pageBackgroundRestore(...args);applyIslandWallpaper();return result;};
switchMainSection=function(...args){const result=pageBackgroundSection(...args);applyIslandWallpaper();return result;};
switchHomeGlobalView=function(...args){const result=pageBackgroundHome(...args);applyIslandWallpaper();return result;};
switchExecSubView=function(...args){const result=pageBackgroundSubview(...args);applyHomeWallpaper();return result;};
renderDomainExecution=function(...args){const result=pageBackgroundExecution(...args);applyExecutionWallpaper();return result;};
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
    if(setActive)hint.textContent=pageTarget?'当前使用对应的默认插画。另选背景会退出整套模式，恢复默认会清除这个页面之前的设置。':'当前使用整套默认背景。开启全局覆盖可重新统一使用全局背景。';
    else if(selectedBgTarget==='all')hint.textContent=s.bgGlobal?'设置全局背景后，会覆盖单独设置。'+fallback:'页面和场馆可分别设置背景，其余页面沿用全局背景。'+fallback;
    else if(s.bgGlobal)hint.textContent=(hasGlobalOverride?'当前使用全局背景。':'全局覆盖已开启。')+'选择背景会关闭全局覆盖，之前的设置仍然保留。';
    else hint.textContent='恢复默认后，依次沿用所属场馆背景、全局背景和默认主题。';
  }
  const reset=document.getElementById('bg-wallpaper-reset'),upload=document.getElementById('bg-custom-upload-btn');
  reset.disabled=!Object.hasOwn(s.wallpapers,selectedBgTarget)||wallpaperUploadPending;
  upload.disabled=wallpaperUploadPending;
  upload.textContent=wallpaperUploadPending?'正在保存图片…':'上传背景图';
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
