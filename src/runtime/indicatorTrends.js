function indicatorCaption(indicator) {
  return [indicator.subject, indicator.name, indicator.context].filter(Boolean).join(' · ');
}

function indicatorOptions(selected = '') {
  return growthData().indicators.map(item =>
    `<option value="${escapeIslandText(item.id)}"${item.id === selected ? ' selected' : ''}>${escapeIslandText(indicatorCaption(item))}</option>`
  ).join('');
}

function indicatorMetricEditor(metric, mode) {
  return `<div class="indicator-metric-binding"><label>指标库
    <select aria-label="选用已有指标" data-indicator-choice ${mode === 'creator' ? 'data-row-field="indicatorId"' : ''} onchange="applyIndicatorChoice(this)">
      <option value="">仅用于当前卡片</option>${indicatorOptions(metric.indicatorId)}
    </select></label>
    <button type="button" class="ui-btn" onclick="openIndicatorDefinition(this)">新建指标</button></div>`;
}

function applyIndicatorChoice(select) {
  const indicator = growthData().indicators.find(item => item.id === select.value);
  const row = select.closest('.domain-list-row,.node-creator-list-row');
  const name = row?.querySelector('.domain-item-label,[data-row-field="name"]');
  if (indicator && name && !name.value.trim()) name.value = indicator.name;
  const target = row?.querySelector('.domain-item-target,[data-row-field="targetValue"]');
  if(target&&indicator){
    target.placeholder=indicator.kind==='number'?'数字目标，例如 ≥10':'得分率或百分比目标，例如 ≥85%';
    target.title=indicatorCaption(indicator)+(indicator.unit?' · 单位 '+indicator.unit:'');
  }
}

function prepareIndicatorMetrics(metrics) {
  const seen = new Set();
  for (const metric of metrics) {
    if (!metric.indicatorId) {
      delete metric.indicatorId;
      delete metric.indicatorKind;
      continue;
    }
    const indicator = growthData().indicators.find(item => item.id === metric.indicatorId);
    if (!indicator) return '指标已不可用，请重新选择。';
    if (seen.has(indicator.id)) return '同一张卡片只需选用一次「' + indicatorCaption(indicator) + '」。';
    if (!indicatorTarget(metric.targetValue, indicator.kind)) {
      return '请填写「' + indicator.name + '」的数字目标。得分率或百分比使用 0 到 100，例如 ≥85%。';
    }
    seen.add(indicator.id);
    metric.name = metric.name.trim() || indicator.name;
    metric.indicatorKind = indicator.kind;
    metric.unit = indicator.unit;
  }
  return '';
}

function openIndicatorLibrary(nodeId = '') {
  const node = nodeId && getDomainNode(nodeId);
  const items = growthData().indicators;
  const canBind = node?.nodeType === 'goal' && !isNodeCheckinLocked(node) && !evidenceSession;
  const nodeArg = JSON.stringify(node?.id || '');
  const rows = items.map(item => {
    const args = nodeArg + ',' + JSON.stringify(item.id);
    const selected = node?.cardPayload?.metrics?.some(metric => metric.indicatorId === item.id);
    const kind = {score:'考试得分与满分',percent:'百分比',number:'数值'}[item.kind];
    const attach = canBind ? growthAction(selected?'编辑卡片目标值':'选用并填写目标值','openGoalIndicatorBinding('+args+')',true) : '';
    return '<article class="growth-story-card indicator-library-row"><div><h3>'+escapeIslandText(indicatorCaption(item))+'</h3><small>'+escapeIslandText(kind+(item.unit?' · '+item.unit:''))+'</small></div>'+
      '<div class="indicator-library-actions">'+attach+growthAction('编辑指标','openIndicatorDefinition(null,'+args+')',true)+'</div></article>';
  }).join('');
  growthDialog('indicator-library','指标库',
    (node ? '<p>目标卡 · '+escapeIslandText(node.title)+'</p>' : '')+
    growthAction('新建指标','openIndicatorDefinition(null,'+nodeArg+')')+
    (rows || '<p>指标库还没有内容。新建指标后，可在多张卡片上选用。</p>'));
  return true;
}

