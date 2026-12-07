// Weekend 15-minute parent-child co-planning wizard: keeps weekday view calm (1-3 focus items) and Sunday planning intentional.
let weekendWizardState = null;

function openWeekendPlanningWizard() {
  const today = domainDate(), weekStart = growthWeekStart(today), nextMonday = domainShift(weekStart, 7);
  weekendWizardState = { step: 1, nextMonday, draftItems: [{ title: '', pavilion: 'study', frequency: 'once', plannedDate: nextMonday, minutes: 15 }] };
  growthDialog('weekend-planning-wizard', '🗓️ 周末 15 分钟 · 亲子共规划', '<div id="weekend-wizard-body"></div>');
  renderWeekendPlanningWizard();
  return true;
}

function setWeekendWizardStep(step) {
  if (!weekendWizardState) return;
  if (weekendWizardState.step === 2) captureWeekendDraftItems();
  weekendWizardState.step = Math.max(1, Math.min(3, Number(step) || 1));
  renderWeekendPlanningWizard();
}

function captureWeekendDraftItems() {
  if (!weekendWizardState) return;
  const rows = document.querySelectorAll('#weekend-draft-rows .weekend-draft-row');
  if (!rows.length) return;
  weekendWizardState.draftItems = Array.from(rows).map(row => ({
    title: row.querySelector('[data-wk="title"]')?.value || '',
    pavilion: row.querySelector('[data-wk="pavilion"]')?.value || 'study',
    frequency: row.querySelector('[data-wk="frequency"]')?.value || 'once',
    plannedDate: row.querySelector('[data-wk="date"]')?.value || weekendWizardState.nextMonday,
    minutes: Number(row.querySelector('[data-wk="minutes"]')?.value || 15)
  }));
}

function addWeekendDraftRow() {
  if (!weekendWizardState) return;
  captureWeekendDraftItems();
  if (weekendWizardState.draftItems.length >= 3) {
    showIslandToast('7 岁小朋友每周聚焦 1～3 件重点小事最开心，不贪多哦！');
    return false;
  }
  weekendWizardState.draftItems.push({ title: '', pavilion: 'dojo', frequency: 'once', plannedDate: weekendWizardState.nextMonday, minutes: 15 });
  renderWeekendPlanningWizard();
  return true;
}

function removeWeekendDraftRow(idx) {
  if (!weekendWizardState || weekendWizardState.draftItems.length <= 1) return false;
  captureWeekendDraftItems();
  weekendWizardState.draftItems.splice(idx, 1);
  renderWeekendPlanningWizard();
  return true;
}

