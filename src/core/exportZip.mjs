/** Portable ZIP (stored entries). Size is bounded before allocating the final buffer. */
export function buildStoredZip(files,maxBytes=100*1024*1024){
  if(files.length>65535)throw Error('文件数量过多，请分批导出');
  const encoder=new TextEncoder(),table=new Uint32Array(256);
  for(let i=0;i<256;i++){let crc=i;for(let j=0;j<8;j++)crc=crc&1?0xedb88320^(crc>>>1):crc>>>1;table[i]=crc>>>0;}
  const entries=files.map(file=>{
    if(!file.name||file.name.startsWith('/')||file.name.includes('\\')||file.name.split('/').some(p=>p==='..'||p===''))throw Error('导出文件名无效');
    const name=encoder.encode(file.name),data=typeof file.data==='string'?encoder.encode(file.data):new Uint8Array(file.data);
    let crc=0xffffffff;for(const byte of data)crc=table[(crc^byte)&255]^(crc>>>8);
    return {name,data,crc:(crc^0xffffffff)>>>0,offset:0};
  });
  const total=entries.reduce((n,e)=>n+30+e.name.length+e.data.length+46+e.name.length,22);
  if(total>maxBytes)throw Error('合集超过100MB，请缩小范围或选择仅导出文档');
  const output=new Uint8Array(total),view=new DataView(output.buffer);let cursor=0;
  const u16=(offset,v)=>view.setUint16(cursor+offset,v,true),u32=(offset,v)=>view.setUint32(cursor+offset,v,true);
  for(const e of entries){e.offset=cursor;u32(0,0x04034b50);u16(4,20);u16(6,0x800);u16(8,0);u16(10,0);u16(12,33);u32(14,e.crc);u32(18,e.data.length);u32(22,e.data.length);u16(26,e.name.length);u16(28,0);output.set(e.name,cursor+30);output.set(e.data,cursor+30+e.name.length);cursor+=30+e.name.length+e.data.length;}
  const centralStart=cursor;
  for(const e of entries){u32(0,0x02014b50);u16(4,20);u16(6,20);u16(8,0x800);u16(10,0);u16(12,0);u16(14,33);u32(16,e.crc);u32(20,e.data.length);u32(24,e.data.length);u16(28,e.name.length);u16(30,0);u16(32,0);u16(34,0);u16(36,0);u32(38,0);u32(42,e.offset);output.set(e.name,cursor+46);cursor+=46+e.name.length;}
  const centralSize=cursor-centralStart;u32(0,0x06054b50);u16(4,0);u16(6,0);u16(8,entries.length);u16(10,entries.length);u32(12,centralSize);u32(16,centralStart);u16(20,0);return output;
}
export function collectionItemMarkdown(entry,mediaTargets={}){
  const d=entry.data,parts=['# '+entry.title,'日期：'+entry.date,'类型：'+({focus:'专注记录',collection:'成长收藏',achievement:'成果档案',highlight:'生活收藏'}[entry.kind]||entry.kind)+'；来源ID：'+entry.id,'状态：'+entry.status];
  if(entry.kind==='observation'){
    for(const [key,label]of Object.entries({event:'发生的事',sourceKind:'信息来源',feeling:'感受',interpretation:'当时的理解',evidence:'依据',alternative:'其他解释',choice:'选择与影响',action:'想尝试的行动'}))if(d[key])parts.push('## '+label+'\n'+d[key]);
    for(const f of d.followups||[])parts.push('## '+f.date+' 后来的发现\n'+(f.result||'')+'\n\n新的理解：'+(f.understanding||'未填写')+'\n下一步：'+(f.nextAction||'未填写'));
  }else parts.push(entry.body||'本条记录的实际内容见下方原始字段。');
  if(entry.kind==='record')parts.push('计划日：'+(d.scheduledDate||d.date)+'；实际提交：'+(d.completedAt||'历史未记录'),'## 实际结果\n```json\n'+JSON.stringify({metrics:d.metrics,checklistResults:d.checklistResults,customFieldValues:d.customFieldValues,improvementList:d.improvementList,assessmentErrors:d.assessmentErrors},null,2)+'\n```','## 当时的标准\n```json\n'+JSON.stringify(d.sourceSnapshot||null,null,2)+'\n```');
  if(entry.kind==='journal')parts.push('感受：'+(d.mood??'未填写')+'；精力：'+(d.energy??'未填写'));
  if(entry.kind==='principle')parts.push('理解版本：'+d.revisionId+'；思考角度：'+d.step+'；'+(d.archived?'已收起':'正在思考'),'## 关联行动ID\n'+(d.actionRefs||[]).map(r=>'- 项目：'+r.projectId+'；节点：'+r.nodeId+'；来源理解版本：'+r.principleRevisionId).join('\n')+'\n行动的未选执行记录不会自动加入合集。');
  if(d.portfolioKey){parts.push('## 我想记住\n'+(d.meaning||'未填写'),'主题：'+(d.themeLabel||d.theme)+'；收藏理由：'+(d.momentLabel||d.moment)+'；兴趣：'+(d.interest||'未填写'));for(const r of d.reflections||[])parts.push('## '+r.date+' 后来的发现\n'+(r.noticed||'')+'\n\n接下来：'+(r.next||'未填写'));if(d.annotationVersions?.length)parts.push('## 之前写下的理解\n```json\n'+JSON.stringify(d.annotationVersions,null,2)+'\n```');if(entry.kind==='collection')parts.push('## 收藏时的原始记录\n```json\n'+JSON.stringify(d.sourceSnapshot,null,2)+'\n```');}
  if(d.sourceRefs)parts.push((entry.kind==='week'?'## 保存时的本周记录索引（不代表逐条查看或评价）\n':'## 当时参考的来源ID\n')+d.sourceRefs.map(r=>'- '+r.kind+'：'+r.id+'；'+r.date).join('\n')+'\n未选择的来源内容不自动加入本合集。');
  if(d.metrics&&entry.kind==='achievement')parts.push('## 真实指标\n```json\n'+JSON.stringify(d.metrics,null,2)+'\n```');
  const media=[...(d.media||[]),...(d.versions||[]).flatMap(v=>v.media||[])];
  if(media.length)parts.push('## 原件\n'+[...new Map(media.filter(m=>m.path).map(m=>[m.path,m])).values()].map(m=>mediaTargets[m.path]?'['+String(m.name||'原件').replace(/[\[\]\r\n]/g,'')+'](../'+mediaTargets[m.path].split('/').map(part=>encodeURIComponent(part).replace(/[!'()*]/g,c=>'%'+c.charCodeAt(0).toString(16).toUpperCase())).join('/')+')':'原件引用：`'+m.path+'`（原件未随包导出）').join('\n\n'));
  if(d.versions?.length)parts.push('## 之前保存的版本\n```json\n'+JSON.stringify(d.versions,null,2)+'\n```');
  return parts.join('\n\n')+'\n';
}
