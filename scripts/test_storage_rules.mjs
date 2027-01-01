import assert from 'node:assert/strict';
import {build} from 'esbuild';
import vm from 'node:vm';

const bundle=await build({entryPoints:['src/storage/VaultStorageAdapter.ts'],bundle:true,write:false,platform:'node',format:'cjs',plugins:[{name:'obsidian-contract',setup(b){b.onResolve({filter:/^obsidian$/},()=>({path:'obsidian',namespace:'mock'}));b.onLoad({filter:/.*/,namespace:'mock'},()=>({contents:'export class Notice{} export class App{} export const normalizePath=p=>p.split(String.fromCharCode(92)).join("/");',loader:'js'}));}}]});
const win={DOMAIN_STATE:{schemaVersion:3,storageRevision:0,projects:[],nodesByProject:{},records:[]},USER_PROFILE_STATE:{settings:{}},GANTT_PROJECTS:[],PROJECT_CANVAS_STORE:{},PAVILION_META:{},TREASURY_STATE:{},ACHIEVEMENT_STATE:{},NOTE_STATE:{journalText:'',historyEntries:[]},BOUNTY_STATE:null,INQUIRY_POOL_STATE:[]};
const module={exports:{}},expectedErrors=[],expectedWarnings=[];vm.runInNewContext(bundle.outputFiles[0].text,{module,exports:module.exports,window:win,document:{getElementById:()=>null},console:{...console,error:(...args)=>expectedErrors.push(args[0]),warn:message=>expectedWarnings.push(message)},Date,setTimeout,clearTimeout});
const {VaultStorageAdapter}=module.exports,files=new Map(),fault={primary:0,export:0,renames:0};
const adapter={exists:async p=>files.has(p),read:async p=>{if(!files.has(p))throw new Error('Missing '+p);return files.get(p);},write:async(p,value)=>{if(p.endsWith('/domain_state.json')&&fault.primary>0){fault.primary--;files.set(p,'{interrupted');throw new Error('interrupted write');}if(p.includes('/08_Daily_每日随记/')&&p.endsWith('.md')&&fault.export>0){fault.export--;throw new Error('export failure');}files.set(p,value);},remove:async p=>files.delete(p),rename:async(a,b)=>{fault.renames++;if(files.has(b))throw new Error('Destination file already exists!');files.set(b,files.get(a));files.delete(a);}};
const app={vault:{adapter,createFolder:async p=>files.set(p,'folder')}},settings=()=>({vaultRootFolder:undefined,autoSyncVaultMarkdown:true});
let storage=new VaultStorageAdapter(app,settings);await storage.hydrateRuntimeFromVault();
for(let i=1;i<=3;i++){win.NOTE_STATE.journalText='save-'+i;await storage.syncRuntimeToVault();}
const primary='成长档案/00_Island_Core/domain_state.json',pending='成长档案/00_Island_Core/domain_state.pending.json';
assert.equal(JSON.parse(files.get(primary)).stores.NOTE_STATE.journalText,'save-3');assert.equal(fault.renames,0);
// On-demand folders + zero redundant JSONs under default "成长档案" root
const writtenKeys=[...files.keys()];
assert.ok(writtenKeys.every(k=>k==='成长档案'||k.startsWith('成长档案/')),'all files and folders live inside 成长档案/');
assert.ok(!writtenKeys.some(k=>/(?:01_School|02_Dojo|03_Cognition|04_Classics|05_Treasury|06_Achievements|07_Baseline|09_Bounties|10_FamilyLetters|11_Growth|attachments)/.test(k)),'unused module directories are NOT created eagerly');
assert.ok(!writtenKeys.some(k=>k.endsWith('.json')&&!k.includes('/00_Island_Core/')),'zero redundant JSON files outside 00_Island_Core');
const saves=[];for(const value of ['a','b','c']){win.NOTE_STATE.journalText=value;saves.push(storage.syncRuntimeToVault());}await Promise.all(saves);assert.equal(JSON.parse(files.get(primary)).stores.NOTE_STATE.journalText,'c');
win.NOTE_STATE.journalText='recover-me';fault.primary=2;await assert.rejects(storage.syncRuntimeToVault(),/domain_state.json.*interrupted write/);assert.equal(JSON.parse(files.get(pending)).stores.NOTE_STATE.journalText,'recover-me');
await storage.dispose();storage=new VaultStorageAdapter(app,settings);await storage.hydrateRuntimeFromVault();assert.equal(win.NOTE_STATE.journalText,'recover-me');assert.ok(!files.has(pending));assert.ok([...files.keys()].some(p=>p.includes('domain_state.corrupt-')));
fault.export=1;win.NOTE_STATE.journalText='core-saved';assert.equal(await storage.syncRuntimeToVault(),true);assert.equal(JSON.parse(files.get(primary)).stores.NOTE_STATE.journalText,'core-saved');assert.match(storage.getSaveStatus().exportError,/08_Daily_每日随记/);assert.ok(expectedErrors.some(message=>message.includes('主档案已保存')));await storage.syncRuntimeToVault();assert.equal(storage.getSaveStatus().exportError,'');
files.set(primary,'{manual corruption');await assert.rejects(storage.hydrateRuntimeFromVault());assert.equal(await storage.syncRuntimeToVault(),false);assert.equal(files.get(primary),'{manual corruption');await storage.dispose();
files.set(primary,JSON.stringify({schemaVersion:3,projects:[],records:[]}));
storage=new VaultStorageAdapter(app,settings);await assert.rejects(storage.hydrateRuntimeFromVault(),/domain_state.json/);assert.equal(await storage.syncRuntimeToVault(),false);assert.equal(JSON.parse(files.get(primary)).stores,undefined);await storage.dispose();
// Empty legacy projects.json without projects.revision.json must NOT wipe primary.projects
files.set(primary,JSON.stringify({schemaVersion:3,storageRevision:5,projects:[{id:'p-keep',title:'保留项目',pavilion:'study',startDate:'2026-06-01',endDate:'2026-06-10'}],nodesByProject:{'p-keep':[]},edgesByProject:{},records:[],stores:{USER_PROFILE_STATE:{settings:{}},GANTT_PROJECTS:[{id:'p-keep',title:'保留项目',pavilion:'study',startDate:'2026-06-01',endDate:'2026-06-10'}],PROJECT_CANVAS_STORE:{},PAVILION_META:{},TREASURY_STATE:{},ACHIEVEMENT_STATE:{},NOTE_STATE:{journalText:'',historyEntries:[]},BOUNTY_STATE:null,INQUIRY_POOL_STATE:[]}}));
files.set('成长档案/01_School_校史馆/projects.json','[]');
storage=new VaultStorageAdapter(app,settings);await storage.hydrateRuntimeFromVault();assert.equal(win.GANTT_PROJECTS.length,1);assert.equal(win.GANTT_PROJECTS[0].id,'p-keep');await storage.dispose();
const legacy='成长档案/01_School_校史馆/';
const corrupted=new Map([[legacy+'projects.json','{broken project index'],[legacy+'projects.revision.json','{broken revision'],
  [legacy+'02_Projects/nodes_p-keep.json','{broken node projection'],['成长档案/00_Island_Core/island_topology.json','{broken topology'],
  ['成长档案/08_Daily_每日随记/journal.json','{broken journal']]);
