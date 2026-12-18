import {domainRecordMatchesOccurrence, domainShift, domainValidDate, indicatorTarget, occurrenceDates, taskInstanceId} from './domain.mjs';

export function collectIndicatorSeries(state, indicatorId) {
  const points = [], measuredGoals = new Set(), measuredNodes = new Set();
  for (const record of state.records || []) {
    if (record.validated !== true || !['goal', 'evaluate'].includes(record.sourceSnapshot?.nodeType)) continue;
    for (const metric of record.metrics || []) {
      if (metric.indicatorId !== indicatorId || !Number.isFinite(metric.measurement?.value)) continue;
      const date = record.measurementDate || record.date;
      const target = indicatorTarget(metric.targetValue, metric.indicatorKind);
      if (!domainValidDate(date) || !target) continue;
      points.push({recordId: record.id, metricId: metric.id, projectId: record.projectId, nodeId: record.nodeId,
        title: record.title, projectTitle: record.sourceProjectSnapshot?.title, date, target: target.number,
        targetText: metric.targetValue, value: metric.measurement.value, rawScore: metric.measurement.rawScore,
        maxScore: metric.measurement.maxScore, passed: metric.passed});
      measuredNodes.add(record.nodeId);
      if (record.sourceSnapshot.cardPayload?.targetGoalId) measuredGoals.add(record.sourceSnapshot.cardPayload.targetGoalId);
    }
  }
  points.sort((a, b) => a.date.localeCompare(b.date));
  const plans = [];
  const projects = new Map((state.projects || []).map(p => [p.id, p]));
  for (const nodes of Object.values(state.nodesByProject || {})) {
    const linkedPlans = new Set();
    const goals = nodes.filter(node => node.nodeType === 'goal' && node.status !== 'archived');
    const sorted = [...nodes].sort((a, b) => Number(b.nodeType === 'evaluate') - Number(a.nodeType === 'evaluate'));
    for (const node of sorted) {
      if (!['goal', 'evaluate'].includes(node.nodeType) || node.status === 'archived' || !domainValidDate(node.plannedDate)) continue;
      const project = projects.get(node.projectId);
      if (!project || project.isArchived || project.moduleRemoved || ['archived', 'ended', 'cancelled'].includes(project.status)) continue;
      if (measuredNodes.has(node.id) || measuredGoals.has(node.id) || linkedPlans.has(node.id)) continue;
      const payload = node.cardPayload;
      // A legacy automatic association does not assign an indicator to a card.
      const goal = node.nodeType === 'evaluate' ? goals.find(item => item.id === payload?.targetGoalId) : null;
      const inherited = goal && (payload?.inheritGoalMetrics || !payload?.metrics?.length);
      const metrics = inherited ? goal.cardPayload?.metrics : payload?.metrics;
      for (const metric of metrics || []) {
        if (metric.indicatorId !== indicatorId) continue;
        const target = indicatorTarget(metric.targetValue, metric.indicatorKind);
        if (target) {
          plans.push({nodeId: node.id, projectId: node.projectId, projectTitle: project.title,
            title: node.title, date: node.plannedDate, target: target.number, targetText: metric.targetValue});
          if (inherited) linkedPlans.add(goal.id);
        }
      }
    }
  }
  plans.sort((a, b) => a.date.localeCompare(b.date));
  return {points, plans};
}

export function nodeHasCheckin(state, node) {
  return Boolean(node?.executionRecords?.length || (state.records || []).some(record => record.nodeId === node?.id));
}

export function earlyEvaluationTargets(state, sourceId, today) {
  const project = (state.projects || []).find(p => state.nodesByProject[p.id]?.some(n => n.id === sourceId));
  if (!project || project.isArchived || project.moduleRemoved || ['archived', 'paused', 'ended', 'cancelled'].includes(project.status)) return [];
  const nodes = state.nodesByProject[project.id];
  const source = nodes.find(n => n.id === sourceId);
  if (!source.isCheckinNode || source.status === 'archived' || ['goal', 'evaluate', 'text'].includes(source.nodeType)) return [];
  if (!occurrenceDates(source, project, null, today).length) return [];
  const byId = new Map(nodes.map(node => [node.id, node]));
  function follows(node, ancestor, visited = new Set()) {
    if (!node || visited.has(node.id)) return false;
    visited.add(node.id);
    return (node.dependencies || []).some(id => id === ancestor || follows(byId.get(id), ancestor, visited));
  }
  const targets = [];
  for (const evaluation of nodes) {
    if (evaluation.nodeType !== 'evaluate' || !evaluation.isCheckinNode || evaluation.status === 'archived') continue;
    if (follows(source, evaluation.id) || (evaluation.dependencies?.length && !follows(evaluation, sourceId))) continue;
    const [date] = occurrenceDates(evaluation, project, domainShift(today, 1));
    if (!date || (state.records || []).some(record => record.projectId === project.id && record.validated && domainRecordMatchesOccurrence(record, evaluation.id, date))) continue;
    targets.push({id: taskInstanceId(evaluation.id, date), title: evaluation.title, date});
  }
  return targets.sort((a, b) => a.date.localeCompare(b.date));
}