function openGoalIndicatorBinding(nodeId, indicatorId) {
  const node = getDomainNode(nodeId);
  if (node?.nodeType !== 'goal' || node.projectId !== window.currentTertiaryProjId || !planningNodeEditable(nodeId)) return false;
  closeGrowthDialog('indicator-library');
  return editDomainList(nodeId,'metrics',indicatorId);
}

function indicatorUsed(id) {
  const state = getDomainState();
  return Object.values(state.nodesByProject).some(nodes => nodes.some(node => node.cardPayload.metrics?.some(metric => metric.indicatorId === id))) ||
    state.records.some(record => record.metrics?.some(metric => metric.indicatorId === id) ||
      record.sourceSnapshot?.cardPayload?.metrics?.some(metric => metric.indicatorId === id));
}

function openIndicatorDefinition(button, nodeId, indicatorId = '') {
  const select = button?.closest('.indicator-metric-binding')?.querySelector('select');
  const current = indicatorId && growthData().indicators.find(item => item.id === indicatorId);
  if (indicatorId && !current) return false;
  const locked = current && indicatorUsed(indicatorId);
  const contextFields=growthInput('indicator-subject', '学科或主题（选填）', current?.subject || '', 'text') +
    growthInput('indicator-context', '考试类型或测量口径（选填）', current?.context || '', 'text') +
    growthInput('indicator-unit', '数值单位（选填，例如 次、分钟）', current?.kind==='number'?current.unit:'', 'text');
  const modal = growthDialog('indicator-definition', current?'编辑指标':'新建可复用指标',
    growthInput('indicator-name', '测量什么', current?.name || '', 'text') +
    '<label class="growth-field">记录方式<select id="indicator-kind"'+(locked?' disabled':'')+'><option value="score">考试得分与满分（按得分率比较）</option><option value="percent">百分比</option><option value="number">其他数值</option></select></label>' +
    (isChildSimpleMode()?childInputDetails('补充学科、考试类型或单位（选填）',contextFields,Boolean(current?.subject||current?.context||current?.kind==='number'&&current.unit)):contextFields)+
    (locked?'<p class="growth-muted">已有卡片或记录使用这个指标，记录方式和单位已固定。</p>':'')+
    '<p id="indicator-definition-error" role="alert"></p>' + growthAction('保存指标', 'saveIndicatorDefinition()'));
  modal.__indicatorSelect = select;
  modal.__libraryNodeId = nodeId;
  modal.__indicatorId = indicatorId;
  if(current)modal.querySelector('#indicator-kind').value=current.kind;
  if(locked)modal.querySelector('#indicator-unit').disabled=true;
  modal.querySelector('#indicator-name').focus();
}

function saveIndicatorDefinition() {
  const modal = document.getElementById('indicator-definition');
  if (!modal) return false;
  const read = key => modal.querySelector('#indicator-' + key).value.trim();
  const name = read('name'), subject = read('subject'), context = read('context'), kind = read('kind');
  const unit = kind === 'number' ? read('unit') : '%';
  const error = modal.querySelector('#indicator-definition-error');
  if (!name || name.length > 50 || subject.length > 30 || context.length > 50 || unit.length > 12 || !['score', 'percent', 'number'].includes(kind)) {
    error.textContent = '请填写指标名称，并缩短过长的学科、口径或单位。';
    return false;
  }
  const items = growthData().indicators;
  const current = modal.__indicatorId && items.find(item => item.id === modal.__indicatorId);
  if (modal.__indicatorId && (!current || (indicatorUsed(current.id) && (kind !== current.kind || unit !== current.unit)))) {
    error.textContent = '指标已被使用或数据已变化，无法更改计量方式或单位。';
    return false;
  }
  const same = items.find(item => item.id !== current?.id && ['name', 'subject', 'context', 'unit'].every(key =>
    String(item[key] || '').normalize('NFKC').trim().toLowerCase() === {name, subject, context, unit}[key].normalize('NFKC').toLowerCase()) && item.kind === kind);
  if(current && same){
    error.textContent='指标库中已有同名且口径相同的指标。';
    return false;
  }
  const indicator = current || same || {id: domainId('indicator'), name, subject, context, kind, unit, createdAt: new Date().toISOString()};
  if(current){
    Object.assign(current,{name,subject,context,kind,unit});
    if(window.currentTertiaryProjId){
      saveCurrentProjectCanvasSnapshot();
      renderDomainCanvas(window.currentTertiaryProjId);
    }
    notifyIslandStateChanged();
  }else if (!same) {
    items.push(indicator);
    notifyIslandStateChanged();
  }
  const select = modal.__indicatorSelect;
  closeGrowthDialog('indicator-definition');
  if (select?.isConnected) {
    for (const field of document.querySelectorAll('[data-indicator-choice]')) {
      const value = field === select ? indicator.id : field.value;
      field.innerHTML = '<option value="">仅用于当前卡片</option>' + indicatorOptions(value);
      field.value = value;
    }
    applyIndicatorChoice(select);
  } else if (modal.__libraryNodeId !== undefined) {
    openIndicatorLibrary(modal.__libraryNodeId);
  } else openIndicatorTrends(indicator.id);
  return indicator;
}

