import {domainId,domainDate,domainValidDate,domainShift,domainNode} from './domain.mjs';

// Modern, child-friendly Great Learning structure; norms grow from classics+practice, 4 planning modules, and daily life.
export const principleGuides=[
  {name:'明明德',icon:'☀️',plain:'发现自己心里好的品质，每天照亮自己',meaning:'认识自己重视的品质，在真实经历中理解它。'},
  {name:'亲民',icon:'🤝',plain:'关心家人和朋友，尊重不一样的想法',meaning:'关心他人，尊重不同想法，与身边的人共同成长。'},
  {name:'止于至善',icon:'🌱',plain:'慢慢做得更好，不害怕改错和求助',meaning:'有方向地改进，也允许调整方法、求助和休息。'}
];
export const principleOriginMeta={
  classics_practice:{icon:'📖',label:'古籍寻答 + 实践',short:'古籍+实践',desc:'从古籍经典里找到启发，在生活中亲身试过以后沉淀成自己的规范'},
  module_summary:{icon:'🧭',label:'四大模块经历归纳',short:'模块沉淀',desc:'从校史馆、武道馆、思辨馆、修身阁的真实项目与打卡经历中归纳总结'},
  daily_reflection:{icon:'🌱',label:'日常感悟与约定',short:'日常感悟',desc:'从日常观察、随记或和家人的沟通中慢慢明白的道理'}
};
export const principleSteps={
  gewu:{order:1,icon:'🌿',layer:'内圣之基',name:'格物',label:'看看真实发生了什么',childPlain:'仔细观察，弄懂事情为什么会这样',prompt:'哪些是亲眼看到的，哪些是听说或猜测？',classicQuote:'致知在格物，物格而后知至。',lifeExample:'做题卡住时先看清哪一步出错，不急着抄答案。'},
  zhizhi:{order:2,icon:'💡',layer:'内圣之基',name:'致知',label:'找依据，形成自己的理解',childPlain:'多问多查，找出靠得住的好办法',prompt:'有什么依据？还有别的解释吗？',classicQuote:'所谓致知在格物者，言欲致吾之知，在即物而穷其理也。',lifeExample:'学到新本领后在生活里试一试，弄明白为什么有用。'},
  chengyi:{order:3,icon:'🧭',layer:'内圣之基',name:'诚意',label:'诚实面对自己的想法',childPlain:'没人看见的时候，也诚实不骗自己',prompt:'我真正想要什么？有没有说到做到？',classicQuote:'所谓诚其意者，毋自欺也，故君子必慎其独也。',lifeExample:'一个人练字或做题时也认真完成，不糊弄自己。'},
  zhengxin:{order:4,icon:'⚖️',layer:'内圣之基',name:'正心',label:'认识感受，再作选择',childPlain:'生气或想玩游戏时，先深呼吸稳住自己',prompt:'我有什么感受和需要？怎么稳住再决定？',classicQuote:'心不在焉，视而不见，听而不闻，食而不知其味。',lifeExample:'玩耍时间到了或遇到委屈时，先停下来深呼吸五下。'},
  xiushen:{order:5,icon:'🥋',layer:'外王之成',name:'修身',label:'尝试一个愿意的小行动',childPlain:'照顾好身体和作息，每天进步一点点',prompt:'我愿意试什么好习惯？需要什么帮助？',classicQuote:'自天子以至于庶人，壹是皆以修身为本。',lifeExample:'早睡早起、坚持运动、自己收拾书桌和书包。'},
  qijia:{order:6,icon:'🏡',layer:'外王之成',name:'齐家',label:'与家人商量，彼此负责',childPlain:'爱护家人，好好说话并分担小家务',prompt:'我和家人分别需要什么，愿意承担什么？',classicQuote:'身修而后家齐。',lifeExample:'对爸爸妈妈礼貌说话，主动帮忙摆碗筷或收玩具。'},
  zhiguo:{order:7,icon:'🏛️',layer:'外王之成',name:'治国',label:'参与班级和集体事务',childPlain:'在班里守规则，和同学友好商量合作',prompt:'共同的事情怎样商量，怎样照顾不同需要？',classicQuote:'一家仁，一国兴仁；一家让，一国兴让。',lifeExample:'排队不插队，小组合作时认真听同学的想法。'},
  pingtianxia:{order:8,icon:'🌏',layer:'外王之成',name:'平天下',label:'关心更广的世界',childPlain:'爱护动植物和环境，关心身边的大世界',prompt:'这件事与他人、环境和公共生活有什么关系？',classicQuote:'老吾老以及人之老，幼吾幼以及人之幼。',lifeExample:'珍惜粮食和水，爱护小动物，不乱扔垃圾。'}
};
export function inferPrincipleOrigin(sourceRefs=[],explicitOrigin='',explicitPavilion='',classicQuote=''){
  const validOrigins=Object.keys(principleOriginMeta);
  const refs=Array.isArray(sourceRefs)?sourceRefs:[];
  const inferredPavilion=explicitPavilion||refs.find(r=>r.pavilionId)?.pavilionId||'';
  if(validOrigins.includes(explicitOrigin))return {formationOrigin:explicitOrigin,sourcePavilion:inferredPavilion};
  if(refs.some(r=>r.kind==='inquiry')||String(classicQuote||'').trim())return {formationOrigin:'classics_practice',sourcePavilion:inferredPavilion};
  if(inferredPavilion||refs.some(r=>r.kind==='record'||r.kind==='achievement'))return {formationOrigin:'module_summary',sourcePavilion:inferredPavilion};
  return {formationOrigin:'daily_reflection',sourcePavilion:inferredPavilion};
}
export function personalPrincipleBody(item){
  const origin=principleOriginMeta[item.formationOrigin]?.label;
  return [item.statement,origin&&'形成来源：'+origin,item.classicQuote&&'关联古籍：'+item.classicQuote,item.reason&&'我这样想的原因：'+item.reason,item.question&&'还想继续了解：'+item.question].filter(Boolean).join('\n');
}
export function savePersonalPrinciple(state,input,sources,expected=null,at=new Date().toISOString()){
  const items=state.growth.principles||(state.growth.principles=[]),previous=items.find(p=>p.id===input.id);
  if(input.id&&!previous)throw Error('这条规范已不存在，请重新打开。');
  if(previous&&JSON.stringify(previous)!==expected)throw Error('这条规范后来有变化，请重新打开再修改。');
  const text=key=>String(input[key]||'').trim(),title=text('title'),rawStatement=text('statement'),reason=text('reason'),question=text('question'),step=text('step'),classicQuote=text('classicQuote');
  const media=Array.isArray(input.media)?input.media.filter(m=>m&&m.path):Array.isArray(previous?.media)?previous.media:[];
  const statement=rawStatement||(media.length?'（用语音或手写照片记录的个人行为规范）':'');
  if(!title||title.length>40||(!statement&&!media.length)||statement.length>800||reason.length>1000||question.length>500||classicQuote.length>300||!Object.prototype.hasOwnProperty.call(principleSteps,step))throw Error('请填写名称（最多40字）并写下规范内容或录一段语音/拍一张照片。');
  const keys=[...new Set(input.sourceKeys||[])];if(keys.length>20)throw Error('一次最多关联20条来源，请挑选最相关的经历。');
  const sourceRefs=keys.map(key=>{
    const entry=sources.find(e=>e.key===key&&e.kind!=='principle');
    if(entry){
      const pavilionId=entry.pavilionId||entry.data?.pavilionId||entry.data?.projectType||((['study','dojo','cognition','cultivation'].includes(entry.topic)||String(entry.topic||'').startsWith('custom-'))?entry.topic:'');
      return {kind:entry.kind,id:entry.id,date:entry.date,title:entry.title,status:entry.status,...(pavilionId?{pavilionId}:{})};
    }
    const old=(previous?.sourceRefs||[]).find(r=>r.kind+':'+r.id===key);if(old)return {...old};
    throw Error('关联的经历已变化，请重新选择来源。');
  });
  const originInfo=inferPrincipleOrigin(sourceRefs,text('formationOrigin')||(previous?.formationOrigin||''),text('sourcePavilion')||(previous?.sourcePavilion||''),classicQuote);
  const content={title,statement,reason,question,step,sourceRefs,formationOrigin:originInfo.formationOrigin,sourcePavilion:originInfo.sourcePavilion,classicQuote,media};
  if(previous&&JSON.stringify(content)===JSON.stringify(Object.fromEntries(Object.keys(content).map(k=>[k,previous[k]]))))return previous;
  const snapshot=previous?Object.fromEntries(['revisionId','date','title','statement','reason','question','step','sourceRefs','formationOrigin','sourcePavilion','classicQuote','media','updatedAt'].map(k=>[k,previous[k]])):null;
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