function commitWeekendPlanningItems() {
  if (!weekendWizardState) return false;
  captureWeekendDraftItems();
  const valid = weekendWizardState.draftItems.map(i => ({ ...i, title: i.title.trim() })).filter(i => i.title.length >= 2);
  if (!valid.length) {
    showIslandToast('至少写下 1 件下周想做的小事（2 字以上），也可以直接跳到下一步。');
    return false;
  }
  const state = getDomainState(), created = [];
  for (const item of valid.slice(0, 3)) {
    const start = domainValidDate(item.plannedDate) ? item.plannedDate : weekendWizardState.nextMonday;
    const end = domainShift(start, 6);
    const pavName = PAVILION_META[item.pavilion]?.name || '成长计划';
    const project = {
      id: domainId('project'),
      title: item.title.slice(0, 30),
      desc: '周末 15 分钟亲子共规划 · 聚焦小目标（' + start + ' ～ ' + end + '）',
      pavilion: item.pavilion,
      category: ({ study: '学业攻坚', dojo: '兴趣特长', cognition: '认知思辨', cultivation: '修身立宪' }[item.pavilion] || pavName),
      startDate: start,
      endDate: end,
      status: 'active',
      completedDays: [],
      isArchived: false,
      createdAt: new Date().toISOString()
    };
    const rawMins = item.minutes === '' || item.minutes === undefined || item.minutes === null ? 15 : Number(item.minutes);
    const safeMins = Number.isFinite(rawMins) ? Math.max(0, Math.min(120, rawMins)) : 15;
    const node = domainNode({
      title: item.title.slice(0, 30),
      nodeType: item.frequency === 'once' ? 'drill' : 'habit',
      frequency: item.frequency,
      plannedDate: start,
      endDate: item.frequency === 'once' ? '' : end,
      isCheckinNode: true,
      evidenceType: 'none',
      cardPayload: {
        description: '周末亲子一起商量的小计划，认真试一试就好。',
        plannedMinutes: safeMins,
        evidenceType: 'none',
        checklist: item.frequency === 'once' ? [] : [{ id: domainId('chk'), title: item.title.slice(0, 30), required: true }]
      }
    }, project);
    syncProjectDerivedDates(project, [node]);
    state.projects.push(project);
    state.nodesByProject[project.id] = [node];
    window.PROJECT_CANVAS_STORE[project.id] = { nodes: [node], edges: [], cardsHtml: '' };
    created.push(project);
  }
  domainEvent('planning.weekend-coplanned', domainId('weekend'), '周末亲子共规划了 ' + created.length + ' 件下周重点小事', { projectIds: created.map(p => p.id) });
  refreshDomainProjections();
  renderGanttChart();
  if (typeof updatePavilionBadges === 'function') updatePavilionBadges();
  weekendWizardState.createdProjects = created;
  weekendWizardState.step = 3;
  showIslandToast('✨ 下周 ' + created.length + ' 件重点小事已放进成长岛！');
  renderWeekendPlanningWizard();
  return created;
}

