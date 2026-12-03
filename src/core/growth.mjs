import {domainDate,domainShift,domainValidDate,projectProgress} from './domain.mjs';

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
export function growthWeekSources(state,note,date=domainDate()) {
  const from=growthWeekStart(date),within=d=>domainValidDate(d)&&d>=from&&d<=date;
  return [
    ...(state.growth?.principles||[]).filter(p=>within(p.date)).map(p=>({kind:'principle',id:p.id,date:p.date,title:p.title})),
    ...(state.growth?.observations||[]).filter(o=>within(o.date)).map(o=>({kind:'observation',id:o.id,date:o.date,title:o.event||'一段影像或录音'})),
    ...(state.records||[]).filter(r=>within(r.date)&&(r.validated===true||r.outcome==='attempted')).map(r=>({kind:'record',id:r.id,date:r.date,title:r.title||'一次尝试'})),
    ...(note.historyEntries||[]).filter(e=>within(e.date)&&(e.text||(e.media||[]).length||e.mood!=null||e.energy!=null)).map(e=>({kind:'journal',id:e.id||'entry-'+e.date,date:e.date,title:e.text||((e.media||[]).length?'一段影像或录音':'一份感受随记')}))
  ].sort((a,b)=>b.date.localeCompare(a.date)||a.id.localeCompare(b.id));
}
/** Family repairs have their own lifecycle; they never reduce a child's daily rate. */
export function repairCanClose(violation,state) {
  const project=(state.projects||[]).find(p=>p.id===violation.remedyProjectId);
  const nodes=state.nodesByProject?.[project?.id]||[];
  return !!project&&projectProgress(project,nodes,state.records||[]).complete;
}
