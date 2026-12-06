import {domainId,domainDate,domainValidDate,domainShift,domainNode} from './domain.mjs';

// Personal Behavior Code (个人行为规范):
// Categories: 《大学》八目 + 家风传递.
// Strict 2 sources: (1) Planning module reflection/experience summary, (2) Parent-child email agreement.
// Strict 2-stage lifecycle: every new norm enters Probation (考察期) and only enters Formal directory (正式行为规范目录) after real practice verification.
export const principleGuides=[
  {name:'明明德',icon:'☀️',plain:'发现自己心里好的品质，每天照亮自己',meaning:'认识自己重视的品质，在真实经历中理解它。'},
  {name:'亲民',icon:'🤝',plain:'关心家人和朋友，尊重不一样的想法',meaning:'关心他人，尊重不同想法，与身边的人共同成长。'},
  {name:'止于至善',icon:'🌱',plain:'慢慢做得更好，不害怕改错和求助',meaning:'有方向地改进，也允许调整方法、求助和休息。'}
];
export const principleOriginMeta={
  module_summary:{icon:'🧭',label:'规划模块沉淀',short:'规划沉淀',desc:'从规划视图中的项目复盘、执行记录与成果中归纳沉淀'},
  parent_email:{icon:'📮',label:'家风与家庭约定',short:'家庭约定',desc:'家长邮件发来的家风约定，或孩子与家长共同商定确认的家庭约定条款'}
};
export const principleStageMeta={
  probation:{icon:'🔍',label:'考察期',desc:'初次进入行为规范，需完成至少 1 次真实实践打卡验证后才可转入正式目录'},
  formal:{icon:'📜',label:'正式行为规范',desc:'已经过真实实践验证，正式收入个人行为规范目录'}
};
export const principleSteps={
  gewu:{order:1,icon:'🌿',layer:'内圣之基',name:'格物',label:'看看真实发生了什么',childPlain:'仔细观察，弄懂事情为什么会这样',prompt:'哪些是亲眼看到的，哪些是听说或猜测？',classicQuote:'致知在格物，物格而后知至。',lifeExample:'做题卡住时先看清哪一步出错，不急着抄答案。'},
  zhizhi:{order:2,icon:'💡',layer:'内圣之基',name:'致知',label:'找依据，形成自己的理解',childPlain:'多问多查，找出靠得住的好办法',prompt:'有什么依据？还有别的解释吗？',classicQuote:'所谓致知在格物者，言欲致吾之知，在即物而穷其理也。',lifeExample:'学到新本领后在生活里试一试，弄明白为什么有用。'},
  chengyi:{order:3,icon:'🧭',layer:'内圣之基',name:'诚意',label:'诚实面对自己的想法',childPlain:'没人看见的时候，也诚实不骗自己',prompt:'我真正想要什么？有没有说到做到？',classicQuote:'所谓诚其意者，毋自欺也，故君子必慎其独也。',lifeExample:'一个人练字或做题时也认真完成，不糊弄自己。'},
  zhengxin:{order:4,icon:'⚖️',layer:'内圣之基',name:'正心',label:'认识感受，再作选择',childPlain:'生气或想玩游戏时，先深呼吸稳住自己',prompt:'我有什么感受和需要？怎么稳住再决定？',classicQuote:'心不在焉，视而不见，听而不闻，食而不知其味。',lifeExample:'玩耍时间到了或遇到委屈时，先停下来深呼吸五下。'},
  xiushen:{order:5,icon:'🥋',layer:'外王之成',name:'修身',label:'尝试一个愿意的小行动',childPlain:'照顾好身体和作息，每天进步一点点',prompt:'我愿意试什么好习惯？需要什么帮助？',classicQuote:'自天子以至于庶人，壹是皆以修身为本。',lifeExample:'早睡早起、坚持运动、自己收拾书桌和书包。'},
  qijia:{order:6,icon:'🏡',layer:'外王之成',name:'齐家',label:'与家人商量，彼此负责',childPlain:'爱护家人，好好说话并分担小家务',prompt:'我和家人分别需要什么，愿意承担什么？',classicQuote:'身修而后家齐。',lifeExample:'对爸爸妈妈礼貌说话，主动帮忙摆碗筷或收玩具。'},
  zhiguo:{order:7,icon:'🏛️',layer:'外王之成',name:'治国',label:'参与班级和集体事务',childPlain:'在班里守规则，和同学友好商量合作',prompt:'共同的事情怎样商量，怎样照顾不同需要？',classicQuote:'一家仁，一国兴仁；一家让，一国兴让。',lifeExample:'排队不插队，小组合作时认真听同学的想法。'},
  pingtianxia:{order:8,icon:'🌏',layer:'外王之成',name:'平天下',label:'关心更广的世界',childPlain:'爱护动植物和环境，关心身边的大世界',prompt:'这件事与他人、环境和公共生活有什么关系？',classicQuote:'老吾老以及人之老，幼吾幼以及人之幼。',lifeExample:'珍惜粮食和水，爱护小动物，不乱扔垃圾。'},
  jiafeng:{order:9,icon:'🏮',layer:'家风与家庭约定',name:'家风与家庭约定',label:'家风传承 · 共同约定',childPlain:'家里的好规矩与共同约定，孩子和家长一起商量、一起遵守、一起修复',prompt:'父母和我约定了什么家风或家庭规则？各自承担什么责任？',classicQuote:'积善之家，必有余庆。',lifeExample:'诚实守信、先听完彼此的想法、发生分歧先深呼吸再讨论、答应的事认真做到。'}
};
export function principleStage(item){
  return item?.stage==='formal'?'formal':'probation';
}
export function principlePracticeRecords(state,item){
  if(!state||!item||!Array.isArray(item.actionRefs)||!item.actionRefs.length)return [];
  const records=state.records||[];
  return records.filter(r=>r&&r.validated===true&&item.actionRefs.some(ref=>ref.projectId===r.projectId&&ref.nodeId===r.nodeId));
}
export function inferPrincipleOrigin(sourceRefs=[],explicitOrigin='',explicitPavilion='',sourceMailMessageId=''){
  const validOrigins=Object.keys(principleOriginMeta);
  const refs=Array.isArray(sourceRefs)?sourceRefs:[];
  const inferredPavilion=explicitPavilion||refs.find(r=>r.pavilionId)?.pavilionId||'';
  if(validOrigins.includes(explicitOrigin))return {formationOrigin:explicitOrigin,sourcePavilion:inferredPavilion};
  if(String(sourceMailMessageId||'').trim())return {formationOrigin:'parent_email',sourcePavilion:inferredPavilion};
  return {formationOrigin:'module_summary',sourcePavilion:inferredPavilion};
}
export function personalPrincipleBody(item){
  const origin=principleOriginMeta[item.formationOrigin]?.label||'规划模块沉淀';
  const stageLabel=principleStage(item)==='formal'?'正式行为规范（已实践验证）':'考察期（待实践验证）';
  return [item.statement,'当前状态：'+stageLabel,'形成来源：'+origin,item.sourceMailFrom&&'家长邮件：'+item.sourceMailFrom,item.classicQuote&&'关联寄语：'+item.classicQuote,item.reason&&'我这样想的原因：'+item.reason,item.question&&'还想继续了解：'+item.question].filter(Boolean).join('\n');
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
  const sourceMailMessageId=text('sourceMailMessageId')||(previous?.sourceMailMessageId||'');
  const sourceMailFrom=text('sourceMailFrom')||(previous?.sourceMailFrom||'');
  const mailThreadId=text('mailThreadId')||(previous?.mailThreadId||'');
  const originInfo=inferPrincipleOrigin(sourceRefs,text('formationOrigin')||(previous?.formationOrigin||''),text('sourcePavilion')||(previous?.sourcePavilion||''),sourceMailMessageId);
  const content={title,statement,reason,question,step,sourceRefs,formationOrigin:originInfo.formationOrigin,sourcePavilion:originInfo.sourcePavilion,classicQuote,media,sourceMailMessageId,sourceMailFrom,mailThreadId};
  if(previous&&JSON.stringify(content)===JSON.stringify(Object.fromEntries(Object.keys(content).map(k=>[k,previous[k]]))))return previous;
  const snapshot=previous?Object.fromEntries(['revisionId','date','title','statement','reason','question','step','sourceRefs','formationOrigin','sourcePavilion','classicQuote','media','updatedAt'].map(k=>[k,previous[k]])):null;
  const stage=previous?principleStage(previous):'probation';
  const item={...previous,...content,id:previous?.id||domainId('principle'),revisionId:domainId('principle-version'),date:domainDate(new Date(at)),createdAt:previous?.createdAt||at,updatedAt:at,stage,verifiedAt:previous?.verifiedAt||null,verifiedRecordIds:Array.isArray(previous?.verifiedRecordIds)?previous.verifiedRecordIds:[],verificationNote:previous?.verificationNote||'',archived:previous?.archived||false,versions:[...(previous?.versions||[]),...(snapshot?[snapshot]:[])],actionRefs:previous?.actionRefs||[]};
  if(previous)items.splice(items.indexOf(previous),1,item);else items.unshift(item);return item;
}
export function promotePrincipleToFormal(state,id,verificationNote='',at=new Date().toISOString()){
  const item=(state.growth?.principles||[]).find(p=>p.id===id);
  if(!item||item.archived)throw Error('这条行为规范不存在或已收起，无法转入正式目录。');
  const records=principlePracticeRecords(state,item);
  if(principleStage(item)==='formal')return {item,promoted:false,records};
  if(!records.length)throw Error('请先为这条考察期规范安排并完成至少 1 次真实实践打卡，通过实践验证后才能进入正式行为规范目录。');
  item.stage='formal';
  item.verifiedAt=at;
  item.verifiedRecordIds=records.map(r=>r.id);
  item.verificationNote=String(verificationNote||'').trim();
  item.updatedAt=at;
  return {item,promoted:true,records};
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
