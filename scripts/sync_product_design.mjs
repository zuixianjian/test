import fs from 'node:fs';
import ts from 'typescript';
import { build } from 'esbuild';
const whiteboardVendor='src/vendor/infinite-whiteboard';
const whiteboard=await build({
  stdin:{contents:'export { pressureScale, pressureOutline, getFoldedCapsuleGeometry } from "./rendering/stroke-geometry"; export { appendFoldedCapsules } from "./rendering/folded-capsules"; export { emptyBoard, makeId } from "./model/board"; export { serializeBoard } from "./persistence/serialization"; export { mountBoardReader } from "../../whiteboard/BoardReader";',resolveDir:whiteboardVendor},
  bundle:true,write:false,format:'iife',globalName:'checkinInk',target:'es2020',minifyWhitespace:true,
  banner:{js:'/*! Infinite Whiteboard 0.5.0, wuenhao/obsidian-infinite-whiteboard\n'+fs.readFileSync(whiteboardVendor+'/LICENSE','utf8').trim()+'\n*/'}
});
const file='high_fidelity_ui_preview.html';let html=fs.readFileSync(file,'utf8');
const version=JSON.parse(fs.readFileSync('package.json','utf8')).version;
html=html.replace(/data-product-contract="3">\d+\.\d+\.\d+/,'data-product-contract="3">'+version);
html=html.replace(/const GANTT_TODAY\s*=/g,'let GANTT_TODAY =');
// Shared modal scaffolds are identical in the design and plugin template.
function replaceDialog(id,file){
 const start=html.search(new RegExp('<div\\b[^>]*\\bid="'+id+'"[^>]*>'));
 if(start<0)throw new Error('Missing modal '+id);
 const tokens=/<\/?div\b[^>]*>/g;tokens.lastIndex=start;let depth=0,end=-1,token;
 while((token=tokens.exec(html))){depth+=token[0].startsWith('</')?-1:1;if(!depth){end=tokens.lastIndex;break;}}
 if(end<0)throw new Error('Unbalanced modal '+id);
 html=html.slice(0,start)+fs.readFileSync(file,'utf8').trim()+html.slice(end);
}
replaceDialog('modal-tertiary-add-node','src/ui/nodeCreator.html');
replaceDialog('bounty-modal-backdrop','src/ui/bountyDialog.html');
replaceDialog('tertiary-edge-popover','src/ui/routeSettings.html');
replaceDialog('register-accidental-achievement-modal','src/ui/portfolioHighlight.html');
replaceDialog('achievement-detail-modal','src/ui/portfolioDetail.html');
const start='// PRODUCT_RULES_START',end='// PRODUCT_RULES_END';
const growth=ts.transpileModule(fs.readFileSync('src/core/GrowthMetrics.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}}).outputText.replace(/^export /gm,'');
const domain=fs.readFileSync('src/core/domain.mjs','utf8').replace(/^export /gm,'');
const indicators=fs.readFileSync('src/core/indicators.mjs','utf8').replace(/^import .*$/gm,'').replace(/^export /gm,'');
const projects=fs.readFileSync('src/core/projects.mjs','utf8').replace(/^import .*$/gm,'').replace(/^export /gm,'');
const childGrowth=fs.readFileSync('src/core/growth.mjs','utf8').replace(/^import .*$/gm,'').replace(/^export /gm,'');
const familyMailCore=fs.readFileSync('src/core/mail.mjs','utf8').replace(/^import .*$/gm,'').replace(/^export /gm,'');
const principles=fs.readFileSync('src/core/principles.mjs','utf8').replace(/^import .*$/gm,'').replace(/^export /gm,'');
const portfolio=fs.readFileSync('src/core/portfolio.mjs','utf8').replace(/^import .*$/gm,'').replace(/^export /gm,'');
const modules=fs.readFileSync('src/core/modules.mjs','utf8').replace(/^import .*$/gm,'').replace(/^export /gm,'');
const management=fs.readFileSync('src/core/batch.mjs','utf8').replace(/^import .*$/gm,'').replace(/^export /gm,'')+'\n'+fs.readFileSync('src/core/exportZip.mjs','utf8').replace(/^export /gm,'');
const canvas=fs.readFileSync('src/core/canvas.mjs','utf8').replace(/^export /gm,'');
const script=[growth,domain,indicators,projects,familyMailCore,childGrowth,principles,portfolio,modules,management,canvas,...['businessRules.js','closedLoopRuntime.js','closedLoopWorkflows.js','closedLoopModules.js','nodeCards.js','homeExecutionQueue.js','nodeCreator.js','planningBoundary.js','mediaPicker.js','bountyDialog.js','closedLoopIntegrity.js','canvasInteractions.js','canvasNavigation.js','pageBackground.js','selectControls.js','childGrowth.js','childJournal.js','childFamily.js','familyMail.js','batchPlanning.js','historyManagement.js','achievementPortfolio.js','moduleManagement.js','personalPrinciples.js','planningControls.js','projectWorkspace.js','compactTaskDialogs.js','simpleAchievementHall.js','quickFocus.js','weekendPlanner.js','childExperience.js','growthConnections.js','indicatorTrends.js'].map(f=>fs.readFileSync('src/runtime/'+f,'utf8'))].join('\n');
const androidAlbum=ts.transpileModule(fs.readFileSync('src/core/AndroidAlbum.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}}).outputText.replace(/^export /gm,'');
const block=start+'\n'+whiteboard.outputFiles[0].text+'\n'+androidAlbum+'\n'+script+'\n'+fs.readFileSync('src/runtime/checkinDrawing.js','utf8')+'\n'+end;
if(html.includes(start))html=html.slice(0,html.indexOf(start))+block+html.slice(html.indexOf(end)+end.length);
else html=html.replace('</script>',block+'\n</script>');
const cssStart='/* PRODUCT_CSS_START */',cssEnd='/* PRODUCT_CSS_END */';
const cssBlock=cssStart+'\n'+['closedLoop.css','nodeCards.css','homeExecutionQueue.css','nodeCreator.css','phaseMedia.css','pageBackground.css','routeSettings.css','selectControls.css','childGrowth.css','batchManagement.css','achievementPortfolio.css','moduleManagement.css','personalPrinciples.css','familyMail.css','workbenchControls.css','projectWorkspace.css','bountyDialog.css','dialogCloseControls.css','compactTaskDialogs.css','simpleAchievementHall.css','quickFocus.css','childExperience.css','islandTheme.css','indicatorTrends.css','scrollSurfaces.css'].map(f=>fs.readFileSync('src/ui/'+f,'utf8')).join('\n')+'\n'+cssEnd;
const wallpaperFiles=fs.readdirSync('assets/wallpapers').filter(name=>/^[a-z]+\.webp$/.test(name)).sort();
const wallpaperCss=':root {\n'+wallpaperFiles.map(name=>'  --island-wallpaper-'+name.slice(0,-5)+': url("assets/wallpapers/'+name+'");').join('\n')+'\n}\n';
const productCss=cssBlock.replace(cssEnd,wallpaperCss+fs.readFileSync('src/ui/checkinDrawing.css','utf8')+'\n'+cssEnd);
if(html.includes(cssStart))html=html.slice(0,html.indexOf(cssStart))+productCss+html.slice(html.indexOf(cssEnd)+cssEnd.length);
else html=html.replace('</style>',productCss+'\n</style>');
if(!html.includes('data-product-contract="3"'))html=html.replace('<body>','<body>\n<div class="global-header product-contract-banner" data-product-contract="3">1.1.0 闭环交互预览 · 按项目/节点/每日任务实例关联 · 本预览数据保存在当前浏览器，组件画板样例不计为实际执行</div>');
fs.writeFileSync(file,html);
console.log('Shared domain rules synchronized into standalone design.');
