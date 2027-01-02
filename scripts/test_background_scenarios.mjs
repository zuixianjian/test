import fs from 'node:fs';
export default async function({evaluate,send,designMode}){
  const version=JSON.parse(fs.readFileSync('manifest.json','utf8')).version,checks=[];
  const check=(ok,label)=>{if(!ok)throw Error(label);checks.push(label);},pause=()=>new Promise(r=>setTimeout(r,100));
  if(!designMode)await evaluate(`(async()=>{
    document.querySelector('.youth-island-plugin-root').remove();HTMLElement.prototype.empty=function(){this.replaceChildren();};HTMLElement.prototype.createEl=function(tag,o={}){const e=document.createElement(tag);if(o.text)e.textContent=o.text;if(o.cls)e.className=o.cls;for(const[k,v]of Object.entries(o.attr||{}))e.setAttribute(k,v);this.append(e);return e;};HTMLElement.prototype.createDiv=function(o={}){return this.createEl('div',typeof o==='string'?{cls:o}:o);};
    const files=new Map([['.obsidian/plugins/youth-holistic-growth-island/assets/scenes/scene-plaza.png','installed scene'],['.obsidian/plugins/youth-holistic-growth-island/assets/scenes/scene-desk.png','installed scene']]);window.__backgroundFiles=files;
    const adapter={exists:async p=>files.has(p),read:async p=>files.get(p),write:async(p,t)=>files.set(p,t),writeBinary:async(p,b)=>files.set(p,b),remove:async p=>files.delete(p),getResourcePath:p=>'app://vault/'+p},app={vault:{adapter,configDir:'.obsidian',createFolder:async p=>files.set(p,'folder')},workspace:{activeLeaf:null,getLeavesOfType:()=>[leaf],on:()=>()=>{}}};
    const plugin={app,manifest:{id:'youth-holistic-growth-island',version:'${version}'},settings:{vaultRootFolder:'background',autoSyncVaultMarkdown:true,defaultStartupView:'exec',mailRelay:{}}};plugin.vaultStorage=new Harness.VaultStorageAdapter(app,()=>plugin.settings);
    const leaf={app};window.__backgroundPlugin=plugin;window.__backgroundLeaf=leaf;leaf.view=new Harness.YouthIslandView(leaf,plugin);app.workspace.activeLeaf=leaf;await leaf.view.onOpen();
    window.__reopenBackground=async()=>{await leaf.view.onClose();leaf.view.releaseTestComponent();leaf.view=new Harness.YouthIslandView(leaf,plugin);await leaf.view.onOpen();};
  })()`);
  const setFullscreen=async full=>evaluate(designMode
    ? `(()=>{if(document.getElementById('ipad-wrapper').classList.contains('in-frame-mode')===${full})window.toggleTabletFrameMode()})()`
    : `document.body.classList.toggle('youth-island-tablet-fullscreen',${full})`);
  await setFullscreen(true);
  await evaluate(`(()=>{const s=window.getIslandSettings();s.wallpapers={};s.bgGlobal=true;const state=window.getDomainState(),today=window.domainDate(),p={id:'background-project',pavilion:'study',title:'网格背景验证',category:'学业攻坚',startDate:today,endDate:today,completedDays:[]},node=window.domainNode({id:'background-node',nodeType:'drill',title:'执行背景验证',plannedMinutes:0,evidenceType:'none',description:'尺寸和对比度验证'},p);state.projects.push(p);state.nodesByProject[p.id]=[node];window.PROJECT_CANVAS_STORE[p.id]={nodes:[node],edges:[]};PAVILION_META['custom-background']={name:'自定义背景验证',cat:'custom-background',hasGantt:true,hasTertiary:true};window.restoreBusinessViews();})()`);
  const grid=selector=>evaluate(`(()=>{const e=document.querySelector(${JSON.stringify(selector)}),s=getComputedStyle(e);return s.backgroundImage.includes('linear-gradient')&&s.backgroundImage.includes('90deg')&&!s.backgroundImage.includes('url(')&&s.backgroundSize.startsWith('16px 16px')&&s.backgroundColor==='rgb(247, 243, 232)';})()`);
  const solid=selector=>evaluate(`getComputedStyle(document.querySelector(${JSON.stringify(selector)})).backgroundImage==='none'`);
  const mindmapWallpaper='#tertiary-workspace-view';
  const continuousMindmap=(picture=false)=>evaluate(`(()=>{
    const workspace=document.getElementById('tertiary-workspace-view'),toolbar=document.getElementById('tertiary-unified-topbar'),stage=document.getElementById('tertiary-canvas-stage');
    const area=workspace.getBoundingClientRect(),bar=toolbar.getBoundingClientRect(),canvas=stage.getBoundingClientRect();
    const image=getComputedStyle(workspace),surface=getComputedStyle(stage),controls=getComputedStyle(toolbar);
    const gap=document.elementFromPoint(area.left+area.width/2,(bar.bottom+canvas.top)/2);
    return workspace.hasAttribute('data-island-wallpaper')&&!stage.hasAttribute('data-island-wallpaper')&&gap===workspace&&
      area.height>0&&canvas.top>bar.bottom&&Math.abs(area.bottom-canvas.bottom)<1&&
      surface.backgroundImage==='none'&&surface.backgroundColor==='rgba(0, 0, 0, 0)'&&controls.backgroundImage==='none'&&
      (!${picture}||image.backgroundSize.startsWith('cover')&&image.backgroundRepeat.startsWith('no-repeat')&&controls.backgroundColor.startsWith('rgba('));
  })()`);
  const paper=selector=>evaluate(`(()=>{const el=document.querySelector(${JSON.stringify(selector)});return !!el?.getClientRects().length&&getComputedStyle(el).backgroundColor==='rgb(251, 247, 236)'&&getComputedStyle(el).backgroundImage==='none';})()`);
  for(const mode of ['day','week','month']){await evaluate(`window.switchMainSection('island');window.switchHomeGlobalView('exec');window.switchExecSubView('${mode}')`);check(await grid('#island-canvas-stage'),'unset '+mode+' execution page uses the default line grid');}
  await evaluate(`window.switchHomeGlobalView('plan')`);check(await grid('#island-canvas-stage'),'unset planning page uses the default line grid');
  for(const key of ['study','dojo','cognition','cultivation','treasury','tree','note','achieve','custom-background']){await evaluate(`window.enterSecondaryWorkspace('${key}','gantt')`);await pause();check(await grid('#secondary-workspace-view')&&await grid('#ws-specialized-container'),'unset '+key+' workspace falls back to the same grid');}
  await evaluate(`window.enterTertiaryWorkspace('background-project')`);check(await grid(mindmapWallpaper)&&await continuousMindmap(),'one default grid covers the mindmap including the space below the toolbar');
  await evaluate(`window.openDomainTask('background-node@'+window.domainDate())`);check(await solid('#exec-task-workspace')&&await solid('#exec-popup-task-view')&&await solid('#exec-popup-project-view'),'the inset task workspace and associated project use their original paper surfaces');
  check(await grid('#gallery-stage-view'),'component reference page also has a default grid');
  if(!designMode)check(await evaluate(`getComputedStyle(window.__backgroundLeaf.view.contentEl).getPropertyValue('--island-scene-plaza').includes('scene-plaza.png')`),'installed scene assets do not override an unset wallpaper');
  await evaluate(`window.selectBgTarget('all');window.applyWallpaper('white')`);
  check(await evaluate(`getComputedStyle(document.getElementById('island-canvas-stage')).backgroundColor==='rgb(255, 255, 255)'&&getComputedStyle(document.querySelector(${JSON.stringify(mindmapWallpaper)})).backgroundColor==='rgb(255, 255, 255)'`),'explicit global wallpaper replaces the fallback on fullscreen pages');
  await evaluate(`window.toggleGlobalBg(false);window.selectBgTarget('study');window.applyWallpaper('black');window.enterTertiaryWorkspace('background-project')`);
  check(await evaluate(`getComputedStyle(document.querySelector(${JSON.stringify(mindmapWallpaper)})).backgroundColor==='rgb(18, 18, 18)'`),'mindmap uses the actual project pavilion wallpaper');
  await evaluate(`window.openDomainTask('background-node@'+window.domainDate())`);
  check(await solid('#exec-popup-task-view'),'the inset execution form ignores the pavilion wallpaper');
  await evaluate(`window.closeExecCardPopupView();window.enterSecondaryWorkspace('dojo','gantt')`);await pause();
  check(await evaluate(`getComputedStyle(document.getElementById('secondary-workspace-view')).backgroundColor==='rgb(255, 255, 255)'`),'unconfigured pavilion retains an explicitly configured global fallback');
  await evaluate(`window.selectBgTarget('study');window.applyWallpaper('reset');window.enterSecondaryWorkspace('study','gantt')`);await pause();
  check(await evaluate(`getComputedStyle(document.getElementById('secondary-workspace-view')).backgroundColor==='rgb(255, 255, 255)'`),'resetting an independent wallpaper retains the configured global setting');
  await evaluate(`window.selectBgTarget('all');window.applyWallpaper('reset')`);check(await grid('#secondary-workspace-view'),'resetting the last configured wallpaper restores the default grid');
  await evaluate(`window.selectBgTarget('all');window.applyWallpaper('white');window.toggleGlobalBg(true);window.notifyIslandStateChanged()`);
  const reopen=async()=>{
    if(!designMode){await evaluate(`window.__reopenBackground()`);return;}
    await new Promise(r=>setTimeout(r,500));await send('Page.reload');await pause();
    for(let i=0;i<60;i++){
      if(await evaluate(`window.__YOUTH_ISLAND_DESIGN_READY__===true`)){await setFullscreen(true);return;}
      await pause();
    }
    throw Error('Design reload timed out');
  };
  await reopen();check(await evaluate(`window.getIslandSettings().wallpapers.all==='white'&&getComputedStyle(document.getElementById('island-canvas-stage')).backgroundColor==='rgb(255, 255, 255)'`),'saved wallpaper is applied after actual Vault or IndexedDB hydration');
  await evaluate(`window.selectBgTarget('all');window.applyWallpaper('reset');window.notifyIslandStateChanged()`);await reopen();check(await grid('#island-canvas-stage'),'saved reset still restores a grid after reopening');
  await evaluate(`window.getIslandSettings().wallpapers.all='unknown-old-preset';window.applyIslandWallpaper()`);check(await grid('#island-canvas-stage'),'unrecognized legacy wallpaper cannot reveal an implicit scene image');
  await evaluate(`window.getIslandSettings().wallpapers=null;window.applyIslandWallpaper()`);check(await grid('#island-canvas-stage'),'legacy settings without a wallpaper map also fall back to a grid');
  await evaluate(`window.selectBgTarget('all');window.applyWallpaper('reset');window.openOriginalSettingsPanel('bg')`);check(await evaluate(`document.getElementById('bg-editor-hint').textContent.includes('网格线')`),'background settings explain the real default grid behavior');
  const uploadWallpaper=name=>evaluate(`(async()=>{
    const bytes=Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a1ioAAAAASUVORK5CYII='),c=>c.charCodeAt(0));
    const transfer=new DataTransfer();transfer.items.add(new File([bytes],${JSON.stringify(name)},{type:'image/png'}));
    const input=document.getElementById('bg-custom-image-input');input.files=transfer.files;
    return !!await window.uploadCustomWallpaper(input);
  })()`);
  // Custom uploaded background image for a specific pavilion
  await evaluate(`window.selectBgTarget('study')`);
  check(await uploadWallpaper('study-bg.png'),'a real PNG can be set through the native wallpaper input');
  await evaluate(`window.enterSecondaryWorkspace('study','gantt')`);
  await pause();
  check(await evaluate(`(()=>{const s=window.getIslandSettings(),el=document.getElementById('secondary-workspace-view');return !s.bgGlobal&&s.wallpapers.study?.type==='image'&&el.dataset.islandWallpaper==='custom-image'&&getComputedStyle(el).backgroundImage.includes('url(')&&document.getElementById('bg-custom-preview').textContent.includes('study-bg.png');})()`),'uploaded custom background image applies to the selected pavilion and auto-enables per-pavilion mode');
  await evaluate(`window.enterTertiaryWorkspace('background-project')`);
  check(await evaluate(`(()=>{const workspace=document.querySelector(${JSON.stringify(mindmapWallpaper)});return workspace.dataset.islandWallpaper==='custom-image'&&getComputedStyle(workspace).backgroundImage.includes('url(')})()`)&&await continuousMindmap(true),'the uploaded pavilion image runs through the toolbar gap and the transparent canvas');
  await evaluate(`window.enterSecondaryWorkspace('dojo','gantt')`);await pause();
  check(await grid('#secondary-workspace-view'),'other pavilions without a custom image remain on the default fallback');
  await evaluate(`window.notifyIslandStateChanged()`);await reopen();
  await evaluate(`window.enterSecondaryWorkspace('study','gantt')`);await pause();
  check(await evaluate(`window.getIslandSettings().wallpapers.study?.type==='image'&&document.getElementById('secondary-workspace-view').dataset.islandWallpaper==='custom-image'`),'uploaded custom pavilion background survives full reopen and hydration');
  await evaluate(`window.selectBgTarget('study');window.clearCustomWallpaper();window.closeOriginalSettingsPanel();window.switchMainSection('island');window.switchHomeGlobalView('plan');window.fitHomeCanvasView()`);
  await evaluate(`window.selectBgTarget('all');window.applyWallpaper('reset');window.openOriginalSettingsPanel('bg');const toggle=document.getElementById('chk-illustrated-wallpapers');toggle.checked=true;toggle.dispatchEvent(new Event('change',{bubbles:true}));`);
  const illustration=async (selector,key)=>evaluate(`(()=>{const element=document.querySelector(${JSON.stringify(selector)}),style=getComputedStyle(element);return element.dataset.islandWallpaper==='illustrated-${key}'&&style.backgroundImage.includes(${JSON.stringify(designMode?'assets/wallpapers/'+key+'.webp':'data:image/webp;base64,')});})()`);
  const readable=async(selector,backing=selector)=>evaluate(`(()=>{
    const element=document.querySelector(${JSON.stringify(selector)}),panel=document.querySelector(${JSON.stringify(backing)});
    if(!element||!panel)return false;
    const ink=getComputedStyle(element).color,paper=getComputedStyle(panel).backgroundColor;
    const light=color=>color.match(/[0-9.]+/g).slice(0,3).map(Number).map(c=>c/255).map(c=>c<0.04045?c/12.92:((c+0.055)/1.055)**2.4)
      .reduce((sum,value,i)=>sum+value*[0.2126,0.7152,0.0722][i],0);
    const pair=[light(ink),light(paper)].sort((a,b)=>b-a);
    return paper.startsWith('rgb(')&&(pair[0]+0.05)/(pair[1]+0.05)>=4.5;
  })()`);
  check(await illustration('#island-canvas-stage','planning'),'the scene selector enables the matching island map illustration using the packaged image');
  check(await evaluate(`(async()=>{
    const items=[...document.querySelectorAll('#island-wallpaper-gallery .island-wallpaper-gallery-item')];
    const urls=items.map(item=>getComputedStyle(item).backgroundImage.match(/url\\("(.*)"\\)/)?.[1]);
    if(items.length!==28||new Set(urls).size!==28||urls.some(url=>!url))return false;
    return (await Promise.all(urls.map(async url=>{const image=new Image();image.src=url;try{await image.decode();return image.naturalWidth>0;}catch{return false;}}))).every(Boolean);
  })()`),'all 28 distinct pastoral images are previewable and load from the installed or standalone assets');
  await evaluate(`window.closeOriginalSettingsPanel();window.switchHomeGlobalView('exec');`);
  for(const [mode,key] of [['day','today'],['week','week'],['month','month']]){
    await evaluate(`window.switchExecSubView('${mode}')`);
    check(await illustration('#island-canvas-stage',key),'the '+mode+' home view has its own image');
    if(mode!=='day')check(await evaluate(`getComputedStyle(document.getElementById('exec-subview-${mode}'),'::before').backgroundColor==='rgb(251, 247, 236)'`),
      'the '+mode+' content and grid share one opaque paper surface');
  }
  check(await readable('.child-home-hint')&&await readable('#exec-carousel-dots .pagination-dot-pill.active .dot-text','#exec-carousel-dots .pagination-dot-pill.active'),'home hint and active pagination label have solid backing and at least 4.5:1 contrast');
  check(await readable('.week-col-empty','.week-board-col:not(.today)')&&await readable('.month-day-cell.other-month .month-date-num','.month-day-cell.other-month'),'week empty labels and out-of-month dates clear 4.5:1 contrast');
  for(const key of ['study','dojo','cognition','cultivation','treasury','tree','note','achieve']){
    await evaluate(`window.enterSecondaryWorkspace('${key}','gantt')`);
    await pause();
    const projectPavilion=['study','dojo','cognition','cultivation'].includes(key);
    check(projectPavilion
      ? await illustration('#secondary-workspace-view','projects')&&await paper('#ws-gantt-main-container')
      : await illustration('#ws-specialized-container',key)&&await paper('#ws-specialized-container > :only-child'),
      'the '+key+' workspace has a single illustrated surround and a continuous paper surface');
  }
  await evaluate(`window.enterSecondaryWorkspace('study','gantt')`);
  await pause();
  const listPaper=await paper('#ws-gantt-body-wrapper')&&await paper('#gantt-table-col');
  await evaluate(`window.setProjectWorkspaceView('timeline')`);
  check(await illustration('#secondary-workspace-view','projects')&&listPaper&&await paper('#gantt-timeline-col'),'project list and timeline share the paper workspace, with illustration in the surrounding margin');
  check(await readable('.project-row-title p','.gantt-project-row')&&await readable('.project-row-status small','.gantt-project-row'),'project descriptions and status detail have solid backing and at least 4.5:1 contrast');
  await evaluate(`window.enterTertiaryWorkspace('background-project')`);
  check(await illustration(mindmapWallpaper,'mindmap'),'the mindmap uses its own full-page illustrated backdrop');
  for(const [width,height] of [[1024,640],[768,1024]]){
    await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});await pause();
    check(await continuousMindmap(true),'one illustration continuously fills the mindmap at '+width+'×'+height);
  }
  await send('Emulation.clearDeviceMetricsOverride');await pause();
  check(await readable('#background-node .node-card-status','#background-node')&&await readable('#background-node .node-card-subtitle','#background-node'),'mindmap card metadata remains readable over the wallpaper');
  await evaluate(`window.openDomainTask('background-node@'+window.domainDate())`);
  check(await solid('#exec-popup-task-view')&&await solid('#exec-popup-project-view'),'check-in and its associated project stay image-free with the illustration theme on');
  await evaluate(`window.closeExecCardPopupView();window.openFamilyMailbox();`);
  const paperDialog=selector=>evaluate(`(()=>{
    const sheet=document.querySelector(${JSON.stringify(selector)});
    return !!sheet?.getClientRects().length&&getComputedStyle(sheet).backgroundImage==='none'&&getComputedStyle(sheet).backgroundColor==='rgb(255, 253, 242)';
  })()`);
  check(await paperDialog('#family-mailbox-dialog .growth-sheet'),'the family mailbox stays on paper with automatic illustrations on');
  await evaluate(`window.closeGrowthDialog('family-mailbox-dialog');window.openIndependentFocusTimer();`);
  check(await paperDialog('#quick-focus-dialog .growth-sheet'),'the focus timer keeps its paper surface with automatic illustrations on');
  await evaluate(`window.closeGrowthDialog('quick-focus-dialog');window.openGrowthObservation('self');`);
  check(await paperDialog('#growth-observation-dialog .growth-sheet'),'the quick observation form keeps its paper surface with automatic illustrations on');
  await evaluate(`window.closeGrowthDialog('growth-observation-dialog');window.openFamilyPactModal();`);
  check(await paperDialog('#family-pact-modal .growth-sheet'),'family agreements stay on paper with automatic illustrations on');
  await evaluate(`window.closeFamilyPactModal();window.openWeekendPlanningWizard();`);
  check(await paperDialog('#weekend-planning-wizard .growth-sheet'),'the weekend planner stays on paper with automatic illustrations on');
  await evaluate(`window.closeGrowthDialog('weekend-planning-wizard');window.selectBgTarget('all');window.applyWallpaper('grid');`);
  check(await grid('#island-canvas-stage'),'an explicit grid overrides the illustrated theme');
  await evaluate(`window.applyWallpaper('reset');window.notifyIslandStateChanged();`);
  await reopen();
  await evaluate(`window.switchMainSection('island');window.switchHomeGlobalView('plan');`);
  check(await illustration('#island-canvas-stage','planning'),'the illustrated theme persists across an actual reload');
  await evaluate(`window.toggleIllustratedWallpapers(false)`);
  check(await grid('#island-canvas-stage'),'turning the theme off restores the unconfigured grid');
  await evaluate(`window.openOriginalSettingsPanel('bg');window.selectBgTarget('all');`);
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:740,deviceScaleFactor:1,mobile:false});
  await pause();await pause();await pause();
  check(await evaluate(`(()=>{
    const panel=document.getElementById('modal-bg-settings'),box=panel.getBoundingClientRect(),close=panel.querySelector('.a-my-island-background-settings-close').getBoundingClientRect();
    return box.left>=0&&box.right<=innerWidth&&box.top>=0&&box.bottom<=innerHeight&&close.right<=innerWidth;
  })()`),'the background dialog and close button fit a narrow phone viewport');
  await send('Emulation.clearDeviceMetricsOverride');
  check(await evaluate(`(()=>{
    const select=document.getElementById('bg-page-target');
    const values=new Set([...select.options].map(option=>option.value));
    return select.querySelectorAll('optgroup').length===2&&
      ['all','study','page:today','page:week','page:planning','page:mindmap','page:projects','page:timeline','page:gallery'].every(key=>values.has(key))&&
      values.has('page:whiteboard')===${!designMode}&&
      ['page:execution','page:execution-project','page:mail','page:reader','page:indicators','page:record','page:bounty','page:tools','page:focus','page:node-editor'].every(key=>!values.has(key));
  })()`),'the settings picker lists only fullscreen pages and pavilions');
  await evaluate(`document.querySelector('[data-select-id="bg-page-target"] .island-select-trigger').click();[...document.querySelectorAll('#island-select-popup [role=option]')].find(button=>button.textContent.trim()==='今日待办').click();`);
  check(await evaluate(`document.getElementById('bg-editor-title').textContent==='今日待办'`),'the page picker updates the editor from its actual menu');
  const chooseArt=key=>evaluate(`document.querySelector('#island-wallpaper-gallery [data-preset="illustrated-${key}"]').click()`);
  await evaluate(`window.toggleGlobalBg(true)`);
  await chooseArt('dojo');
  check(await evaluate(`document.querySelector('#island-wallpaper-gallery [data-preset="illustrated-dojo"]').getAttribute('aria-pressed')==='true'&&window.getIslandSettings().wallpapers['page:today']==='illustrated-dojo'&&!window.getIslandSettings().bgGlobal`),'choosing a gallery tile stores and highlights the page choice and disables global override');
  await evaluate(`window.selectBgTarget('page:week');`);
  check(await uploadWallpaper('week-bg.png'),'a page can use its own uploaded PNG');
  const wallpaperKey=selector=>evaluate(`document.querySelector(${JSON.stringify(selector)}).dataset.islandWallpaper`);
  await evaluate(`window.switchMainSection('island');window.switchHomeGlobalView('exec');window.switchExecSubView('day');`);
  check(await wallpaperKey('#island-canvas-stage')==='illustrated-dojo','today uses the explicitly selected art with automatic illustrations disabled');
  await evaluate(`window.switchExecSubView('week');`);
  check(await wallpaperKey('#island-canvas-stage')==='custom-image','week uses its own uploaded artwork on the shared homepage surface');
  await setFullscreen(false);
  check(await solid('#island-canvas-stage')&&await evaluate(`window.getIslandSettings().wallpapers['page:week'].name==='week-bg.png'`),'leaving fullscreen hides the uploaded image and keeps its setting');
  await setFullscreen(true);
  check(!await solid('#island-canvas-stage'),'returning to fullscreen makes the selected background visible again');
  await evaluate(`window.switchExecSubView('month');`);
  check(await grid('#island-canvas-stage'),'month stays on its own default');
  await evaluate(`window.selectBgTarget('page:mindmap');window.applyWallpaper('illustrated-planning');window.getIslandSettings().wallpapers['page:execution-project']='illustrated-month';window.openDomainTask('background-node@'+window.domainDate());`);
  check(await solid('#exec-popup-project-view'),'previously saved inset project wallpapers are ignored');
  await evaluate(`window.closeExecCardPopupView();window.enterTertiaryWorkspace('background-project');`);
  check(await wallpaperKey(mindmapWallpaper)==='illustrated-planning','the project mindmap has its own background');
  await evaluate(`window.selectBgTarget('page:projects');window.applyWallpaper('illustrated-study');window.selectBgTarget('page:timeline');window.applyWallpaper('illustrated-focus');window.enterSecondaryWorkspace('study','gantt');window.setProjectWorkspaceView('list');`);
  check(await wallpaperKey('#ws-gantt-main-container')==='illustrated-study','the project list uses its saved background');
  await evaluate(`window.setProjectWorkspaceView('timeline');`);
  check(await wallpaperKey('#ws-gantt-main-container')==='illustrated-focus','switching to the timeline applies its separate background');
  await evaluate(`window.getIslandSettings().wallpapers['page:mail']='illustrated-tree';window.selectBgTarget('page:today');window.openFamilyMailbox();`);
  check(await paperDialog('#family-mailbox-dialog .growth-sheet'),'a legacy mailbox setting no longer colors the inset dialog');
  await evaluate(`window.selectBgTarget('all');window.applyWallpaper('illustrated-cognition');window.toggleGlobalBg(true);`);
  check(await paperDialog('#family-mailbox-dialog .growth-sheet')&&await wallpaperKey('#island-canvas-stage')==='illustrated-cognition','the global image updates the homepage without changing the mailbox dialog');
  await evaluate(`window.toggleGlobalBg(false);`);
  await evaluate(`window.switchMainSection('island');window.switchHomeGlobalView('exec');window.switchExecSubView('day');`);
  check(await illustration('#island-canvas-stage','dojo'),'turning global override off restores the fullscreen page preference');
  await evaluate(`window.selectBgTarget('page:today');document.getElementById('bg-wallpaper-reset').click();`);
  check(await illustration('#island-canvas-stage','cognition')&&await evaluate(`!Object.hasOwn(window.getIslandSettings().wallpapers,'page:today')`),'restore default deletes only the fullscreen page override and inherits global');
  await evaluate(`window.applyWallpaper('illustrated-dojo')`);
  await evaluate(`window.closeGrowthDialog('family-mailbox-dialog');window.getIslandSettings().wallpapers['page:focus']='illustrated-week';window.openIndependentFocusTimer();`);
  check(await paperDialog('#quick-focus-dialog .growth-sheet'),'a previously saved compact-dialog image and the global image cannot replace its paper surface');
  await evaluate(`window.closeGrowthDialog('quick-focus-dialog');window.selectBgTarget('page:week');`);
  const invalid=await evaluate(`(async()=>{const input={files:[new File(['bad file'],'bad.png',{type:'image/png'})],value:'bad.png'};return await window.uploadCustomWallpaper(input);})()`);
  check(invalid===false&&await evaluate(`window.getIslandSettings().wallpapers['page:week'].name==='week-bg.png'`),'an invalid image leaves the old wallpaper intact');
  await reopen();
  await evaluate(`window.switchMainSection('island');window.switchHomeGlobalView('exec');window.switchExecSubView('week');`);
  check(await wallpaperKey('#island-canvas-stage')==='custom-image'&&await evaluate(`window.getIslandSettings().wallpapers['page:today']==='illustrated-dojo'&&window.getIslandSettings().wallpapers.all==='illustrated-cognition'`),'page images and the global image survive a full reload');
  await evaluate(`window.selectBgTarget('all');window.applyWallpaper('reset');window.selectBgTarget('page:week');window.applyWallpaper('reset');window.selectBgTarget('page:today');window.applyWallpaper('reset');`);
  check(await grid('#island-canvas-stage'),'removing the last override returns the page to grid');
  await evaluate(`window.selectBgTarget('all');window.applyWallpaper('white');window.selectBgTarget('study');window.applyWallpaper('black');window.selectBgTarget('page:week');window.applyWallpaper('illustrated-focus');window.toggleGlobalBg(true);window.openOriginalSettingsPanel('bg');document.getElementById('bg-default-set').click();`);
  check(await illustration('#island-canvas-stage','week')&&await evaluate(`(()=>{
    const button=document.getElementById('bg-default-set'),preview=document.getElementById('bg-custom-preview');
    return button.getAttribute('aria-pressed')==='true'&&!document.getElementById('chk-global-bg').checked&&
      document.querySelector('[data-preset="illustrated-week"]').getAttribute('aria-pressed')==='true'&&preview.textContent.includes('海岸步道');
  })()`),'the default-set button applies the page scene even with a saved global and page preference, and shows that scene in the editor');
  for(const [mode,key] of [['day','today'],['week','week'],['month','month']]){
    await evaluate(`window.switchExecSubView('${mode}')`);
    check(await illustration('#island-canvas-stage',key),'the default set applies its own scene on '+mode+' execution');
  }
  check(await evaluate(`['#exec-subview-week','#exec-subview-month','#month-calendar-grid'].every(selector=>{
    const style=getComputedStyle(document.querySelector(selector));
    return style.backgroundColor==='rgba(0, 0, 0, 0)'&&style.backdropFilter==='none';
  })`),'the week board and calendar expose their wallpaper between readable columns and date cells');
  await evaluate(`window.switchHomeGlobalView('plan')`);
  check(await illustration('#island-canvas-stage','planning')&&await evaluate(`!getComputedStyle(document.getElementById('island-canvas-stage')).backgroundImage.includes('linear-gradient(')`),'planning shows its image in original colors without a wall-to-wall gradient');
  await evaluate(`window.enterSecondaryWorkspace('study','gantt');window.setProjectWorkspaceView('timeline')`);
  check(await illustration('#secondary-workspace-view','projects')&&await paper('#ws-gantt-main-container'),'the default set shows the timeline scene around one paper workbench despite the pavilion override');
  await evaluate(`window.enterTertiaryWorkspace('background-project')`);
  check(await illustration(mindmapWallpaper,'mindmap'),'the default set applies the project mindmap scene');
  check(await continuousMindmap(true),'the default set paints the same scene behind the toolbar and canvas');
  await evaluate(`window.openDomainTask('background-node@'+window.domainDate())`);
  check(await solid('#exec-popup-task-view')&&await solid('#exec-popup-project-view'),'the default set leaves the entire inset execution workspace image-free');
  await evaluate(`window.closeExecCardPopupView();window.openFamilyMailbox()`);
  check(await paperDialog('#family-mailbox-dialog .growth-sheet'),'the default set leaves the large mailbox dialog on paper');
  await setFullscreen(false);
  check(await solid('#secondary-workspace-view')&&await solid('#island-canvas-stage')&&await solid(mindmapWallpaper),'the full set stays hidden while the main view is windowed');
  await setFullscreen(true);
  await evaluate(`window.closeGrowthDialog('family-mailbox-dialog');window.openIndependentFocusTimer()`);
  check(await paperDialog('#quick-focus-dialog .growth-sheet'),'the complete default set leaves the small timer dialog on paper');
  await evaluate(`window.closeGrowthDialog('quick-focus-dialog');window.openChildMoreTools()`);
  check(await paperDialog('#child-more-tools .growth-sheet'),'the complete default set leaves the compact tools menu on paper');
  await evaluate(`window.closeGrowthDialog('child-more-tools');window.openGrowthObservation('self')`);
  check(await paperDialog('#growth-observation-dialog .growth-sheet'),'the complete default set leaves quick entry forms on paper');
  await evaluate(`window.closeGrowthDialog('growth-observation-dialog');window.notifyIslandStateChanged()`);
  await reopen();
  await evaluate(`window.switchHomeGlobalView('exec');window.switchExecSubView('week');window.openOriginalSettingsPanel('bg')`);
  check(await illustration('#island-canvas-stage','week')&&await evaluate(`window.getIslandSettings().defaultWallpaperSet&&document.getElementById('bg-default-set').getAttribute('aria-pressed')==='true'`),'the whole set stays active after reloading saved data');
  await evaluate(`window.openIndependentFocusTimer()`);
  check(await paperDialog('#quick-focus-dialog .growth-sheet'),'compact dialogs stay on paper after reopening saved settings');
  await evaluate(`window.closeGrowthDialog('quick-focus-dialog')`);
  await evaluate(`document.getElementById('bg-default-set').click()`);
  check(await wallpaperKey('#island-canvas-stage')==='white'&&await evaluate(`window.getIslandSettings().wallpapers.study==='black'&&window.getIslandSettings().wallpapers['page:week']==='illustrated-focus'`),'exiting the set restores the old global mode and preserves the pavilion and page preferences');
  await evaluate(`(()=>{document.getElementById('bg-default-set').click();const global=document.getElementById('chk-global-bg');global.checked=true;global.dispatchEvent(new Event('change',{bubbles:true}));})()`);
  check(await wallpaperKey('#island-canvas-stage')==='white'&&await evaluate(`!window.getIslandSettings().defaultWallpaperSet`),'enabling global coverage leaves the default set and restores the saved global wallpaper');
  await evaluate(`document.getElementById('bg-default-set').click();window.selectBgTarget('page:week');document.querySelector('[data-preset="illustrated-dojo"]').click()`);
  check(await illustration('#island-canvas-stage','dojo')&&await evaluate(`!window.getIslandSettings().defaultWallpaperSet&&!window.getIslandSettings().bgGlobal`),'choosing a single page illustration switches back to per-page settings');
  await evaluate(`window.closeOriginalSettingsPanel()`);
  if(!designMode){
    const opened=await evaluate(`(async()=>{
      closeOriginalSettingsPanel();
      enterSecondaryWorkspace('note','specialized');
      const plugin=window.__backgroundPlugin;
      let activated=false,closed=false;
      plugin.activateIslandView=async()=>{activated=true;};
      const tab=new Harness.YouthIslandSettingTab(plugin.app,plugin);
      plugin.app.setting={close(){closed=true;tab.containerEl.remove();}};
      tab.display();
      const button=[...tab.containerEl.querySelectorAll('button')].find(item=>item.textContent==='打开背景设置');
      await button.onclick();
      const panel=document.getElementById('modal-bg-settings');
      return activated&&closed&&panel.getClientRects().length>0&&document.getElementById('secondary-workspace-view').getClientRects().length>0;
    })()`);
    check(opened,'the Obsidian plugin settings entry opens the background panel over the active workspace');
    await evaluate(`window.closeOriginalSettingsPanel()`);
  }
  const host=designMode?'design':'plugin';
  return {version,suite:'background',checks,screenshot:true,portrait:true,capturePages:[
    {name:'illustrated-today-'+host,code:`window.switchMainSection('island');window.switchHomeGlobalView('exec');window.switchExecSubView('day');window.toggleDefaultWallpaperSet()`},
    {name:'illustrated-week-'+host,code:`window.switchExecSubView('week')`},
    {name:'illustrated-mindmap-'+host,code:`window.enterTertiaryWorkspace('background-project');window.fitCanvasView()`},
    {name:'illustrated-projects-'+host,code:`window.enterSecondaryWorkspace('study','gantt')`},
    {name:'illustrated-mail-'+host,code:`window.switchMainSection('island');window.openFamilyMailbox()`},
    {name:'paper-focus-'+host,code:`window.closeGrowthDialog('family-mailbox-dialog');window.openIndependentFocusTimer()`},
    {name:'illustrated-settings-'+host,code:`window.closeGrowthDialog('quick-focus-dialog');window.switchMainSection('island');window.openOriginalSettingsPanel('bg')`}
  ]};
}