function indicatorExecutionFields(metric, saved, draft) {
  const current = saved || draft;
  const key = escapeIslandText(metric.id);
  const label = escapeIslandText(metric.name + '（目标 ' + metric.targetValue + '）');
  const actual = escapeIslandText(current.metricValues?.[metric.id] ?? current.metrics?.find(item => item.id === metric.id)?.measurement?.rawScore ?? '');
  if (metric.indicatorKind === 'score') {
    return `<div class="growth-two-col"><label>${label} · 得分<input type="number" step="any" min="0" class="domain-metric-value" data-key="${key}" value="${actual}"></label>
      <label>满分<input type="number" step="any" min="0.01" class="domain-metric-maximum" data-key="${key}" value="${escapeIslandText(current.metricMaximums?.[metric.id] ?? '')}"></label></div>`;
  }
  return `<label>${label} · 实测${metric.unit ? '（' + escapeIslandText(metric.unit) + '）' : ''}<input type="number" step="any" class="domain-metric-value" data-key="${key}" value="${actual}"></label>`;
}

function indicatorNumber(value) {
  return Number(value.toFixed(2)).toString();
}

function paintIndicatorChart(container, series, indicator) {
  const {points} = series;
  if (!points.length) {
    container.textContent = '还没有已打卡的评估结果。提交评估后，目标值和实测值会一起显示在打卡时间上。';
    return;
  }
  const canvas = document.createElement('canvas');
  canvas.className = 'indicator-chart';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', '横轴为评估打卡时间。实测为实线，目标为虚线。具体数值见下方明细。');
  container.appendChild(canvas);
  const width = Math.max(260, canvas.clientWidth), height = 244, scale = window.devicePixelRatio || 1;
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.scale(scale, scale);
  const values = points.flatMap(point => [point.value, point.target]);
  let min = indicator.kind === 'number' ? Math.floor(Math.min(...values)) : 0;
  let max = indicator.kind === 'number' ? Math.ceil(Math.max(...values)) : 100;
  if (min === max) { min -= 1; max += 1; }
  const step = Math.max(1, Math.ceil((max - min) / 4));
  const ticks = Array.from({length: Math.ceil((max - min) / step) + 1}, (_, index) => min + index * step);
  max = ticks.at(-1);
  const tickLabels = ticks.map(value => String(value) + (indicator.unit === '%' ? '%' : ''));
  ctx.font = '11px sans-serif';
  const axisWidth = Math.max(45, ...tickLabels.map(label => ctx.measureText(label).width + 12));
  const area = {left: Math.min(axisWidth, width / 3), right: width - 25, top: 19, bottom: height - 30};
  const first = points[0], last = points.at(-1), span = last.time - first.time;
  const x = time => area.left + (area.right - area.left) * (span ? (time - first.time) / span : 0.5);
  const y = value => area.bottom - (area.bottom - area.top) * (value - min) / (max - min);
  ctx.fillStyle = '#69563f';
  ctx.textAlign = 'right';
  for (const [index, value] of ticks.entries()) {
    ctx.strokeStyle = '#e8ddcb';
    ctx.beginPath(); ctx.moveTo(area.left, y(value)); ctx.lineTo(area.right, y(value)); ctx.stroke();
    ctx.fillText(tickLabels[index], area.left - 6, y(value) + 4);
  }
  ctx.textAlign = 'center';
  const showClock = span && first.date === last.date;
  const clock = time => new Date(time).toLocaleTimeString('zh-CN', {hour:'2-digit', minute:'2-digit', second:'2-digit', hour12:false});
  for (const point of span ? [first, last] : [first]) {
    const label = showClock ? point.date.slice(5) + ' ' + clock(point.time) : point.date;
    const margin = ctx.measureText(label).width / 2 + 4;
    ctx.fillText(label, Math.max(margin, Math.min(width - margin, x(point.time))), height - 7);
  }
  function draw(field, color, dashed) {
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2;
    ctx.setLineDash(dashed ? [5, 4] : []);
    ctx.beginPath();
    points.forEach((item, index) => index ? ctx.lineTo(x(item.time), y(item[field])) : ctx.moveTo(x(item.time), y(item[field])));
    ctx.stroke();
    ctx.setLineDash([]);
    for (const item of points) {
      ctx.beginPath(); ctx.arc(x(item.time), y(item[field]), 4, 0, Math.PI * 2); ctx.fill();
    }
  }
  draw('target', '#aa6427', true);
  draw('value', '#267364', false);
  canvas.onclick = event => {
    const rect = canvas.getBoundingClientRect();
    const px = (event.clientX - rect.left) * width / rect.width;
    const py = (event.clientY - rect.top) * height / rect.height;
    const hit = points.map((point, i) => ({i, distance: Math.hypot(px - x(point.time), py - y(point.value))})).sort((a, b) => a.distance - b.distance)[0];
    if (hit?.distance < 16) {
      const detail = document.getElementById('indicator-point-' + hit.i);
      detail?.scrollIntoView({block: 'nearest'});
      detail?.querySelector('button')?.focus({preventScroll: true});
    }
  };
}

