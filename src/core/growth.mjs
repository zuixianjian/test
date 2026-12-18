import {domainDate,domainShift,domainValidDate,projectProgress} from './domain.mjs';
import {historyEntries} from './batch.mjs';
import {normalizeMailbox} from './mail.mjs';

export function normalizeGrowthState(value={}) {
  value=value||{};
  return {...value,schemaVersion:1,mode:['simple','guided','reflective'].includes(value.mode)?value.mode:'simple',
    interfaceMode:value.interfaceMode==='full'?'full':'simple',
    observations:Array.isArray(value.observations)?value.observations:[],
    indicators:Array.isArray(value.indicators)?value.indicators:[],
    indicatorReviews:Array.isArray(value.indicatorReviews)?value.indicatorReviews:[],
    focusSessions:Array.isArray(value.focusSessions)?value.focusSessions:[],
    weeklyReviews:Array.isArray(value.weeklyReviews)?value.weeklyReviews:[],
    principles:Array.isArray(value.principles)?value.principles:[],
    mailbox:normalizeMailbox(value.mailbox),
    draft:value.draft||null};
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
    (entry.kind!=='record'||['passed','attempted','unmet'].includes(entry.status))&&
    !(entry.kind==='achievement'&&entry.data.sourceRecordId&&entries.some(source=>source.kind==='record'&&source.id===entry.data.sourceRecordId&&within(source.date)&&['passed','attempted','unmet'].includes(source.status))))
    .map(({kind,id,date,title})=>({kind,id,date,title}));
}
/** Family repairs have their own lifecycle; they never reduce a child's daily rate. */
export function repairCanClose(violation,state) {
  const project=(state.projects||[]).find(p=>p.id===violation.remedyProjectId);
  const nodes=state.nodesByProject?.[project?.id]||[];
  return !!project&&projectProgress(project,nodes,state.records||[]).complete;
}

/** Real before-vs-after comparisons across projects/nodes with >=2 genuine records. */
export function buildGrowthComparisons(state) {
  const records=(state.records||[]).filter(r=>r&&r.date&&r.projectId).sort((a,b)=>String(a.date).localeCompare(String(b.date))||String(a.completedAt||'').localeCompare(String(b.completedAt||'')));
  const groups=new Map();
  for(const r of records){
    const key='proj:'+r.projectId;
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(r);
  }
  const list=[];
  for(const [key,items] of groups){
    if(items.length<2)continue;
    const first=items[0],latest=items[items.length-1];
    const proj=(state.projects||[]).find(p=>p.id===first.projectId);
    const totalMinutes=Math.floor(items.reduce((s,r)=>s+(Number(r.focusSeconds)||0),0)/60);
    const passedCount=items.filter(r=>r.validated&&r.goalAchieved!==false&&r.outcome!=='unmet').length;
    const spanDays=Math.max(0,Math.round((new Date(latest.date+'T12:00:00')-new Date(first.date+'T12:00:00'))/86400000));
    list.push({
      key,
      projectId:first.projectId,
      title:proj?.title||first.sourceProjectSnapshot?.title||first.title||'成长项目',
      pavilionId:proj?.pavilion||first.pavilionId||'',
      count:items.length,
      passedCount,
      totalMinutes,
      spanDays,
      first,
      latest
    });
  }
  return list.sort((a,b)=>String(b.latest.date).localeCompare(String(a.latest.date)));
}

/** Generates a 10-year-readable annual growth story Markdown document from real Vault facts. */
export function generateGrowthYearbookMarkdown(state,note,achievements={},year=domainDate().slice(0,4)) {
  const inYear=d=>typeof d==='string'&&d.startsWith(year+'-');
  const records=(state.records||[]).filter(r=>inYear(r.date));
  const passed=records.filter(r=>r.validated&&r.goalAchieved!==false&&r.outcome!=='unmet');
  const totalFocusMin=Math.floor((records.reduce((s,r)=>s+(Number(r.focusSeconds)||0),0)+((state.growth?.focusSessions||[]).filter(f=>inYear(f.date)).reduce((s,f)=>s+(Number(f.focusSeconds??f.elapsedSeconds)||0),0)))/60);
  const observations=(state.growth?.observations||[]).filter(o=>inYear(o.date));
  const principles=(state.growth?.principles||[]).filter(p=>!p.archived&&inYear(p.date));
  const highlights=(achievements.accidentalItems||[]).filter(h=>inYear(h.date));
  const awards=(achievements.cultivationItems||[]).filter(a=>inYear(a.date));
  const letters=(state.growth?.mailbox?.messages||[]).filter(m=>inYear(m.date)&&['sent','received'].includes(m.status));
  const comparisons=buildGrowthComparisons(state).filter(c=>inYear(c.latest.date));
  const lines=[
    '---',
    'type: growth-yearbook',
    'generated_by: youth-holistic-growth-island',
    'year: '+JSON.stringify(year),
    'generated_at: '+JSON.stringify(new Date().toISOString()),
    '---',
    '',
    `# 🏝️ ${year} 年度小岛成长画册`,
    '',
    '> 全部内容均由真实打卡、生活留痕、个人行为规范与亲子来信客观汇总，不虚构任何数据。',
    '',
    '## 一、这一年的真实足迹',
    `- 真实打卡与尝试：**${records.length}** 次（其中已达标 **${passed.length}** 次）`,
    `- 累计真实专注：**${totalFocusMin}** 分钟`,
    `- 随手观察与发现：**${observations.length}** 条`,
    `- 确立的个人行为规范：**${principles.length}** 条`,
    `- 成长成果与生活高光：**${awards.length + highlights.length}** 份`,
    `- 亲子往来书信：**${letters.length}** 封`,
    '',
    '## 二、看见自己的变化（第一次 vs 最近一次）',
    ...(comparisons.length
      ? comparisons.map(c=>`### ${c.title}（共 ${c.count} 次 · 跨越 ${c.spanDays} 天）\n- **第一次（${c.first.date}）**：${c.first.reflection||'完成记录'}\n- **最近一次（${c.latest.date}）**：${c.latest.reflection||'完成记录'}\n`)
      : ['- 同一项目累计 2 次以上真实记录后，这里会自动呈现前后对比。', '']),
    '## 三、这一年确立的《个人行为规范》',
    ...(principles.length
      ? principles.map(p=>`- **${p.title}**（${p.date}）：${p.statement}${p.classicQuote?' — *'+p.classicQuote+'*':''}`)
      : ['- 本年暂未新增行为规范。']),
    '',
    '## 四、高光时刻与生活纪念',
    ...(highlights.length||awards.length
      ? [
          ...awards.map(a=>`- 🏆 **${a.title}**（${a.date}）：${a.desc||''}`),
          ...highlights.map(h=>`- ✨ **${h.title}**（${h.date}）：${h.desc||''}${(h.media||[]).length?' · 附件：'+h.media.map(m=>'[['+m.path+']]').join('、'):''}`)
        ]
      : ['- 本年暂未记录高光成果。']),
    '',
    '## 五、亲子往来家书摘录',
    ...(letters.length
      ? letters.slice(-20).map(m=>`- **${m.date} · ${m.direction==='inbound'?'📩 '+m.senderName+'来信':'📤 寄给'+m.recipientName}**《${m.displaySubject||m.subject}》：${String(m.body||'').slice(0,120)}`)
      : ['- 本年暂未产生已发出或收到的亲子书信。']),
    ''
  ];
  return lines.join('\n');
}
