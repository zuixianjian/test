import { safeFileStem } from "../core/GrowthMetrics";
import { attachmentMarkdown } from "../core/domain.mjs";

const names: Record<string, string> = { goal: "目标", drill: "实训", habit: "习惯", evaluate: "目标评估", review: "复盘", custom: "自定义", text: "文本" };
const frequencies: Record<string, string> = { once: "一次", daily: "每日", weekdays: "工作日", weekly: "每周" };

export function personalPrincipleMarkdown(item: any): string {
  const stages: Record<string,string> = {gewu:"格物",zhizhi:"致知",chengyi:"诚意",zhengxin:"正心",xiushen:"修身",qijia:"齐家",zhiguo:"治国",pingtianxia:"平天下",jiafeng:"家风传承"};
  const origins: Record<string,string> = {module_summary:"规划模块沉淀",parent_email:"家长邮件约定",classics_practice:"古籍寻答与实践（历史）",daily_reflection:"日常感悟（历史）"};
  const stageKey = item.stage === "formal" ? "formal" : "probation";
  const stageText = item.archived ? "已收起" : stageKey === "formal" ? "正式行为规范（已实践验证）" : "考察期（待实践验证）";
  const mediaBlock = item.media?.length ? `## 语音与图片留痕\n${mediaMarkdown(item.media)}\n\n` : "";
  return `---\ntype: personal-principle\ngenerated_by: youth-holistic-growth-island\nprinciple_id: ${JSON.stringify(item.id)}\nrevision_id: ${JSON.stringify(item.revisionId)}\nstage: ${JSON.stringify(stageKey)}\nverified_at: ${JSON.stringify(item.verifiedAt || null)}\nformation_origin: ${JSON.stringify(item.formationOrigin || "module_summary")}\nsource_pavilion: ${JSON.stringify(item.sourcePavilion || "")}\n---\n\n# ${item.title}\n\n更新日期：${item.date}；分类维度：${stages[item.step] || item.step}；形成来源：${origins[item.formationOrigin] || "规划模块沉淀"}${item.sourcePavilion ? "（" + item.sourcePavilion + "）" : ""}${item.sourceMailFrom ? "（家长邮箱：" + item.sourceMailFrom + "）" : ""}；状态：${stageText}\n\n${item.statement}\n\n${mediaBlock}${item.classicQuote ? `## 关联寄语\n${item.classicQuote}\n\n` : ""}## 为什么这样想\n${item.reason || "未填写"}\n\n## 还想了解\n${item.question || "未填写"}\n\n## 相关经历\n${lines(item.sourceRefs, r => `- ${r.date} ${r.title}；${r.kind}:${r.id}`)}\n\n## 考察与实践行动\n${lines(item.actionRefs, r => `- 项目ID：${r.projectId}；节点ID：${r.nodeId}；当时理解版本：${r.principleRevisionId}`)}\n\n## 之前的理解\n${lines(item.versions, v => `### ${v.date} ${v.title}\n${v.statement}\n原因：${v.reason || "未填写"}\n理解版本：${v.revisionId}`)}\n\n这是孩子本人沉淀的个人行为规范，家庭共同约定单独保存。修改请回插件；本文件是领域数据的投影。\n`;
}