function openIndicatorTrends(indicatorId = '') {
  const items = growthData().indicators;
  const indicator = items.find(item => item.id === indicatorId) || items[0];
  const modal = growthDialog('indicator-trends', '指标趋势',
    (indicator ? `<label class="growth-field">选择指标<select id="indicator-trend-choice" onchange="openIndicatorTrends(this.value)">${indicatorOptions(indicator.id)}</select></label>` : '') +
    growthAction('维护指标库', 'openIndicatorLibrary()', true) + '<div id="indicator-trend-content"></div>');
  if (!indicator) {
    modal.querySelector('#indicator-trend-content').textContent = '目标卡和评估卡可以选用同一个指标，历次实测就会汇总到这里。';
    return true;
  }
  const series = collectIndicatorSeries(getDomainState(), indicator.id);
  const where = item => escapeIslandText([item.projectTitle, item.title].filter(Boolean).join(' · '));
  const unit = indicator.unit ? ' ' + indicator.unit : '';
  const actual = point => escapeIslandText(indicatorNumber(point.value) + unit + (point.maxScore ? '（' + point.rawScore + '/' + point.maxScore + '）' : ''));
  const content = modal.querySelector('#indicator-trend-content');
  content.innerHTML = '<p class="indicator-legend"><span>实线 · 实测</span><span>虚线 · 目标</span><span>横轴 · 评估打卡时间</span></p><div id="indicator-chart-host"></div>' +
    (series.points.length ? '<h3>评估明细</h3><p>选择一到两次评估发起复盘。</p>' + series.points.map((point, index) =>
      `<article class="growth-story-card indicator-point" id="indicator-point-${index}"><label><input type="checkbox" data-indicator-record="${escapeIslandText(point.recordId)}"> ${point.date} · ${actual(point)} · ${point.passed ? '已达成' : '未达成'}</label>
      <p>${where(point)} · 当时目标 ${escapeIslandText(point.targetText)}${point.measurementDate && point.measurementDate !== point.date ? ' · 实际测量日 ' + escapeIslandText(point.measurementDate) : ''}</p>${growthAction('查看原评估', 'openDomainRecord(' + JSON.stringify(point.recordId) + ')', true)}</article>`).join('') +
      growthAction('用所选评估发起复盘', 'openIndicatorReview(' + JSON.stringify(indicator.id) + ')') : '') +
    (series.plans.length ? '<h3>尚未评估的目标</h3>' + series.plans.map(plan =>
      `<article class="growth-story-card"><p>${plan.date} · ${where(plan)} · 目标 ${escapeIslandText(plan.targetText)}</p>${growthAction('查看目标卡', 'closeGrowthDialog("indicator-trends");jumpToDomainSource(' + JSON.stringify(plan.projectId) + ',' + JSON.stringify(plan.nodeId) + ')', true)}</article>`).join('') : '') +
    '<div id="indicator-trend-error" role="alert"></div><div id="indicator-past-reviews"></div>';
  paintIndicatorChart(content.querySelector('#indicator-chart-host'), series, indicator);
  renderIndicatorReviewHistory(indicator.id);
  return true;
}

