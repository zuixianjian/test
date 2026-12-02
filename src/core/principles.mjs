import {domainId,domainDate,domainValidDate,domainShift,domainNode} from './domain.mjs';

// Modern, optional prompts inspired by the Great Learning; these are not moral scores.
export const principleGuides=[
  {name:'明明德',meaning:'认识自己重视的品质，在真实经历中理解它。'},
  {name:'亲民',meaning:'关心他人，尊重不同想法，与身边的人共同成长。'},
  {name:'止于至善',meaning:'有方向地改进，也允许调整方法、求助和休息。'}
];
export const principleSteps={
  gewu:{name:'格物',label:'看看真实发生了什么',prompt:'哪些是观察到的，哪些是听说或猜测？'},
  zhizhi:{name:'致知',label:'找依据，形成自己的理解',prompt:'有什么依据？还有别的解释吗？'},
  chengyi:{name:'诚意',label:'诚实面对自己的想法',prompt:'我真正想要什么？有什么还不确定？'},
  zhengxin:{name:'正心',label:'认识感受，再作选择',prompt:'我有什么感受和需要？希望怎样应对？'},
  xiushen:{name:'修身',label:'尝试一个愿意的小行动',prompt:'我愿意试什么？需要什么帮助？'},
  qijia:{name:'齐家',label:'与家人商量，彼此负责',prompt:'我和家人分别需要什么，愿意承担什么？'},
  zhiguo:{name:'治国',label:'参与班级和集体事务',prompt:'共同的事情怎样商量，怎样照顾不同需要？'},
  pingtianxia:{name:'平天下',label:'关心更广的世界',prompt:'这件事与他人、环境和公共生活有什么关系？'}
};
export function personalPrincipleBody(item){
  return [item.statement,item.reason&&'我这样想的原因：'+item.reason,item.question&&'还想继续了解：'+item.question].filter(Boolean).join('\n');
}
export function savePersonalPrinciple(state,input,sources,expected=null,at=new Date().toISOString()){
  const items=state.growth.principles||(state.growth.principles=[]),previous=items.find(p=>p.id===input.id);
  if(input.id&&!previous)throw Error('这条原则已不存在，请重新打开。');
  if(previous&&JSON.stringify(previous)!==expected)throw Error('这条原则后来有变化，请重新打开再修改。');
  const text=key=>String(input[key]||'').trim(),title=text('title'),statement=text('statement'),reason=text('reason'),question=text('question'),step=text('step');
  if(!title||title.length>40||!statement||statement.length>800||reason.length>1000||question.length>500||!Object.prototype.hasOwnProperty.call(principleSteps,step))throw Error('请填写名称（最多40字）和自己的想法（最多800字），原因与问题可跳过。');
  const keys=[...new Set(input.sourceKeys||[])];if(keys.length>20)throw Error('一次最多关联20条来源，请挑选最相关的经历。');
  const sourceRefs=keys.map(key=>{
    const entry=sources.find(e=>e.key===key&&e.kind!=='principle');
    if(entry)return {kind:entry.kind,id:entry.id,date:entry.date,title:entry.title,status:entry.status};
    const old=(previous?.sourceRefs||[]).find(r=>r.kind+':'+r.id===key);if(old)return {...old};
    throw Error('关联的经历已变化，请重新选择来源。');
  });
  const content={title,statement,reason,question,step,sourceRefs};
  if(previous&&JSON.stringify(content)===JSON.stringify(Object.fromEntries(Object.keys(content).map(k=>[k,previous[k]]))))return previous;
  const snapshot=previous?Object.fromEntries(['revisionId','date','title','statement','reason','question','step','sourceRefs','updatedAt'].map(k=>[k,previous[k]])):null;
  const item={...previous,...content,id:previous?.id||domainId('principle'),revisionId:domainId('principle-version'),date:domainDate(new Date(at)),createdAt:previous?.createdAt||at,updatedAt:at,archived:previous?.archived||false,versions:[...(previous?.versions||[]),...(snapshot?[snapshot]:[])],actionRefs:previous?.actionRefs||[]};
  if(previous)items.splice(items.indexOf(previous),1,item);else items.unshift(item);return item;
}
export function createPrinciplePractice(state,id,revisionId,request,today=domainDate()){
  const item=state.growth.principles.find(p=>p.id===id);if(!item||item.archived||item.revisionId!==revisionId)throw Error('原则已变化或收起，请重新查看再安排尝试。');
  const existing=item.actionRefs.find(r=>r.requestId===request.id);if(existing)return {reference:existing,created:false};
  const title=String(request.title||'').trim(),date=request.date;
  if(!request.id||title.length<2||title.length>30||!domainValidDate(date)||date<today)throw Error('请填写2～30字行动名称，并选择今天或以后的计划日期。');
  const project={id:domainId('project'),title:('试一试 · '+title).slice(0,30),desc:'来自我的原则：'+item.title+'\n'+item.statement,pavilion:'cultivation',category:'修身立宪',startDate:date,endDate:domainShift(date,6),status:'active',completedDays:[],isArchived:false,sourcePrincipleId:id,sourcePrincipleRevisionId:revisionId};
  const node=domainNode({title,nodeType:'custom',plannedDate:date,evidenceType:'none',cardPayload:{description:title,plannedMinutes:0,principleOrigin:{id,revisionId},customFieldsSchema:[{key:'observation',label:'我实际尝试或观察到了什么',type:'text',required:true}]}},project);
  state.projects.push(project);state.nodesByProject[project.id]=[node];
  const reference={requestId:request.id,projectId:project.id,nodeId:node.id,principleRevisionId:revisionId,createdAt:new Date().toISOString()};item.actionRefs.push(reference);
  return {reference,project,node,created:true};
}
