import {domainValidDate, indicatorTarget, occurrenceDates, taskInstanceId} from './domain.mjs';

export function collectIndicatorSeries(state, indicatorId) {
  const points = [], measuredGoals = new Set(), measuredNodes = new Set();
  for (const record of state.records || []) {
    const snapshot = record.sourceSnapshot;
    if (record.validated !== true || !['goal', 'evaluate'].includes(snapshot?.nodeType)) continue;
    const date = record.date;
    if (!domainValidDate(date)) continue;
    const submittedAt = Date.parse(record.completedAt);
    const time = Number.isFinite(submittedAt) ? submittedAt : Date.parse(date + 'T00:00:00');
    for (const metric of record.metrics || []) {
      if (metric.indicatorId !== indicatorId || !Number.isFinite(metric.measurement?.value)) continue;
      const target = indicatorTarget(metric.targetValue, metric.indicatorKind);
      if (!target) continue;
      points.push({recordId: record.id, metricId: metric.id, projectId: record.projectId, nodeId: record.nodeId,
        nodeType: snapshot.nodeType, title: record.title, projectTitle: record.sourceProjectSnapshot?.title,
        date, time, measurementDate: record.measurementDate, target: target.number,
        targetText: metric.targetValue, value: metric.measurement.value, rawScore: metric.measurement.rawScore,
        maxScore: metric.measurement.maxScore, passed: metric.passed});
      measuredNodes.add(record.nodeId);
      if (snapshot.nodeType === 'evaluate' && snapshot.cardPayload?.targetGoalId) {
        measuredGoals.add(snapshot.cardPayload.targetGoalId);
      }
    }
  }
  const plotted = points.filter(point => point.nodeType !== 'goal' || !measuredGoals.has(point.nodeId));
  plotted.sort((a, b) => a.time - b.time);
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
          if (goal) linkedPlans.add(goal.id);
        }
      }
    }
  }
  plans.sort((a, b) => a.date.localeCompare(b.date));
  return {points: plotted, plans};
}

export function earlyEvaluationTargets(state, sourceId, today, edges = []) {
  const project = (state.projects || []).find(p => state.nodesByProject[p.id]?.some(n => n.id === sourceId));
  if (!project || project.isArchived || project.moduleRemoved || ['archived', 'paused', 'ended', 'cancelled'].includes(project.status)) return [];
  const nodes = state.nodesByProject[project.id];
  const source = nodes.find(n => n.id === sourceId);
  if (!isEarlyEvaluationSource(source)) return [];
  const predecessors = new Map(nodes.map(node => [node.id, [...(node.dependencies || [])]]));
  for (const edge of edges) {
    if (predecessors.has(edge.sourceId) && ['前置','依赖','阻塞','包含','派生'].includes(edge.type)) {
      predecessors.get(edge.targetId)?.push(edge.sourceId);
    }
  }
  function follows(id, ancestor, visited = new Set()) {
    if (visited.has(id)) return false;
    visited.add(id);
    return predecessors.get(id)?.some(parent => parent === ancestor || follows(parent, ancestor, visited));
  }
  const targets = [];
  const records=state.records||[];
  for (const evaluation of nodes) {
    if (evaluation.nodeType !== 'evaluate' || evaluation.status === 'archived') continue;
    const [date] = occurrenceDates(evaluation, project, today);
    if (!date || follows(sourceId, evaluation.id)) continue;
    const explicit = follows(evaluation.id, sourceId);
    if (!explicit && predecessors.get(evaluation.id).length) continue;
    if (!occurrenceDates(source, project, null, date).length) continue;
    const id=taskInstanceId(evaluation.id, date);
    if (records.some(record => record.projectId === project.id && record.nodeId === evaluation.id && record.validated)) continue;
    targets.push({id, nodeId:evaluation.id, projectId:project.id, pavilionId:evaluation.pavilionId,
      nodeType:'evaluate', title:evaluation.title, date, status:'ready', earlySourceId:sourceId, acceptance:true});
  }
  return targets.sort((a, b) => a.date.localeCompare(b.date));
}

export function isEarlyEvaluationSource(node) {
  return Boolean(node?.isCheckinNode && node.status !== 'archived' && !['evaluate','text'].includes(node.nodeType));
}