function planningIndicatorTrendButton(node) {
  return `<button type="button" class="node-trend-action" onclick="event.stopPropagation();openNodeIndicatorTrends(${escapeIslandText(JSON.stringify(node.id))})">指标趋势</button>`;
}

function openNodeIndicatorTrends(id) {
  const node = getDomainNode(id);
  if (!node || !['goal','evaluate'].includes(node.nodeType)) return false;
  const saved = getDomainState().records.slice().reverse().find(record => record.nodeId === id && record.projectId === node.projectId && record.validated);
  const metrics = freezeExecutionPlanning(node, saved)?.cardPayload?.metrics || [];
  const choices = new Map();
  const known = new Set(growthData().indicators.map(item => item.id));
  for (const metric of metrics) {
    if (known.has(metric.indicatorId)) choices.set(metric.indicatorId, {id:metric.indicatorId,name:metric.name});
  }
  if (choices.size) return openPlanningIndicatorTrends([...choices.values()]);

  const editable = !isNodeCheckinLocked(node) && !evidenceSession;
  const goal = node.nodeType === 'evaluate' ? resolveEvaluateGoalSource(node) : null;
  const source = goal && (node.cardPayload.inheritGoalMetrics || !node.cardPayload.metrics.length) ? goal : node;
  const edit = editable && !isNodeCheckinLocked(source)
    ? growthAction('去关联指标','closeGrowthDialog("indicator-card-choice");jumpToDomainSource('+JSON.stringify(source.projectId)+','+JSON.stringify(source.id)+');editDomainList('+JSON.stringify(source.id)+',"metrics")',true)
    : '';
  growthDialog('indicator-card-choice','指标趋势','<p>这张卡片还没有关联可汇总的指标。给目标选用同一个指标后，就能在一张图上比较历次结果。</p>'+edit+
    growthAction('查看指标库','closeGrowthDialog("indicator-card-choice");openIndicatorLibrary('+JSON.stringify(node.id)+')'));
  return true;
}

function openPlanningIndicatorTrends(metrics) {
  if (metrics.length === 1) return openIndicatorTrends(metrics[0].id);
  growthDialog('indicator-card-choice', '选择要查看的指标', metrics.map(metric =>
    growthAction(metric.name, 'closeGrowthDialog("indicator-card-choice");openIndicatorTrends(' + JSON.stringify(metric.id) + ')', true)).join(''));
  return true;
}