function renderWeekendPlanningWizard() {
  const host = document.getElementById('weekend-wizard-body');
  if (!host || !weekendWizardState) return;
  const s = weekendWizardState, state = getDomainState(), today = domainDate(), weekStart = growthWeekStart(today);
  const weekRecords = (state.records || []).filter(r => r.date >= weekStart && r.date <= today);
  const weekFocus = Math.floor((weekRecords.reduce((a, r) => a + (Number(r.focusSeconds) || 0), 0) + (growthData().focusSessions || []).filter(f => f.date >= weekStart && f.date <= today).reduce((a, f) => a + (Number(f.focusSeconds ?? f.elapsedSeconds) || 0), 0)) / 60);
  const weekObs = (growthData().observations || []).filter(o => o.date >= weekStart && o.date <= today);
  const unreadMail = typeof familyMailUnreadCount === 'function' ? familyMailUnreadCount() : 0;
  const stepper = '<div class="weekend-stepper">' + [1, 2, 3].map(n => '<button type="button" class="modal-3d-btn parchment" aria-pressed="' + (s.step === n) + '" onclick="setWeekendWizardStep(' + n + ')">' + ({ 1: '1. 本周真实收获', 2: '2. 挑下周 1～3 件小事', 3: '3. 沉淀规范或寄家书' }[n]) + '</button>').join('') + '</div>';

  if (s.step === 1) {
    host.innerHTML = stepper
      + '<div class="weekend-step-card"><h3>🌱 这一周（' + weekStart + ' ～ ' + today + '）我们做了什么</h3>'
      + '<div class="weekend-kpi-grid">'
      + '<div><strong>' + weekRecords.length + '</strong><span>次真实打卡与尝试</span></div>'
      + '<div><strong>' + weekFocus + '</strong><span>分钟真实专注</span></div>'
      + '<div><strong>' + weekObs.length + '</strong><span>条随手观察发现</span></div>'
      + '<div><strong>' + unreadMail + '</strong><span>封未读家长来信</span></div>'
      + '</div>'
      + '<p class="growth-muted">先一起肯定这一周真实的努力（不用挑刺，也不打分）。如果有未读的家长来信，可以先打开亲子信箱一起读一读。</p>'
      + '<div class="mailbox-toolbar">'
      + growthAction('📖 打开每周回看写一句发现', 'closeGrowthDialog(\'weekend-planning-wizard\');openGrowthReview()', true)
      + (unreadMail ? growthAction('📮 先读家长来信 (' + unreadMail + ')', 'closeGrowthDialog(\'weekend-planning-wizard\');openFamilyMailbox()', true) : '')
      + growthAction('下一步：一起挑下周小事 →', 'setWeekendWizardStep(2)')
      + '</div></div>';
    return;
  }

  if (s.step === 2) {
    const pavs = ['study', 'dojo', 'cognition', 'cultivation'].map(id => ({ id, label: (PAVILION_META[id]?.icon || '') + ' ' + (PAVILION_META[id]?.name || id) }));
    host.innerHTML = stepper
      + '<div class="weekend-step-card"><h3>🧭 下周只挑 1～3 件重点小事（防过载）</h3>'
      + '<p class="growth-muted">平日孩子每天只需面对 1～3 张大卡片。把最重要的事留到下周，保持轻松开心才能坚持十年。</p>'
      + '<div id="weekend-draft-rows">' + s.draftItems.map((item, idx) =>
        '<div class="weekend-draft-row"><div class="growth-two-col">'
        + '<label class="growth-field">第 ' + (idx + 1) + ' 件小事<input data-wk="title" type="text" maxlength="30" value="' + escapeIslandText(item.title) + '" placeholder="例如：每天跳绳 5 分钟 / 读 2 页绘本"></label>'
        + '<label class="growth-field">放到哪个场馆<select data-wk="pavilion">' + pavs.map(p => '<option value="' + p.id + '"' + (item.pavilion === p.id ? ' selected' : '') + '>' + escapeIslandText(p.label) + '</option>').join('') + '</select></label>'
        + '</div><div class="growth-two-col">'
        + '<label class="growth-field">开始日期<input data-wk="date" type="date" value="' + escapeIslandText(item.plannedDate) + '"></label>'
        + '<label class="growth-field">频率<select data-wk="frequency"><option value="once"' + (item.frequency === 'once' ? ' selected' : '') + '>一次性尝试</option><option value="daily"' + (item.frequency === 'daily' ? ' selected' : '') + '>每天小习惯</option><option value="weekdays"' + (item.frequency === 'weekdays' ? ' selected' : '') + '>上学日（周一至五）</option></select></label>'
        + '</div>'
        + (s.draftItems.length > 1 ? growthAction('移除这一项', 'removeWeekendDraftRow(' + idx + ')', true) : '')
        + '</div>'
      ).join('') + '</div>'
      + '<div class="mailbox-toolbar">'
      + (s.draftItems.length < 3 ? growthAction('＋ 再加一件（最多 3 件）', 'addWeekendDraftRow()', true) : '')
      + growthAction('✨ 写入下周计划并进入下一步', 'commitWeekendPlanningItems()')
      + growthAction('跳过排期，直接下一步 →', 'setWeekendWizardStep(3)', true)
      + '</div></div>';
    return;
  }

  const createdNames = (s.createdProjects || []).map(p => '《' + p.title + '》').join('、');
  host.innerHTML = stepper
    + '<div class="weekend-step-card"><h3>💌 收尾仪式：写一封周末家书</h3>'
    + (createdNames ? '<p class="mail-relay-pill is-ready">✅ 已为下周安排：' + escapeIslandText(createdNames) + '</p>' : '<p class="growth-muted">周末共规划可以很轻盈：哪怕只聊了十分钟，也已经很棒了。</p>')
    + '<div class="mailbox-toolbar">'
    + growthAction('📮 给爸爸妈妈写一封周末家书', 'closeGrowthDialog(\'weekend-planning-wizard\');openShareItemByMail(' + JSON.stringify({ category: 'share', dialogTitle: '📮 周末小岛家书', subject: '周末小岛共规划与本周分享（' + today + '）', body: '爸爸妈妈好！\n这周我一共留下了 ' + weekRecords.length + ' 次真实打卡记录，累计专注 ' + weekFocus + ' 分钟。' + (createdNames ? '\n下周我准备聚焦这几件小事：' + createdNames + '。' : '') + '\n\n我想对你们说：' }) + ')')
    + growthAction('完成本次周末共规划', 'closeGrowthDialog(\'weekend-planning-wizard\')', true)
    + '</div></div>';
}