export function familyMailThreadMarkdown(thread: any, messages: any[] = []): string {
  const cats: Record<string,string> = {bounty:"悬赏契约往来",principle:"行为规范与家风",share:"成长家书"};
  const statuses: Record<string,string> = {queued:"待发送",sending:"发送中",sent:"已真实发出",failed:"发送失败",received:"家长来信"};
  const ordered = [...messages].sort((a, b) => String(a.createdAt || "").localeCompare(String(b.createdAt || "")));
  return `---\ntype: family-mail-thread\ngenerated_by: youth-holistic-growth-island\nthread_id: ${JSON.stringify(thread.id)}\ncategory: ${JSON.stringify(thread.category || "share")}\nbounty_id: ${JSON.stringify(thread.bountyId || "")}\n---\n\n# 📮 ${thread.subject || "亲子书信"}\n\n分类：${cats[thread.category] || thread.category || "成长家书"}${thread.bountyId ? ` · 关联悬赏契约：${thread.bountyId}` : ""}\n\n${ordered.map(m => `## ${m.date || ""} · ${m.direction === "inbound" ? `📩 ${m.senderName || "家长"}来信` : `📤 寄给 ${m.recipientName || "家长"}`}（${statuses[m.status] || m.status}）\n- 发件人：${m.from || m.senderName || "未记录"}\n- 收件人：${m.to || m.recipientName || "未记录"}\n- 远程邮件ID：${m.remoteMessageId || "尚未发出"}\n${m.errorMessage ? `- 发送说明：${m.errorMessage}\n` : ""}\n${m.body || ""}\n\n${m.media?.length ? mediaMarkdown(m.media) + "\n\n" : ""}`).join("\n---\n\n")}\n本文件由亲子邮箱真实往来邮件投影生成，供长期翻阅珍藏。\n`;
}
const evidence: Record<string, string> = { none: "无需附件", text: "文字说明", photo: "照片原件", video: "视频原件", audio: "音频原件", drawing: "画图（原生画板）" };
export const isNoteDate = (value: unknown): value is string => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
export const projectNoteRelativePath = (project: any, dir: string) => `${dir}/02_Projects/${safeFileStem(project.title)}--${safeFileStem(project.id)}.md`;
const lines = (values: any[], render: (value: any) => string) => (values || []).map(render).join("\n") || "未设置";
export function mediaMarkdown(media: any[] = []): string {
  return media.filter(m => m.path).map(m => `- 原件ID: ${m.id || "历史缺失"}；文件: ${m.name || "未命名"}；类型: ${m.mime || m.type || "未知"}；大小: ${m.size ?? "未记录"}字节${m.duration == null ? "" : `；时长: ${m.duration}秒`}\n${attachmentMarkdown(m)}`).join("\n");
}
export function planningMarkdown(data: any): string {
  return (data?.nodes || []).map((node: any) => {
    const p = node.cardPayload || {};
    return `### ${node.title || "未命名节点"}\n节点ID: ${node.id}\n类型: ${names[node.nodeType] || node.nodeType}\n计划日: ${node.plannedDate || "未设置"}\n频次: ${frequencies[node.frequency] || node.frequency || "未设置"}\n分段排期: ${node.scheduleVersions?.length ? node.scheduleVersions.map((v: any) => `${v.effectiveFrom}起：${v.plannedDate}，${frequencies[v.frequency] || v.frequency}`).join("；") : "使用当前计划"}\n加入执行: ${node.isCheckinNode ? "是" : "否"}\n权重: ${node.weight ?? 1}\n前置节点ID: ${(node.dependencies || []).join("、") || "无"}\n所属组/根节点: ${node.groupId || "无"} / ${node.groupRoot || "无"}\n画布位置: ${JSON.stringify(node.canvasPosition || null)}\n计划专注: ${p.plannedMinutes ?? 0}分钟\n物证要求: ${evidence[p.evidenceType] || p.evidenceType || "未设置"}\n\n${p.description || ""}\n\n${p.textContent !== p.description ? p.textContent || "" : ""}\n\n目标指标:\n${lines(p.metrics, m => `- ${m.name}：${m.targetValue}${m.unit && !String(m.targetValue).endsWith(m.unit) ? m.unit : ""}（ID: ${m.id || "历史缺失"}）`)}\n\n验收标准: ${p.acceptanceCriteria || "未设置"}\n\n规划清单:\n${lines(p.checklist, c => `- ${c.title}（${c.required === false ? "选填" : "必需"}；ID: ${c.id}）`)}\n\n规划提升行动:\n${lines(p.improvementList, a => `- ${a.actionItem}（${a.isChecked === false ? "不派生" : "参与派生"}；ID: ${a.id}${a.derivedNodeId ? `；已派生节点: ${a.derivedNodeId}` : ""}）`)}\n\n自定义字段标准:\n${lines(p.customFieldsSchema, f => `- ${f.label}（键: ${f.key}；类型: ${f.type}；${f.required ? "必填" : "选填"}）`)}${p.derivedFrom ? `\n\n派生来源: ${JSON.stringify(p.derivedFrom)}` : ""}`;
  }).join("\n\n") + `\n\n### 节点连线\n${lines(data?.edges, edge => `- ${edge.sourceId} → ${edge.targetId}；${edge.type || "关联"}；${edge.label || "无标签"}（ID: ${edge.id}）`)}`;
}
export function executionMarkdown(record: any): string {
  const p = record.sourceSnapshot?.cardPayload;
  const actual = [
    ...(record.metrics || []).map((m: any) => {
      const measurement = m.measurement;
      const actualValue = measurement ? `${measurement.value}${m.unit || ""}${measurement.maxScore ? ` (${measurement.rawScore}/${measurement.maxScore})` : ""}` : m.actual;
      return `- ${m.name}：目标 ${m.targetValue ?? m.target ?? "历史未记录"}；实测 ${actualValue}；${m.passed === false ? "未通过" : "通过"}${m.indicatorId ? `（指标ID: ${m.indicatorId}）` : ""}`;
    }),
    ...Object.entries(record.checklistResults || {}).map(([id, value]) => `- 清单 ${p?.checklist?.find((c: any) => c.id === id)?.title || id}：${value ? "已履行" : "未履行"}`),
    ...Object.entries(record.customFieldValues || {}).map(([key, value]) => `- ${p?.customFieldsSchema?.find((f: any) => f.key === key)?.label || key}：${value}`),
    ...(record.improvementList || []).map((a: any) => `- 实际提升行动：${a.actionItem}（ID: ${a.id}）`)
  ].join("\n");
  return `### ${record.title || "执行记录"}\n记录ID: ${record.id}\n任务实例ID: ${record.taskInstanceId || record.taskId || "历史缺失"}\n源节点ID: ${record.nodeId || "无"}\n源项目ID: ${record.projectId || "无"}\n源契约ID: ${record.bountyId || "无"}\n计划日: ${record.scheduledDate || record.date || "历史缺失"}\n实际提交日: ${record.date || "历史缺失"}${record.measurementDate ? `\n实际测量日: ${record.measurementDate}` : ""}\n提交时间: ${record.completedAt || "历史缺失"}\n验收: ${record.validated === true ? (record.goalAchieved === false || record.outcome === "unmet" ? "评估完成（目标未达成）" : "通过") : record.outcome === "attempted" ? "真实尝试，未验收通过" : "历史未核验"}\n实际专注: ${record.focusSeconds || 0}秒\n\n${record.reflection || ""}\n\n${actual}\n\n${record.assessmentErrors?.length ? `当时未满足的标准：${record.assessmentErrors.join("；")}\n\n` : ""}${p ? `<details>\n<summary>本次执行采用的规划标准快照</summary>\n\n\`\`\`json\n${JSON.stringify(record.sourceSnapshot, null, 2)}\n\`\`\`\n</details>` : "历史来源标准快照不完整"}\n\n${mediaMarkdown(record.media)}`;
}
export function familyMarkdown(family: any, repairs: any[] = []): string {
  const f = family || {};
  return `---\ntype: family-pact\ngenerated_by: youth-holistic-growth-island\nversion: ${f.version || 0}\nsigned_at: ${JSON.stringify(f.signedAt || null)}\n---\n\n# 家庭共同约定\n\n${f.signedAt ? `孩子：${f.childName}\n监护人：${f.guardianNames}\n签署时间：${f.signedAt}\n版本：${f.version}\n\n${lines(f.clauses, c => `- ${{child:"孩子",guardian:"家长",together:"一起"}[c.actor as string] || "孩子"}：${c.text}（条款ID: ${c.id}）`)}` : "尚未共同签署。经典参考和个人手写笔记不代表家庭已同意的条款。"}\n\n## 沟通与修复\n${lines(repairs, r => `- ${r.date}：${r.reason}；约定版本 ${r.familyVersion}；改善项目ID ${r.remedyProjectId}；${r.repairStatus === "confirmed" ? "双方确认修复" : "尚待共同回看"}；${r.repairNote || ""}\n${mediaMarkdown([...(r.media || []), ...(r.repairMedia || [])])}`)}\n\n本文件由家庭档案导出；修改条款请回插件共同确认并签署新版本。\n`;
}
export function observationMarkdown(item: any): string {
  const fields: Record<string,string> = {feeling:"当时的感受",interpretation:"当时的理解",sourceKind:"信息来源",evidence:"依据",alternative:"其他解释",choice:"选择与影响",action:"想尝试的行动"};
  return `---\ntype: growth-observation\nobservation_id: ${JSON.stringify(item.id)}\ndate: ${item.date}\ntopic: ${JSON.stringify(item.kind)}\n---\n\n# ${item.event || "影像或录音记录"}\n\n${Object.entries(fields).filter(([key])=>item[key]).map(([key,label])=>`## ${label}\n${item[key]}`).join("\n\n")}\n\n## 后来的发现\n${(item.followups || []).map((f:any)=>`### ${f.date}（${f.id}）\n${f.result || ""}\n\n现在的理解：${f.understanding || "未填写"}\n下一步：${f.nextAction || "未填写"}\n\n${mediaMarkdown(f.media)}`).join("\n\n") || "还没有回看，不预设已有结论。"}\n\n${mediaMarkdown(item.media)}\n`;
}
export function weekReviewMarkdown(item: any): string {
  return `---\ntype: growth-week-review\nreview_id: ${JSON.stringify(item.id)}\nweek_start: ${item.weekStart}\n---\n\n# 这一周自己的发现\n\n${item.noticed || ""}\n\n## 想法的变化\n${item.changed || "未填写"}\n\n## 接下来\n${item.next || "未填写"}\n\n${mediaMarkdown(item.media)}\n\n## 保存时的本周记录索引（不代表逐条查看或评价）\n${lines(item.sourceRefs, r=>`- ${r.kind}：${r.id}；${r.date}`)}\n`;
}
export function focusSessionMarkdown(item: any): string {
  const seconds = Number.isFinite(item.focusSeconds) && item.focusSeconds > 0 ? item.focusSeconds : 0;
  return `---\ntype: independent-focus\nfocus_id: ${JSON.stringify(item.id)}\ndate: ${item.date}\nfocus_seconds: ${seconds}\nstarted_at: ${JSON.stringify(item.startedAt || null)}\nended_at: ${JSON.stringify(item.endedAt || null)}\n---\n\n# ${item.title || "一次专注"}\n\n专注时长：${seconds}秒\n\n这是独立专注记录，不代表任何待办已完成。\n\n${mediaMarkdown(item.media)}\n`;
}
