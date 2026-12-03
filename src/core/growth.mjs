import {domainDate,domainShift,domainValidDate,projectProgress} from './domain.mjs';
import {historyEntries} from './batch.mjs';

export function normalizeGrowthState(value={}) {
  value=value||{};
  return {...value,schemaVersion:1,mode:['simple','guided','reflective'].includes(value.mode)?value.mode:'simple',
    interfaceMode:value.interfaceMode==='full'?'full':'simple',
    observations:Array.isArray(value.observations)?value.observations:[],
    focusSessions:Array.isArray(value.focusSessions)?value.focusSessions:[],
    weeklyReviews:Array.isArray(value.weeklyReviews)?value.weeklyReviews:[],principles:Array.isArray(value.principles)?value.principles:[],draft:value.draft||null};
}
export function validateGrowthObservation(value,today=domainDate()) {
  const errors=[];
  if(!String(value.event||'').trim()&&!(value.media||[]).some(m=>m.path))errors.push('写一句发生的事，或留下一段照片、录音。');
  if(!domainValidDate(value.date)||value.date>today)errors.push('请选择今天或以前的真实日期。');
  if(!['self','world','relationships','choice'].includes(value.kind))errors.push('请选择记录主题。');
  if(value.sourceKind&&!['observed','reported','guess','unsure'].includes(value.sourceKind))errors.push('请选择信息来源。');
  return errors;
}
export function growthWeekStart(date=domainDate()) {
  const weekday=new Date(date+'T12:00:00').getDay();
  return domainShift(date,-((weekday+6)%7));
}
export function growthWeekSources(state,note,date=domainDate(),achievements={}) {
  const from=growthWeekStart(date),within=d=>domainValidDate(d)&&d>=from&&d<=date;
  const entries=historyEntries(state,note,achievements);
  return entries.filter(entry=>within(entry.date)&&!['week','collection'].includes(entry.kind)&&
    (entry.kind!=='record'||['passed','attempted'].includes(entry.status))&&
    !(entry.kind==='achievement'&&entry.data.sourceRecordId&&entries.some(source=>source.kind==='record'&&source.id===entry.data.sourceRecordId&&within(source.date)&&['passed','attempted'].includes(source.status))))
    .map(({kind,id,date,title})=>({kind,id,date,title}));
}
/** Family repairs have their own lifecycle; they never reduce a child's daily rate. */
export function repairCanClose(violation,state) {
  const project=(state.projects||[]).find(p=>p.id===violation.remedyProjectId);
  const nodes=state.nodesByProject?.[project?.id]||[];
  return !!project&&projectProgress(project,nodes,state.records||[]).complete;
}
