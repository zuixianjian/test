import {domainId} from './domain.mjs';

export function customModuleImpact(state,topology,id){
  if(!id?.startsWith('custom-')||!Object.prototype.hasOwnProperty.call(topology,id))throw Error('只能删除自己新增的自定义模块');
  const projects=(state.projects||[]).filter(p=>p.pavilion===id),ids=new Set(projects.map(p=>p.id)),records=(state.records||[]).filter(r=>r.pavilionId===id||ids.has(r.projectId));
  return {id,name:topology[id].name,deleted:!!topology[id].isDeleted,projectIds:projects.map(p=>p.id),projects:projects.length,nodes:projects.reduce((n,p)=>n+(state.nodesByProject?.[p.id]?.length||0),0),records:records.length,activeChallenges:(state.bounties||[]).filter(b=>b.pavilionId===id&&b.status==='accepted').length};
}
export function customModuleFingerprint(state,topology,id){
  const impact=customModuleImpact(state,topology,id),ids=new Set(impact.projectIds);
  return JSON.stringify({meta:topology[id],projects:(state.projects||[]).filter(p=>ids.has(p.id)),nodes:impact.projectIds.map(pid=>(state.nodesByProject?.[pid]||[]).map(n=>({id:n.id,updatedAt:n.updatedAt}))),records:(state.records||[]).filter(r=>r.pavilionId===id||ids.has(r.projectId)).map(r=>({id:r.id,validated:r.validated,outcome:r.outcome})),bounties:(state.bounties||[]).filter(b=>b.pavilionId===id).map(b=>({id:b.id,status:b.status}))});
}
export function reconcileModuleProjects(state,topology){
  for(const p of state.projects||[]){if(p.pavilion?.startsWith('custom-')&&topology[p.pavilion]?.isDeleted)p.moduleRemoved=true;else delete p.moduleRemoved;}
}
export function removeCustomModule(state,topology,id,fingerprint,at=new Date().toISOString()){
  const impact=customModuleImpact(state,topology,id),meta=topology[id];
  if(meta.isDeleted)throw Error('这个模块已经删除');
  if(fingerprint!==customModuleFingerprint(state,topology,id))throw Error('模块、项目或记录已变化，请重新查看后删除');
  meta.isDeleted=true;meta.deletedAt=at;meta.removalOperationId=domainId('module-removal');meta.lifecycleHistory=[...(meta.lifecycleHistory||[]),{action:'deleted',at,projectIds:impact.projectIds}];
  reconcileModuleProjects(state,topology);return impact;
}
export function restoreCustomModule(state,topology,id,at=new Date().toISOString()){
  const impact=customModuleImpact(state,topology,id),meta=topology[id];if(!meta.isDeleted)throw Error('这个模块当前没有删除');
  meta.isDeleted=false;meta.restoredAt=at;meta.lifecycleHistory=[...(meta.lifecycleHistory||[]),{action:'restored',at,projectIds:impact.projectIds}];reconcileModuleProjects(state,topology);return impact;
}
