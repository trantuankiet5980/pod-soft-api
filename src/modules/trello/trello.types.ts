// ── Trello API Types ──

export interface TrelloLabel {
  id: string;
  name: string;
  color: string;
}

export interface TrelloMember {
  id: string;
  fullName: string;
  username: string;
  initials: string;
  avatarUrl: string | null;
}

export interface TrelloCheckItem {
  id: string;
  name: string;
  state: "complete" | "incomplete";
}

export interface TrelloChecklist {
  id: string;
  name: string;
  checkItems: TrelloCheckItem[];
}

export interface TrelloWorkspace {
  id: string;
  name: string;
  displayName: string;
  url: string;
}

export interface TrelloBoard {
  id: string;
  name: string;
  desc: string;
  url: string;
  closed: boolean;
  workspaceId: string;
  prefs?: {
    backgroundColor?: string;
    backgroundImage?: string;
    backgroundImageScaled?: { url: string; [key: string]: unknown }[];
  };
}

export interface TrelloList {
  id: string;
  name: string;
  pos: number;
  closed: boolean;
  cards: TrelloTask[];
}

export interface TrelloAttachment {
  id: string;
  name: string;
  url: string;
  previewUrl?: string;
  mimeType?: string;
  date?: string;
  type?: string;
}

export interface TrelloBadges {
  checkItems: number;
  checkItemsChecked: number;
  attachments: number;
  comments: number;
  description: boolean;
  due: string | null;
  dueComplete: boolean;
}

export interface TrelloTask {
  id: string;
  title: string;
  description: string;
  statusId: string;
  statusName: string;
  due: string | null;
  start: string | null;
  dueComplete: boolean;
  members: TrelloMember[];
  memberIds: string[];
  labels: TrelloLabel[];
  priority: string | null;
  checklistTotal: number;
  checklistDone: number;
  checklists: TrelloChecklist[];
  url: string;
  shortUrl: string;
  lastActivity: string;
  pos: number;
  badges?: TrelloBadges;
  coverUrl?: string | null;
}

export interface TrelloActivityData {
  text?: string;
  attachment?: { id: string; name: string; url?: string; previewUrl?: string };
  listBefore?: { id: string; name: string };
  listAfter?: { id: string; name: string };
  card?: { id: string; name: string };
  list?: { id: string; name: string };
  old?: { name?: string; desc?: string };
  checklist?: { id: string; name: string };
  checkItem?: { id: string; name: string; state?: string };
  member?: { id: string; fullName: string };
}

export interface TrelloActivity {
  id: string;
  type: string;
  date: string;
  memberCreator: {
    id: string;
    fullName: string;
    avatarUrl: string | null;
  };
  data: TrelloActivityData;
}

export interface TrelloStaffMetric {
  id: string;
  fullName: string;
  username: string;
  initials: string;
  avatarUrl: string | null;
  activeTasks: number;
  completedToday: number;
  overdue: number;
  qcFailed: number;
}

export interface TrelloBoardDetailResponse {
  fetchedAt: string;
  board: { id: string; name: string; desc: string; url: string };
  summary: {
    totalLists: number;
    totalCards: number;
    overdueCards: number;
    completedCards: number;
  };
  members: TrelloMember[];
  lists: TrelloList[];
  cards: TrelloTask[];
}

export interface TrelloReportResponse {
  fetchedAt: string;
  board: { id: string; name: string; url: string };
  summary: {
    activeStaff: number;
    tasksInProgress: number;
    waitingQC: number;
    completedToday: number;
    overdue: number;
  };
  staff: TrelloStaffMetric[];
  lists: TrelloList[];
  cards: TrelloTask[];
  liveActivity: TrelloActivity[];
}

// ── Raw API Types (from Trello API) ──

export interface RawTrelloCard {
  id: string;
  name: string;
  desc: string;
  closed: boolean;
  due: string | null;
  start: string | null;
  dueComplete: boolean;
  dateLastActivity: string;
  idList: string;
  idMembers: string[];
  labels: TrelloLabel[];
  url: string;
  shortUrl: string;
  pos: number;
  badges: TrelloBadges;
  checklists?: unknown[];
  members?: TrelloMember[];
  idAttachmentCover?: string | null;
  cover?: {
    idAttachment?: string | null;
    color?: string | null;
    idUploadedBackground?: string | null;
    size?: string;
    brightness?: string;
    scaled?: { url: string; width: number; height: number }[];
  } | null;
  attachments?: { id: string; url: string; [key: string]: unknown }[];
}

export interface RawTrelloAction {
  id: string;
  type: string;
  date: string;
  memberCreator: {
    id: string;
    fullName: string;
    avatarUrl: string | null;
  };
  data: Record<string, unknown>;
}

// ── Operations Types ──

export type StageGroup =
  | "idea"
  | "doing"
  | "pending"
  | "fix"
  | "done"
  | "listing"
  | "other";

export interface StagePipeline {
  key: StageGroup;
  name: string;
  listNames: string[];
  count: number;
  percentage: number;
  cards: TrelloTask[];
}

export interface StaffWorkload {
  id: string;
  fullName: string;
  username: string;
  initials: string;
  avatarUrl: string | null;
  currentTasks: number;
  doing: number;
  pending: number;
  needFix: number;
  doneToday: number;
  overdue: number;
  bucketCounts: Record<string, number>;
  mainCurrentTask: {
    id: string;
    title: string;
    listName: string;
    priority: string | null;
  } | null;
}

export interface OperationsList {
  id: string;
  name: string;
  pos: number;
  closed: boolean;
  stageGroup: StageGroup;
  cards: TrelloTask[];
}

export interface CommandCenterReport {
  fetchedAt: string;
  board: { id: string; name: string; url: string };
  summary: {
    totalTasks: number;
    activeStaff: number;
    inProgress: number;
    pending: number;
    needFix: number;
    doneToday: number;
    overdue: number;
  };
  stagePipeline: StagePipeline[];
  staff: StaffWorkload[];
  lists: OperationsList[];
  cards: TrelloTask[];
  liveActivity: TrelloActivity[];
}