for(const [path,value] of corrupted)files.set(path,value);
storage=new VaultStorageAdapter(app,settings);await storage.hydrateRuntimeFromVault();
assert.equal(win.GANTT_PROJECTS[0].id,'p-keep');assert.ok(Array.isArray(win.PROJECT_CANVAS_STORE['p-keep'].nodes));
await storage.syncRuntimeToVault();await storage.dispose();
for(const [path,value] of corrupted)assert.equal(files.get(path),value);
assert.ok(expectedWarnings.some(message=>message.includes('projects.json'))&&expectedWarnings.some(message=>message.includes('nodes_p-keep.json')));
const revision=JSON.parse(files.get(primary)).storageRevision;
const savedWithOutbox=JSON.parse(files.get(primary));savedWithOutbox.growth={mailbox:{threads:[],messages:[{id:'recover-send',direction:'outbound',status:'sending',body:'原有邮件'}]}};files.set(primary,JSON.stringify(savedWithOutbox));
files.set(legacy+'projects.json',JSON.stringify([{...JSON.parse(files.get(primary)).projects[0],title:'外部修订项目',storageRevision:revision}]));
files.set(legacy+'projects.revision.json',JSON.stringify({storageRevision:revision}));
files.set(legacy+'02_Projects/nodes_p-keep.json',JSON.stringify({storageRevision:revision,nodes:[{id:'external-node'}]}));
storage=new VaultStorageAdapter(app,settings);await storage.hydrateRuntimeFromVault();
assert.equal(win.GANTT_PROJECTS[0].title,'外部修订项目');assert.equal(win.PROJECT_CANVAS_STORE['p-keep'].nodes[0].id,'external-node');await storage.dispose();
assert.equal(win.DOMAIN_STATE.growth.mailbox.messages[0].status,'failed');assert.equal(win.DOMAIN_STATE.growth.mailbox.messages[0].body,'原有邮件');
files.delete(primary);files.delete('成长档案/00_Island_Core/island_topology.json');files.delete('成长档案/08_Daily_每日随记/journal.json');
files.set(legacy+'projects.json','{broken project index');
storage=new VaultStorageAdapter(app,settings);await assert.rejects(storage.hydrateRuntimeFromVault(),{name:'SyntaxError'});assert.equal(await storage.syncRuntimeToVault(),false);assert.equal(files.get(legacy+'projects.json'),'{broken project index');await storage.dispose();
console.log('PASS: default 成长档案 root, lazy folders, zero redundant JSONs, strict rename contract, serialized saves, interrupted-write journal recovery, separate export warnings and corrupt-primary protection');