function renderIndicatorReviewHistory(indicatorId) {
  const element = document.getElementById('indicator-past-reviews');
  if (!element) return;
  const reviews = growthData().indicatorReviews.filter(review => review.indicatorId === indicatorId).slice().reverse();
  if (!reviews.length) { element.replaceChildren(); return; }
  element.innerHTML = '<h3>以前的复盘与行动</h3>' + reviews.map(review => {
    const links = growthReadOnlyMedia(review.media) + review.points.map(point => growthAction(point.date + ' · 查看评估', 'openDomainRecord(' + JSON.stringify(point.recordId) + ')', true)).join('');
    const node = getDomainNode(review.actionNodeId);
    const count = getDomainState().records.filter(record => record.nodeId === review.actionNodeId && record.validated).length;
    const actionLabel = review.actionNodeId?'行动 · ' + review.action + ' · ' + (count ? '已打卡 ' + count + ' 次' : node ? '尚未打卡' : '规划已移除'):'';
    const actionLink = node ? growthAction('查看行动卡', 'closeGrowthDialog("indicator-trends");jumpToDomainSource(' + JSON.stringify(node.projectId) + ',' + JSON.stringify(node.id) + ')', true) : '';
    const recordLink = count ? growthAction('查看行动记录', 'openDomainRecord(' + JSON.stringify(getDomainState().records.find(record => record.nodeId === review.actionNodeId && record.validated).id) + ')', true) : '';
    const planLater=!review.actionNodeId?growthAction('安排下一步','openIndicatorReview('+JSON.stringify(indicatorId)+',"",'+JSON.stringify(review.id)+')',true):'';
    return `<article class="growth-story-card"><h4>${review.date} · ${escapeIslandText(review.noticed||'评估回看')}</h4>${review.reason?'<p>可能的原因 '+escapeIslandText(review.reason)+'</p>':''}${actionLabel?'<p>'+escapeIslandText(actionLabel)+'</p>':''}${links}${actionLink}${recordLink}${planLater}</article>`;
  }).join('');
}

function activeIndicatorReviewProjects() {
  return getDomainState().projects.filter(p => !p.isArchived && !p.moduleRemoved && !['archived', 'paused', 'ended', 'cancelled'].includes(p.status));
}

function openIndicatorReview(indicatorId, recordId = '', reviewId='') {
  const previous=reviewId&&growthData().indicatorReviews.find(review=>review.id===reviewId&&review.indicatorId===indicatorId&&!review.actionNodeId);
  if(reviewId&&!previous)return false;
  const selected = recordId ? [recordId] : [...document.querySelectorAll('#indicator-trends [data-indicator-record]:checked')].map(input => input.dataset.indicatorRecord);
  const points = previous?.points||collectIndicatorSeries(getDomainState(), indicatorId).points.filter(point => selected.includes(point.recordId));
  if (points.length < 1 || points.length > 2) {
    const error = document.getElementById('indicator-trend-error');
    if (error) error.textContent = '请选择一到两次评估。';
    return false;
  }
  const projects = activeIndicatorReviewProjects(), preferred = points.at(-1).projectId;
  const preferredProject=projects.find(project=>project.id===preferred);
  const newProjectTitle=('继续练习 · '+points.at(-1).title).slice(0,30);
  const planning=growthInput('indicator-review-action','下一次想试什么？', '')+
    '<label class="growth-field">放在哪个项目？<select id="indicator-review-project" onchange="document.getElementById(\'indicator-review-new-project\').hidden=this.value!==\'new\'">' + projects.map(p =>
      `<option value="${escapeIslandText(p.id)}"${p.id === preferredProject?.id ? ' selected' : ''}>${escapeIslandText(p.title)}</option>`).join('') + '<option value="new"'+(preferredProject?'':' selected')+'>新建学习项目</option></select></label>' +
    '<div id="indicator-review-new-project"'+(preferredProject?' hidden':'')+'>'+growthInput('indicator-review-project-title','新项目名称',newProjectTitle,'text')+'</div>' +
    growthInput('indicator-review-date','哪一天试？',domainDate(),'date');
  const modal = growthDialog('indicator-review', '用评估结果发起复盘',
    '<ul>' + points.map(point => '<li>' + escapeIslandText(point.date + ' · ' + point.title + ' · 实测 ' + indicatorNumber(point.value) + ' · 目标 ' + point.targetText) + '</li>').join('') + '</ul>' +
    growthInput('indicator-review-noticed','看到结果，你想记住什么？',previous?.noticed||'')+
    childInputDetails('补充原因（选填）',growthInput('indicator-review-reason','你觉得为什么？',previous?.reason||''),Boolean(previous?.reason))+
    growthReadOnlyMedia(previous?.media)+recordDrawingControls('indicator-review-boards')+
    childInputDetails('安排下一步（选填）',planning,Boolean(previous))+
    '<p id="indicator-review-error" role="alert"></p>'+growthAction('保存回看','saveIndicatorReview()'));
  modal.__indicatorReview = {indicatorId,points,previous};
  if(previous)modal.querySelector('#indicator-review-action').focus();
  return true;
}

