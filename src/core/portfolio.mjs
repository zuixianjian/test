import { attachmentMarkdown,domainId,domainDate,domainValidDate} from './domain.mjs';

export const portfolioThemes={learning:{label:'学习与方法',icon:'📚'},life:{label:'生活与自立',icon:'🌿'},interest:{label:'兴趣与创造',icon:'🎨'},health:{label:'运动与健康',icon:'🚲'},relationships:{label:'相处与责任',icon:'🤝'},discovery:{label:'探索与发现',icon:'🔎'},other:{label:'暂未分类',icon:'📌'}};
export const portfolioMoments={achieved:'我做到了',progress:'我有进步',trying:'我愿意尝试',discovered:'我有新发现',remember:'值得记住'};
export function normalizePortfolio(value={}){
  value=value||{};return {...value,schemaVersion:1,items:Array.isArray(value.items)?value.items:[],notes:value.notes&&typeof value.notes==='object'&&!Array.isArray(value.notes)?value.notes:{}};
}
export function portfolioDefaultTheme(item){
  const key=item.theme||item.category||item.projectType||item.pavilionId||'';
  if(portfolioThemes[key])return key;
  return {study:'learning',academic:'learning',honor:'learning',dojo:'interest',art:'interest',arts:'interest',sport:'health',sports:'health',social:'relationships',cultivation:'relationships',cognition:'discovery',explore:'discovery',exploration:'discovery',science:'discovery',self:'life',world:'discovery',choice:'relationships'}[key]||'other';
}
export function portfolioEntries(achievements,state={}){
  const p=normalizePortfolio(achievements?.portfolio),records=state.records||[];
  const row=(kind,item)=>{
    const key=kind+':'+item.id,note=p.notes[key]||{},source=kind==='collection'?item.sourceSnapshot?.data:item;
    const isUnmetSource=source?.outcome==='unmet'||source?.goalAchieved===false;
    const verified=kind==='achievement'?records.some(r=>r.id===item.sourceRecordId&&r.validated===true&&r.goalAchieved!==false&&r.outcome!=='unmet'):kind==='collection'&&item.sourceRef?.kind==='record'&&source?.validated===true&&!isUnmetSource;
    const attempted=kind==='collection'&&item.sourceRef?.kind==='record'&&!verified&&(source?.outcome==='attempted'||isUnmetSource),unverified=kind==='collection'&&item.sourceRef?.kind==='record'&&!verified&&!attempted;
    const isManual=kind==='achievement'&&item.achievementKind==='manual';
    return {key,id:item.id,kind,date:item.date,title:String(item.title||'一次成长记录'),description:String(item.desc||item.description||''),theme:portfolioThemes[note.theme]?note.theme:portfolioDefaultTheme(item),moment:portfolioMoments[note.moment]?note.moment:verified?'achieved':attempted?'trying':'remember',interest:String(note.interest||''),meaning:String(note.meaning||''),favorite:!!note.favorite,reflections:Array.isArray(note.reflections)?note.reflections:[],versions:note.versions||[],media:item.media||[],metrics:item.metrics||source?.metrics||[],sourceRef:item.sourceRef||null,sourceRecordId:item.sourceRecordId||null,sourceProjectId:item.sourceProjectId||null,sourceNodeId:item.sourceNodeId||null,sourceSnapshot:item.sourceSnapshot||null,status:verified?'passed':attempted?'attempted':isManual?'manual':kind==='achievement'||unverified?'legacy':'recorded',raw:item,note};
  };
  return [...(achievements?.cultivationItems||[]).map(a=>row('achievement',a)),...(achievements?.accidentalItems||[]).map(a=>row('highlight',a)),...p.items.map(a=>row('collection',a))].filter(e=>e.id&&domainValidDate(e.date)).sort((a,b)=>b.date.localeCompare(a.date)||a.key.localeCompare(b.key));
}
export function filterPortfolio(entries,filter={}){
  const q=String(filter.query||'').trim().toLocaleLowerCase();
  return entries.filter(e=>(!filter.theme||filter.theme==='all'||e.theme===filter.theme)&&(!filter.moment||filter.moment==='all'||e.moment===filter.moment)&&(!filter.favorite||e.favorite)&&(!filter.from||e.date>=filter.from)&&(!filter.to||e.date<=filter.to)&&(!q||[e.title,e.description,e.interest,e.meaning,...e.reflections.flatMap(r=>[r.noticed,r.next])].join('\n').toLocaleLowerCase().includes(q)));
}
export function collectPortfolioSource(achievements,entry,at=new Date().toISOString()){
  if(!entry||!['observation','record','journal','principle'].includes(entry.kind)||!entry.id||!domainValidDate(entry.date)||entry.date>domainDate())throw Error('请选择已经保存的经历、执行记录、随记或个人原则');
  const p=achievements.portfolio=normalizePortfolio(achievements.portfolio),existing=p.items.find(i=>i.sourceRef?.kind===entry.kind&&i.sourceRef?.id===entry.id);
  if(existing)return {item:existing,created:false};
  const snapshot=JSON.parse(JSON.stringify(entry)),data=snapshot.data||{},item={id:domainId('collection'),date:entry.date,title:String(entry.title||'一次成长记录').slice(0,90),desc:String(entry.body||''),theme:portfolioDefaultTheme({pavilionId:entry.topic}),media:JSON.parse(JSON.stringify(data.media||[])),sourceRef:{kind:entry.kind,id:entry.id,date:entry.date},sourceSnapshot:snapshot,createdAt:at};
  p.items.unshift(item);return {item,created:true};
}
export function annotatePortfolio(achievements,state,keys,patch,at=new Date().toISOString()){
  const p=normalizePortfolio(achievements.portfolio),entries=portfolioEntries(achievements,state),unique=[...new Set(keys)];
  if(!unique.length||unique.some(key=>!entries.some(e=>e.key===key)))throw Error('收藏已变化，请刷新后重新选择');
  if(patch.theme!==undefined&&!portfolioThemes[patch.theme])throw Error('请选择有效主题');
  if(patch.moment!==undefined&&!portfolioMoments[patch.moment])throw Error('请选择收藏理由');
  if(patch.interest!==undefined&&String(patch.interest).trim().length>24)throw Error('兴趣名称最多24字');
  if(patch.meaning!==undefined&&String(patch.meaning).length>1000)throw Error('自己的话最多1000字');
  const changes={};for(const field of ['theme','moment','favorite','interest','meaning'])if(patch[field]!==undefined)changes[field]=field==='favorite'?!!patch[field]:String(patch[field]).trim();
  achievements.portfolio=p;
  for(const key of unique){const old=p.notes[key]||{},versions=[...(old.versions||[])];if(['theme','moment','interest','meaning'].some(f=>changes[f]!==undefined&&changes[f]!==old[f])&&Object.keys(old).length)versions.push({theme:old.theme,moment:old.moment,interest:old.interest,meaning:old.meaning,savedAt:old.updatedAt});p.notes[key]={...old,...changes,versions,updatedAt:at};}
  return unique.length;
}
export function appendPortfolioReflection(achievements,state,key,noticed,next,at=new Date().toISOString(),media=[]){
  noticed=String(noticed||'').trim();next=String(next||'').trim();
  if(!noticed&&!next&&!media.length)throw Error('留下一个后来发现，或想继续尝试的事');
  if(noticed.length>1000||next.length>500)throw Error('后来发现最多1000字，下一步最多500字');
  const entry=portfolioEntries(achievements,state).find(e=>e.key===key);if(!entry)throw Error('这条收藏已不存在');
  const p=achievements.portfolio=normalizePortfolio(achievements.portfolio),note=p.notes[key]||{};
  const reflection={id:domainId('reflection'),date:domainDate(),createdAt:at,noticed,next,media};p.notes[key]={...note,updatedAt:at,reflections:[...(note.reflections||[]),reflection]};return reflection;
}
export function revisePortfolioMemory(achievements,id,patch,at=new Date().toISOString()){
  const item=(achievements.accidentalItems||[]).find(i=>i.id===id);if(!item)throw Error('只能修改自己录入的生活收藏');
  const title=String(patch.title||'').trim(),desc=String(patch.desc||'').trim(),date=patch.date;
  if(item.title===title&&String(item.desc||'')===desc&&item.date===date)return false;
  if(!title||title.length>30||desc.length>4000||!domainValidDate(date)||date>domainDate()||!desc&&!item.media?.length)throw Error('请填写1～30字标题、真实日期，并留一句话或一份原件（正文最多4000字）');
  const previous={title:item.title,desc:item.desc,date:item.date,media:JSON.parse(JSON.stringify(item.media||[])),savedAt:item.updatedAt||null};
  item.versions=[...(item.versions||[]),previous];Object.assign(item,{title,desc,date,updatedAt:at});return true;
}
export function interestFootprints(entries){
  const groups=new Map();for(const e of entries.filter(e=>e.interest)){const name=e.interest;if(!groups.has(name))groups.set(name,[]);groups.get(name).push(e);}
  return [...groups].map(([name,items])=>({name,items:[...items].sort((a,b)=>a.date.localeCompare(b.date)||a.key.localeCompare(b.key))})).sort((a,b)=>b.items.at(-1).date.localeCompare(a.items.at(-1).date)||a.name.localeCompare(b.name));
}
export function portfolioExportEntry(entry){
  const data={...entry.raw,portfolioKey:entry.key,theme:entry.theme,themeLabel:portfolioThemes[entry.theme].label,moment:entry.moment,momentLabel:portfolioMoments[entry.moment],interest:entry.interest,meaning:entry.meaning,favorite:entry.favorite,reflections:entry.reflections,annotationVersions:entry.versions,status:entry.status,sourceSnapshot:entry.sourceSnapshot,sourceRefs:entry.sourceRef?[entry.sourceRef]:undefined};
  if(entry.kind==='collection'&&entry.sourceRef?.kind==='journal')data.versions=entry.sourceSnapshot?.data?.versions||[];
  return {key:entry.key,kind:entry.kind==='collection'?'collection':entry.kind,id:entry.id,date:entry.date,title:entry.title,topic:entry.theme,body:[entry.description,entry.meaning,...entry.reflections.flatMap(r=>[r.noticed,r.next])].filter(Boolean).join('\n'),status:entry.status,data};
}
export function portfolioMarkdown(achievements,state={}){
  return '# 我的成长收藏\n\n这里保存已发生的经历和本人写下的理解，不作排名或能力评分。\n\n'+portfolioEntries(achievements,state).map(e=>'## '+e.date+' · '+e.title+'\n\n'+portfolioThemes[e.theme].label+' · '+portfolioMoments[e.moment]+' · '+(e.status==='passed'?'有已验收来源':e.status==='attempted'?'一次真实尝试，未达标':e.status==='manual'?'手动录入荣誉档案':e.kind==='achievement'?'历史成果档案':'本人收藏的经历')+'\n\n'+e.description+'\n\n我想记住：'+(e.meaning||'未填写')+'\n\n兴趣：'+(e.interest||'未标记')+'\n\n来源：'+JSON.stringify(e.sourceRef||{sourceRecordId:e.sourceRecordId,sourceProjectId:e.sourceProjectId,sourceNodeId:e.sourceNodeId})+'\n\n'+e.reflections.map(r=>'### '+r.date+' 后来的发现\n\n'+r.noticed+'\n\n接下来：'+r.next+'\n\n'+(r.media||[]).map(attachmentMarkdown).join('\n')).join('\n\n')+'\n\n'+e.media.map(attachmentMarkdown).join('\n')+'\n\n<!-- portfolio-key: '+e.key+' -->').join('\n\n---\n\n');
}
