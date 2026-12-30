/** schemaVersion 3. The runtime and standalone design implement these contracts. */
export type NodeType = "goal" | "drill" | "habit" | "evaluate" | "review" | "custom" | "text";
export type TaskStatus = "scheduled" | "blocked" | "ready" | "overdue" | "completed" | "attempted";
export type IndicatorKind = "score" | "percent" | "number";
export interface GoalMetric {
  id: string; name: string; targetValue: string; unit?: string;
  indicatorId?: string; indicatorKind?: IndicatorKind;
}
export interface IndicatorDefinition {
  id: string; name: string; subject: string; context: string; unit: string; kind: IndicatorKind; createdAt: string;
}
export interface IndicatorReview {
  id: string; indicatorId: string; date: string; noticed: string; reason: string; action: string;
  projectId: string; actionNodeId: string;
  points: Array<{recordId: string; date: string; value: number; targetText: string; passed: boolean}>;
  media?: Attachment[];
}
/** Presentation state stored with the aggregate, independent of execution facts and undo history. */
export interface CanvasViewport { x: number; y: number; zoom: number; }
export interface CanvasViewports { planning: CanvasViewport | null; projects: Record<string, CanvasViewport>; }
export interface CanvasNavigation { planning: { collapsed: boolean; layoutIndex?: number; freeLayout?: Record<string, { left: string; top: string }> }; projects: Record<string, { collapsed: boolean; collapsedNodeIds?: string[] }>; followChildren?: boolean; }
export interface Attachment {
  id: string; path: string; name: string; type: "image" | "video" | "audio" | "board";
  mime: string; size: number; uploadedAt: string; duration?: number | null;
  source?: "drawing";
}
export interface DomainWorkNode {
  id: string; projectId: string; pavilionId: string; title: string; nodeType: NodeType;
  isCheckinNode: boolean; status: "pending" | "completed" | "archived";
  plannedDate: string; frequency: "once" | "daily" | "weekdays" | "weekly";
  dependencies: string[]; weight: number; canvasPosition: { x: number; y: number };
  groupId: string | null; groupRoot: string | null; createdAt: string; updatedAt: string;
  executionRecords: string[]; readCount: number; lastReadTime: string | null; achievementId: string | null;
  scheduleVersions?: Array<{effectiveFrom: string; plannedDate: string; frequency: "once" | "daily" | "weekdays" | "weekly"}>;
  cardPayload: {
    description: string; plannedMinutes: number; evidenceType: "none" | "text" | "photo" | "video" | "audio" | "drawing";
    metrics: GoalMetric[];
    checklist: Array<{ id: string; title: string; required: boolean }>;
    improvementList: Array<{ id: string; actionItem: string; isChecked: boolean; derivedNodeId?: string }>;
    customFieldsSchema: Array<{ key: string; label: string; type: "text" | "number" | "boolean" | "date"; required: boolean }>;
    textContent: string; acceptanceCriteria: string; targetDeadline: string | null; targetGoalId?: string;
    inheritGoalMetrics?: boolean; indicatorReviewId?: string;
    derivedFrom?: { nodeId: string; recordId: string | null; actionId?: string; actionIds?: string[] };
    principleOrigin?: {id: string; revisionId: string};
    resourceMedia?: Attachment[];
  };
}
export interface TaskInstance {
  id: string; nodeId: string | null; projectId: string | null; bountyId?: string;
  pavilionId: string; title: string; date: string; nodeType: NodeType | "bounty"; status: TaskStatus;
  recordId?: string | null; contract: boolean; historical?: boolean;
}
export interface CheckinRecord {
  id: string; taskInstanceId: string; nodeId: string | null; projectId: string | null; pavilionId: string; bountyId?: string;
  date: string; scheduledDate: string; completedAt: string; title: string; validated: boolean;
  reflection: string; focusSeconds: number; media: Attachment[];
  metricValues?: Record<string, string>; metricConfirmations?: Record<string, boolean>;
  metricMaximums?: Record<string, string>; measurementDate?: string; earlySourceNodeId?: string;
  protectedPredecessorIds?: string[];
  metrics?: Array<GoalMetric & {actual: string; passed: boolean; measurement?: {value: number; rawScore?: number; maxScore?: number}}>;
  checklistResults?: Record<string, boolean>; customFieldValues?: Record<string, string | number | boolean>;
  improvementList?: DomainWorkNode["cardPayload"]["improvementList"];
  sourceSnapshot?: Pick<DomainWorkNode, "title" | "nodeType" | "projectId" | "cardPayload">;
  legacyUnverified?: boolean;
  outcome?: "passed" | "attempted" | "unmet";
  goalAchieved?: boolean;
  assessmentErrors?: string[];
  submissionSignature?: string;
  sourceProjectSnapshot?: {id: string; title: string; pavilionId: string};
}
export interface FamilyPact {
  childName: string; guardianNames: string; version?: number; signedAt: string | null;
  clauses: Array<{ id: string; text: string; actor?: "child" | "guardian" | "together" }>; versions?: FamilyPact[];
}
export interface GrowthObservation {
  id: string; date: string; kind: "self" | "world" | "relationships" | "choice";
  event: string; sourceKind?: "observed" | "reported" | "guess" | "unsure" | "";
  feeling?: string; interpretation?: string; evidence?: string; alternative?: string;
  choice?: string; action?: string; media: Attachment[]; createdAt: string;
  followups: Array<{id: string; date: string; createdAt: string; result: string; understanding: string; nextAction: string; media?: Attachment[]}>;
}
export interface ChildGrowthState {
  schemaVersion: 1; mode: "simple" | "guided" | "reflective";
  observations: GrowthObservation[]; draft: Partial<GrowthObservation> | null;
  indicators?: IndicatorDefinition[]; indicatorReviews?: IndicatorReview[];
  principles?: PersonalPrinciple[]; principleDraft?: Record<string,unknown> | null;
  weeklyReviews: Array<{id: string; weekStart: string; date: string; updatedAt: string;
    noticed: string; changed: string; next: string;
    sourceRefs: Array<{kind: "observation" | "record" | "journal" | "principle"; id: string; date: string}>;
    versions: unknown[]; media?: Attachment[]}>;
}
export interface PersonalPrinciple {
  id: string; revisionId: string; date: string; createdAt: string; updatedAt: string;
  title: string; statement: string; reason: string; question: string;
  step: "gewu"|"zhizhi"|"chengyi"|"zhengxin"|"xiushen"|"qijia"|"zhiguo"|"pingtianxia";
  archived: boolean;
  sourceRefs: Array<{kind: string; id: string; date: string; title: string; status: string}>;
  actionRefs: Array<{requestId: string; projectId: string; nodeId: string; principleRevisionId: string; createdAt: string}>;
  versions: Array<Record<string,unknown>>;
}
export interface InquiryFeedback {id: string; date: string; createdAt: string; status: "unresolved" | "improved" | "resolved" | "new_question" | "resting"; text: string; media?: Attachment[];}
export interface FamilyRepair {
  id: string; clauseId: string; familyVersion: number; actor?: "child" | "guardian" | "together";
  reason: string; date: string; remedyProjectId: string;
  repairStatus?: "planned" | "confirmed"; repairNote?: string; repairConfirmedAt?: string;
  repairConfirmedBy?: {child: boolean; guardian: boolean};
  media?: Attachment[]; repairMedia?: Attachment[];
}
export interface DomainEvent {
  id: string; kind: string; sourceId: string | null; date: string; timestamp: string; text: string;
  projectId?: string; nodeId?: string; recordId?: string;
}
export interface PlanningTemplate {id: string; name: string; createdAt: string; plan: {nodeType: NodeType; frequency: string; isCheckinNode: boolean; [field: string]: unknown};}
export interface ManagementState {schemaVersion: 1; templates: PlanningTemplate[]; projectUndo: Array<{id: string; at: string; changes: Array<{projectId: string; beforeStatus: string; afterStatus: string; afterToken: string}>}>;}
export type PortfolioTheme = "learning" | "life" | "interest" | "health" | "relationships" | "discovery" | "other";
export type PortfolioMoment = "achieved" | "progress" | "trying" | "discovered" | "remember";
export interface PortfolioNote {
  theme?: PortfolioTheme; moment?: PortfolioMoment; interest?: string; meaning?: string; favorite?: boolean; updatedAt?: string;
  versions?: Array<{theme?: PortfolioTheme; moment?: PortfolioMoment; interest?: string; meaning?: string; savedAt?: string}>;
  reflections?: Array<{id: string; date: string; createdAt: string; noticed: string; next: string; media?: Attachment[]}>;
}
export interface PortfolioCollection {
  id: string; date: string; title: string; desc: string; theme: PortfolioTheme; media: Attachment[]; createdAt: string;
  sourceRef: {kind: "observation" | "record" | "journal" | "principle"; id: string; date: string};
  sourceSnapshot: {kind: string; id: string; date: string; title: string; body: string; data: Record<string, unknown>};
}
export interface PortfolioState {
  schemaVersion: 1; items: PortfolioCollection[]; notes: Record<string, PortfolioNote>;
  lastRemoved?: {item: PortfolioCollection; note: PortfolioNote | null};
  lastBatch?: {keys: string[]; before: Array<{key: string; note: PortfolioNote | null}>; after: string};
}
export interface CustomModuleLifecycle {
  isDeleted?: boolean; deletedAt?: string; restoredAt?: string; removalOperationId?: string;
  lifecycleHistory?: Array<{action: "deleted" | "restored"; at: string; projectIds: string[]}>;
}