function saveIndicatorReview() {
  const modal = document.getElementById('indicator-review');
  if (!modal?.__indicatorReview || modal.__indicatorReview.saving) return false;
  const draft = modal.__indicatorReview;
  const read = name => modal.querySelector('#indicator-review-' + name).value.trim();
  const noticed = read('noticed'), reason = read('reason'), action = read('action'), date = read('date');
  const selection=read('project'), newTitle=read('project-title'), creating=selection==='new';
  let project = activeIndicatorReviewProjects().find(p => p.id === selection);
  const error = modal.querySelector('#indicator-review-error');
  const media=[...(draft.previous?.media||[]),...recordDraftBoards('indicator-review-boards')];
  if(!noticed&&!reason&&!action&&!media.length){error.textContent='写下一句发现、画一张图，或记下一个想试的办法。';return false;}
  const id=draft.previous?.id||domainId('indicator-review');
  const review={id,indicatorId:draft.indicatorId,points:draft.points,noticed,reason,action,actionNodeId:'',projectId:'',date:draft.previous?.date||domainDate(),media};
  const saveReview=()=>{
    if(draft.previous)Object.assign(draft.previous,review);
    else growthData().indicatorReviews.push(review);
  };
  if(!action){
    saveReview();
    domainEvent('indicator.review',id,'保存了一次指标回看');
    closeGrowthDialog('indicator-review');
    renderIndicatorReviewHistory(draft.indicatorId);
    showIslandToast('已经记下这次回看。');
    return true;
  }
  const validProject=creating?newTitle.length>=2&&newTitle.length<=30:Boolean(project);
  if (action.length < 2 || !validProject || !domainValidDate(date) || date < domainDate()) {
    error.textContent = action.length<2?'请把想试的办法写清楚。':!validProject?'请选择项目，或给新项目起一个 2～30 字的名字。':'请选择今天或以后的日期。';
    return false;
  }
  draft.saving = true;
  const actionNodeId = domainId('node');
  const state=getDomainState();
  if(creating){
    project={id:domainId('project'),title:newTitle,pavilion:'study',category:PAVILION_META.study.cat,
      startDate:date,endDate:date,completedDays:[],isArchived:false,createdAt:new Date().toISOString()};
    state.projects.push(project);
    state.nodesByProject[project.id]=[];
    window.PROJECT_CANVAS_STORE[project.id]={nodes:state.nodesByProject[project.id],edges:[],cardsHtml:''};
  }
  enterTertiaryWorkspace(project.id);
  const card = createTertiaryCustomPlanningCard({id: actionNodeId, nodeType: 'habit', title: action.slice(0, 30),
    plannedDate: date, frequency: 'once', evidenceType: 'none', checklistItems: [action],
    cardPayload: {description: [noticed,reason&&'可能的原因：'+reason].filter(Boolean).join('\n'), indicatorReviewId: id}});
  if (!card) {
    if(creating){
      state.projects.splice(state.projects.indexOf(project),1);
      delete state.nodesByProject[project.id];
      delete window.PROJECT_CANVAS_STORE[project.id];
      window.currentTertiaryProjId=null;
      enterSecondaryWorkspace('study','gantt');
    }
    draft.saving = false;
    error.textContent = '未能添加行动，请返回项目后重试。';
    return false;
  }
  Object.assign(review,{actionNodeId,projectId:project.id});
  saveReview();
  domainEvent('indicator.review', id, '保存指标复盘并安排《' + action.slice(0, 30) + '》', {projectId: project.id, nodeId: actionNodeId});
  closeGrowthDialog('indicator-review');
  closeGrowthDialog('indicator-trends');
  jumpToDomainSource(project.id, actionNodeId);
  return true;
}

function availableEarlyEvaluations(nodeId, today = domainDate()) {
  if (!nodeId) return [];
  const node = getDomainNode(nodeId);
  return node ? earlyEvaluationTargets(getDomainState(), nodeId, today, window.PROJECT_CANVAS_STORE[node.projectId]?.edges || []) : [];
}

function earlyEvaluationButton(nodeId, className = 'node-secondary-action') {
  if (!nodeId || !isEarlyEvaluationSource(getDomainNode(nodeId))) return '';
  return `<button type="button" class="${className} early-evaluation-launcher" onclick="event.stopPropagation();showEarlyEvaluationChoices(${escapeIslandText(JSON.stringify(nodeId))})">提前评估</button>`;
}

function showEarlyEvaluationChoices(sourceId = '') {
  const state = getDomainState();
  const source = sourceId && getDomainNode(sourceId);
  const project = state.projects.find(p => p.id === (source?.projectId || window.currentTertiaryProjId));
  if (!project) return false;
  const nodes = state.nodesByProject[project.id] || [];
  if (source && availableEarlyEvaluations(sourceId).length) return openEarlyEvaluation(sourceId);
  if (!source) {
    const choices = new Map();
    for (const node of nodes.filter(isEarlyEvaluationSource)) {
      for (const task of availableEarlyEvaluations(node.id)) {
        if (!choices.has(task.id)) choices.set(task.id, task);
      }
    }
    if (choices.size) {
      growthDialog('early-evaluation-choice','选择要提前评估的目标',[...choices.values()].map(task =>
        growthAction(task.title+' · 计划 '+task.date,'openEarlyEvaluation('+JSON.stringify(task.earlySourceId)+','+JSON.stringify(task.id)+')',true)).join(''));
      return true;
    }
  }
  const today = domainDate(), records = state.records;
  const evaluations = nodes.filter(node => node.nodeType === 'evaluate' && node.status !== 'archived');
  let message;
  let action = '';
  if (project.isArchived || project.moduleRemoved || ['archived','paused','ended','cancelled'].includes(project.status)) {
    message = '项目当前已暂停、结束或归档。恢复项目后可提前评估。';
  } else if (!evaluations.length) {
    message = '这个项目还没有目标评估卡片。请先在脑图里新增「目标评估」，选择对应目标并设置评估日期。';
    if (!evidenceSession && window.currentTertiaryProjId === project.id) {
      action = growthAction('新增目标评估','closeGrowthDialog("early-evaluation-choice");openNodeCreator();selectNodeCreatorType("evaluate")');
    }
  } else if (!evaluations.some(node => !records.some(r => r.nodeId === node.id && r.projectId === project.id && r.validated))) {
    message = '这个项目的目标评估都已提交。';
  } else if (!evaluations.some(node => occurrenceDates(node, project, today).length && !records.some(r => r.nodeId === node.id && r.projectId === project.id && r.validated))) {
    message = '尚未提交的评估已过计划日。可以在规划中调整评估日期。';
  } else {
    message = source ? '这张打卡卡片当前没有可提前提交的后续评估。请检查评估卡的日期和前置关系。'
      : '请在脑图中添加前序打卡卡片，或检查现有卡片与评估卡的日期和前置关系。';
  }
  growthDialog('early-evaluation-choice','提前评估','<p>'+escapeIslandText(message)+'</p>'+action);
  return true;
}

function openEarlyEvaluation(sourceId, selectedId = '') {
  const options = availableEarlyEvaluations(sourceId);
  if (!options.length) { showIslandToast('当前没有可提前评估的后续目标。'); return false; }
  if (selectedId || options.length === 1) {
    const task = options.find(item => item.id === selectedId) || (!selectedId ? options[0] : null);
    if (!task) return false;
    closeGrowthDialog('early-evaluation-choice');
    return openDomainTask(task.id, sourceId);
  }
  growthDialog('early-evaluation-choice', '选择要提前评估的目标', options.map(task =>
    growthAction(task.title + ' · 原计划 ' + task.date, 'openEarlyEvaluation(' + JSON.stringify(sourceId) + ',' + JSON.stringify(task.id) + ')', true)).join(''));
  return true;
}
