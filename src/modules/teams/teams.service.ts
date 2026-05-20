import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

// ── Raw MS Graph types ──

interface RawPlannerTask {
  id?: string;
  title?: string;
  percentComplete?: number;
  createdDateTime?: string;
  completedDateTime?: string;
  assignments?: Record<
    string,
    | {
        assignedDateTime?: string;
        assignedBy?: {
          user?: {
            id?: string;
            displayName?: string | null;
          };
        };
      }
    | null
    | undefined
  >;
  createdBy?: {
    user?: {
      id?: string;
      displayName?: string | null;
    };
  };
  completedBy?: {
    user?: {
      id?: string;
      displayName?: string | null;
    };
  };
  bucketId?: string;
  priority?: number;
  dueDateTime?: string | null;
  startDateTime?: string | null;
  planId?: string;
  appliedCategories?: Record<string, boolean> | null | undefined;
}

interface RawPlannerTaskDetails {
  checklist?: Record<
    string,
    | { title?: string; isChecked?: boolean; orderHint?: string }
    | null
    | undefined
  >;
  description?: string;
  references?: Record<
    string,
    | { alias?: string; type?: string; previewPriority?: string }
    | null
    | undefined
  >;
  previewType?: string | null;
}

// ── Shared types (mirrors frontend types) ──

interface TrelloMember {
  id: string;
  fullName: string;
  username: string;
  initials: string;
  avatarUrl: string | null;
}

interface TrelloLabel {
  id: string;
  name: string;
  color: string;
}

interface TrelloCheckItem {
  id: string;
  name: string;
  state: "complete" | "incomplete";
  orderHint: string;
}

interface TrelloChecklist {
  id: string;
  name: string;
  checkItems: TrelloCheckItem[];
}

interface TrelloAttachment {
  id: string;
  name: string;
  url: string;
  type: string;
}

interface TrelloBadges {
  checkItems: number;
  checkItemsChecked: number;
  attachments: number;
  comments: number;
  description: boolean;
  due: string | null;
  dueComplete: boolean;
}

interface TrelloTask {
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
  badges: TrelloBadges;
  coverUrl: string | null;
  cover: string | null;
  attachments: TrelloAttachment[];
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
  prefs: {
    backgroundColor: string;
  };
}

type StageGroup =
  | "idea"
  | "doing"
  | "pending"
  | "fix"
  | "done"
  | "listing"
  | "other";

interface StagePipeline {
  key: StageGroup;
  name: string;
  listNames: string[];
  count: number;
  percentage: number;
  cards: TrelloTask[];
}

interface StaffWorkload {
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

interface OperationsList {
  id: string;
  name: string;
  pos: number;
  closed: boolean;
  stageGroup: StageGroup;
  cards: TrelloTask[];
}

interface PlanSummary {
  id: string;
  title: string;
}

interface TrelloActivity {
  id: string;
  type: string;
  date: string;
  memberCreator: {
    id: string;
    fullName: string;
    avatarUrl: string | null;
  };
  data: {
    card?: { id: string; name: string };
    listAfter?: { id: string; name: string };
    member?: { id: string; fullName: string };
  };
}

export interface CommandCenterReport {
  fetchedAt: string;
  board: { id: string; name: string; url: string };
  plans: PlanSummary[];
  currentPlanId: string;
  summary: {
    totalTasks: number;
    activeStaff: number;
    inProgress: number;
    pending: number;
    needFix: number;
    doneToday: number;
    overdue: number;
  };
  bucketSummaries: { id: string; name: string; count: number }[];
  stagePipeline: StagePipeline[];
  staff: StaffWorkload[];
  lists: OperationsList[];
  cards: TrelloTask[];
  liveActivity: TrelloActivity[];
}

// ── In-memory Cache ──
interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

const CACHE_TTL = {
  CHANNELS: 5 * 60 * 1000,
  TABS: 5 * 60 * 1000,
  USERS: 30 * 60 * 1000,
  TASK_DETAILS: 30 * 1000,
  PLAN_DETAILS: 5 * 60 * 1000,
  COVER_URL: 15 * 60 * 1000,
};

// ── Stage classification helpers ──

const STAGE_DISPLAY_NAMES: Record<StageGroup, string> = {
  idea: "Idea / Backlog",
  doing: "In Progress",
  pending: "Pending",
  fix: "Need Fix",
  done: "Done",
  listing: "Listing / Upload",
  other: "Other",
};

function classifyStageGroup(listName: string): StageGroup {
  const n = listName.toLowerCase().trim();
  if (n.includes("idea") || n.includes("backlog")) return "idea";
  if (n.includes("doing") || n.includes("progress") || n.includes("đang làm"))
    return "doing";
  if (n.includes("pending") || n.includes("waiting") || n.includes("chờ"))
    return "pending";
  if (n.includes("fix") || n.includes("need fix")) return "fix";
  if (n.includes("done") || n.includes("completed") || n.includes("hoàn thành"))
    return "done";
  if (
    n.includes("listing") ||
    n.includes("csv") ||
    n.includes("ds ") ||
    n.includes("walmart") ||
    n.includes("etsy")
  )
    return "listing";
  return "other";
}

@Injectable()
export class TeamsService {
  private readonly logger = new Logger(TeamsService.name);

  // Token cache
  private cachedToken: string | null = null;
  private tokenExpiresAt = 0;

  // Data caches
  private readonly channelsCache = new Map<string, CacheEntry<TrelloBoard[]>>();
  private readonly tabsCache = new Map<
    string,
    CacheEntry<{
      value: {
        id?: string;
        displayName?: string;
        configuration?: { entityId?: string };
      }[];
    }>
  >();
  private readonly usersCache = new Map<string, CacheEntry<TrelloMember>>();
  private readonly taskDetailsCache = new Map<
    string,
    CacheEntry<RawPlannerTaskDetails>
  >();
  private readonly planDetailsCache = new Map<
    string,
    CacheEntry<{ categoryDescriptions?: Record<string, string> }>
  >();
  private readonly coverUrlCache = new Map<string, CacheEntry<string | null>>();

  constructor(private readonly configService: ConfigService) {}

  // ── Token Management ──

  private async getAccessToken(): Promise<string> {
    if (this.cachedToken && Date.now() < this.tokenExpiresAt) {
      return this.cachedToken;
    }

    const directoryId = this.configService.get<string>("msGraph.directoryId");
    const clientId = this.configService.get<string>("msGraph.clientId");
    const clientSecret = this.configService.get<string>("msGraph.clientSecret");

    if (!directoryId || !clientId || !clientSecret) {
      throw new Error("Missing Microsoft Graph API credentials in config");
    }

    const url = `https://login.microsoftonline.com/${directoryId}/oauth2/v2.0/token`;
    const params = new URLSearchParams();
    params.append("client_id", clientId);
    params.append("client_secret", clientSecret);
    params.append("grant_type", "client_credentials");
    params.append("scope", "https://graph.microsoft.com/.default");

    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: params.toString(),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(
        `Failed to get MS Graph access token (${res.status}): ${text}`,
      );
    }

    const data = (await res.json()) as {
      access_token: string;
      expires_in: number;
    };
    this.cachedToken = data.access_token;
    this.tokenExpiresAt = Date.now() + (data.expires_in - 300) * 1000;
    return this.cachedToken;
  }

  private async msGraphFetch<T>(path: string): Promise<T> {
    const token = await this.getAccessToken();
    const url = path.startsWith("https://")
      ? path
      : `https://graph.microsoft.com/v1.0${path}`;

    const res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(
        `MS Graph API error (${res.status}) on ${path}: ${text || res.statusText}`,
      );
    }

    return res.json() as Promise<T>;
  }

  // ── Workspaces ──

  async getWorkspaces(): Promise<TrelloWorkspace[]> {
    const teamId = this.configService.get<string>("msGraph.teamId");
    if (!teamId) {
      throw new Error("Missing MS_GRAPH_TEAM_ID in config");
    }

    try {
      const group = await this.msGraphFetch<{
        id: string;
        displayName: string;
        description?: string;
      }>(`/groups/${teamId}`);
      return [
        {
          id: group.id,
          name: group.displayName,
          displayName: group.displayName,
          url: "",
        },
      ];
    } catch (error) {
      this.logger.warn(
        "Failed to fetch teams workspace, returning fallback:",
        error,
      );
      return [
        {
          id: teamId,
          name: "POD Operations Team",
          displayName: "POD Operations Team",
          url: "",
        },
      ];
    }
  }

  // ── Boards (Channels) ──

  async getBoards(groupId: string): Promise<TrelloBoard[]> {
    const nowMs = Date.now();
    const cached = this.channelsCache.get(groupId);
    if (cached && nowMs - cached.timestamp < CACHE_TTL.CHANNELS) {
      return cached.data;
    }

    const data = await this.msGraphFetch<{
      value: { id: string; displayName: string; description?: string }[];
    }>(`/teams/${groupId}/channels`);

    const channelsWithPlanner = await Promise.all(
      data.value.map(async (channel) => {
        try {
          const cacheKey = `tabs_${groupId}_${channel.id}`;
          let tabsData: {
            value: { configuration?: { entityId?: string } }[];
          };
          const cachedTabs = this.tabsCache.get(cacheKey);
          if (cachedTabs && nowMs - cachedTabs.timestamp < CACHE_TTL.TABS) {
            tabsData = cachedTabs.data;
          } else {
            tabsData = await this.msGraphFetch<{
              value: { configuration?: { entityId?: string } }[];
            }>(`/teams/${groupId}/channels/${channel.id}/tabs`);
            this.tabsCache.set(cacheKey, { data: tabsData, timestamp: nowMs });
          }
          const hasPlanner = tabsData.value.some((tab) =>
            tab.configuration?.entityId?.startsWith("planner.v1."),
          );
          return hasPlanner ? channel : null;
        } catch {
          return null;
        }
      }),
    );

    const validChannels = channelsWithPlanner.filter(
      (c): c is NonNullable<typeof c> => c !== null,
    );

    const result: TrelloBoard[] = validChannels.map((channel) => ({
      id: channel.id,
      name: channel.displayName,
      desc: channel.description || "",
      url: "",
      closed: false,
      workspaceId: groupId,
      prefs: { backgroundColor: "#2563eb" },
    }));

    this.channelsCache.set(groupId, { data: result, timestamp: nowMs });
    return result;
  }

  // ── Command Center Report ──

  async getCommandCenterReport(
    channelId: string,
    selectedPlanId?: string,
  ): Promise<CommandCenterReport> {
    const teamId = this.configService.get<string>("msGraph.teamId");
    if (!teamId) {
      throw new Error("Missing MS_GRAPH_TEAM_ID in config");
    }

    const now = new Date();
    const nowMs = Date.now();
    const todayStr = now.toISOString().split("T")[0];

    // 1. Fetch channel info
    const channelInfo = await this.msGraphFetch<{
      id: string;
      displayName: string;
      description?: string;
    }>(`/teams/${teamId}/channels/${channelId}`);

    // 2. Fetch tabs (with cache)
    const tabsCacheKey = `tabs_${teamId}_${channelId}`;
    let tabsData: {
      value: {
        id?: string;
        displayName?: string;
        configuration?: { entityId?: string };
      }[];
    };
    const cachedTabs = this.tabsCache.get(tabsCacheKey);
    if (cachedTabs && nowMs - cachedTabs.timestamp < CACHE_TTL.TABS) {
      tabsData = cachedTabs.data;
    } else {
      tabsData = await this.msGraphFetch<{
        value: {
          id?: string;
          displayName?: string;
          configuration?: { entityId?: string };
        }[];
      }>(`/teams/${teamId}/channels/${channelId}/tabs`);
      this.tabsCache.set(tabsCacheKey, { data: tabsData, timestamp: nowMs });
    }

    const plannerTabs = tabsData.value.filter((tab) =>
      tab.configuration?.entityId?.startsWith("planner.v1."),
    );

    const plans: PlanSummary[] = [];
    plannerTabs.forEach((tab) => {
      const entityId = tab.configuration?.entityId;
      if (entityId) {
        const parts = entityId.split("_p_");
        if (parts.length > 1 && parts[1]) {
          plans.push({ id: parts[1], title: tab.displayName || "Planner" });
        }
      }
    });

    if (plans.length === 0) {
      return {
        fetchedAt: now.toISOString(),
        board: { id: channelInfo.id, name: channelInfo.displayName, url: "" },
        plans: [],
        currentPlanId: "",
        summary: {
          totalTasks: 0,
          activeStaff: 0,
          inProgress: 0,
          pending: 0,
          needFix: 0,
          doneToday: 0,
          overdue: 0,
        },
        bucketSummaries: [],
        stagePipeline: [],
        staff: [],
        lists: [],
        cards: [],
        liveActivity: [],
      };
    }

    // Determine target plan(s)
    let targetPlanIds: string[] = [];
    let currentPlanId = selectedPlanId;

    if (selectedPlanId && plans.some((p) => p.id === selectedPlanId)) {
      targetPlanIds = [selectedPlanId];
    } else {
      targetPlanIds = [plans[0].id];
      currentPlanId = plans[0].id;
    }

    // 3. Fetch buckets, tasks, details for targetPlanIds
    const plansData = await Promise.all(
      targetPlanIds.map(async (planId) => {
        let detailsRes: { categoryDescriptions?: Record<string, string> };
        const cachedPlanDetails = this.planDetailsCache.get(planId);
        if (
          cachedPlanDetails &&
          nowMs - cachedPlanDetails.timestamp < CACHE_TTL.PLAN_DETAILS
        ) {
          detailsRes = cachedPlanDetails.data;
        } else {
          detailsRes = await this.msGraphFetch<{
            categoryDescriptions?: Record<string, string>;
          }>(`/planner/plans/${planId}/details`).catch(() => ({}));
          this.planDetailsCache.set(planId, {
            data: detailsRes,
            timestamp: nowMs,
          });
        }

        const [bucketsRes, tasksRes] = await Promise.all([
          this.msGraphFetch<{
            value: {
              id: string;
              name: string;
              planId: string;
              orderHint?: string;
            }[];
          }>(`/planner/plans/${planId}/buckets`).catch(() => ({ value: [] })),
          this.msGraphFetch<{ value: RawPlannerTask[] }>(
            `/planner/plans/${planId}/tasks`,
          ).catch(() => ({ value: [] })),
        ]);

        const catDesc = detailsRes.categoryDescriptions || {};
        return {
          planId,
          buckets: bucketsRes.value,
          tasks: tasksRes.value,
          categoryDescriptions: catDesc,
        };
      }),
    );

    // Combine
    const allRawBuckets: {
      id: string;
      name: string;
      planId: string;
      orderHint?: string;
    }[] = [];
    const allRawTasks: RawPlannerTask[] = [];
    const categoryDescriptionsMap = new Map<string, Record<string, string>>();

    plansData.forEach((p) => {
      allRawBuckets.push(...p.buckets);
      allRawTasks.push(...p.tasks);
      categoryDescriptionsMap.set(p.planId, p.categoryDescriptions);
    });

    // Sort buckets by orderHint descending
    allRawBuckets.sort((a, b) =>
      (b.orderHint || "").localeCompare(a.orderHint || ""),
    );

    const bucketsMap = new Map<string, string>();
    allRawBuckets.forEach((b) => bucketsMap.set(b.id, b.name));

    // 4. Collect unique user IDs
    const uniqueUserIds = new Set<string>();
    allRawTasks.forEach((task) => {
      if (task.assignments && typeof task.assignments === "object") {
        Object.entries(task.assignments).forEach(
          ([assignedToId, assignmentVal]) => {
            uniqueUserIds.add(assignedToId);
            const assignedById = assignmentVal?.assignedBy?.user?.id;
            if (assignedById) uniqueUserIds.add(assignedById);
          },
        );
      }
      const creatorId = task.createdBy?.user?.id;
      if (creatorId) uniqueUserIds.add(creatorId);
      const completerId = task.completedBy?.user?.id;
      if (completerId) uniqueUserIds.add(completerId);
    });

    // Fetch user details (with cache)
    const usersMap = new Map<string, TrelloMember>();
    await Promise.all(
      Array.from(uniqueUserIds).map(async (userId) => {
        const cachedUser = this.usersCache.get(userId);
        if (cachedUser && nowMs - cachedUser.timestamp < CACHE_TTL.USERS) {
          usersMap.set(userId, cachedUser.data);
          return;
        }
        try {
          const user = await this.msGraphFetch<{
            id: string;
            displayName?: string;
            mail?: string;
            userPrincipalName?: string;
          }>(`/users/${userId}`);
          const member: TrelloMember = {
            id: user.id,
            fullName: user.displayName || "Unknown User",
            username:
              (user.mail || user.userPrincipalName || "").split("@")[0] ||
              user.id,
            initials: (user.displayName || "U")
              .split(" ")
              .map((n: string) => n[0])
              .join("")
              .toUpperCase()
              .slice(0, 2),
            avatarUrl: null,
          };
          this.usersCache.set(userId, { data: member, timestamp: nowMs });
          usersMap.set(userId, member);
        } catch (err) {
          this.logger.warn(`Failed to fetch user ${userId}:`, err);
          const fallback: TrelloMember = {
            id: userId,
            fullName: "Unknown User",
            username: userId,
            initials: "UU",
            avatarUrl: null,
          };
          usersMap.set(userId, fallback);
        }
      }),
    );

    // Fetch task details (with cache)
    const taskDetailsMap = new Map<string, RawPlannerTaskDetails>();
    await Promise.all(
      allRawTasks.map(async (task) => {
        const taskId = task.id || "";
        const cachedDetails = this.taskDetailsCache.get(taskId);
        if (
          cachedDetails &&
          nowMs - cachedDetails.timestamp < CACHE_TTL.TASK_DETAILS
        ) {
          taskDetailsMap.set(taskId, cachedDetails.data);
          return;
        }
        try {
          const details = await this.msGraphFetch<RawPlannerTaskDetails>(
            `/planner/tasks/${taskId}/details`,
          );
          this.taskDetailsCache.set(taskId, {
            data: details,
            timestamp: nowMs,
          });
          taskDetailsMap.set(taskId, details);
        } catch (err) {
          this.logger.warn(`Failed to fetch details for task ${taskId}:`, err);
          taskDetailsMap.set(taskId, { description: "", checklist: {} });
        }
      }),
    );

    // ── Normalize Tasks ──
    const allCards: TrelloTask[] = await Promise.all(
      allRawTasks.map(async (task) => {
        const taskId = task.id || "";
        const details = taskDetailsMap.get(taskId) || {};
        const bucketId = task.bucketId || "";
        const statusName = bucketsMap.get(bucketId) || "Unknown Bucket";

        const memberIds =
          task.assignments && typeof task.assignments === "object"
            ? Object.keys(task.assignments)
            : [];
        const members: TrelloMember[] = memberIds
          .map((id) => usersMap.get(id)!)
          .filter(Boolean);

        const rawChecklist = details.checklist || {};
        const checkItems = Object.entries(rawChecklist)
          .map(([id, item]) => ({
            id,
            name: item?.title || "",
            state: item?.isChecked
              ? ("complete" as const)
              : ("incomplete" as const),
            orderHint: item?.orderHint || "",
          }))
          .sort((a, b) => b.orderHint.localeCompare(a.orderHint));

        const checklists: TrelloChecklist[] =
          checkItems.length > 0
            ? [{ id: `checklist-${taskId}`, name: "Checklist", checkItems }]
            : [];

        const checklistTotal = checkItems.length;
        const checklistDone = checkItems.filter(
          (ci) => ci.state === "complete",
        ).length;

        let priority: string | null = "Medium";
        const taskPriority = task.priority;
        if (taskPriority !== undefined) {
          if (taskPriority <= 2) priority = "Urgent";
          else if (taskPriority <= 4) priority = "Important";
          else if (taskPriority <= 6) priority = "Medium";
          else priority = "Low";
        }

        const isCompleted = task.percentComplete === 100;
        const dueDateTime = task.dueDateTime || null;
        const startDateTime = task.startDateTime || null;
        const description = details.description || "";

        const rawReferences = details.references || {};
        const attachments: TrelloAttachment[] = Object.entries(
          rawReferences,
        ).map(([url, ref], idx) => ({
          id: `attachment-${taskId}-${idx}`,
          name:
            ref?.alias ||
            decodeURIComponent(url).split("/").pop() ||
            "Attachment",
          url: decodeURIComponent(url),
          type: ref?.type || "Other",
        }));

        // Cover URL
        let coverUrl: string | null = null;
        const previewType = details.previewType || undefined;
        if (
          previewType === "reference" &&
          details.references &&
          typeof details.references === "object"
        ) {
          const refs = Object.entries(details.references);
          if (refs.length > 0) {
            let bestRef:
              | [
                  string,
                  { alias?: string; type?: string; previewPriority?: string },
                ]
              | null = null;
            for (const r of refs) {
              const val = r[1];
              if (!val) continue;
              const prio = val.previewPriority;
              if (prio) {
                if (
                  !bestRef ||
                  !bestRef[1].previewPriority ||
                  prio.localeCompare(bestRef[1].previewPriority) < 0
                ) {
                  bestRef = [r[0], val];
                }
              }
            }
            if (!bestRef && refs.length > 0 && refs[0][1]) {
              bestRef = [refs[0][0], refs[0][1]];
            }
            if (bestRef) {
              const decodedUrl = decodeURIComponent(bestRef[0]);
              if (/\.(png|jpe?g|gif|webp|bmp|svg)(\?|$)/i.test(decodedUrl)) {
                const cacheKey = `cover_${taskId}_${decodedUrl}`;
                const cachedCover = this.coverUrlCache.get(cacheKey);
                if (
                  cachedCover &&
                  nowMs - cachedCover.timestamp < CACHE_TTL.COVER_URL
                ) {
                  coverUrl = cachedCover.data;
                } else {
                  try {
                    const base64Value =
                      Buffer.from(decodedUrl).toString("base64");
                    const sharingToken =
                      "u!" +
                      base64Value
                        .replace(/=/g, "")
                        .replace(/\+/g, "-")
                        .replace(/\//g, "_");
                    const driveItem = await this.msGraphFetch<{
                      "@microsoft.graph.downloadUrl"?: string;
                    }>(`/shares/${sharingToken}/driveItem`);
                    coverUrl =
                      driveItem["@microsoft.graph.downloadUrl"] || decodedUrl;
                  } catch (err) {
                    this.logger.warn(
                      `Failed to fetch authenticated download URL: ${decodedUrl}`,
                      err,
                    );
                    coverUrl = decodedUrl;
                  }
                  this.coverUrlCache.set(cacheKey, {
                    data: coverUrl,
                    timestamp: nowMs,
                  });
                }
              }
            }
          }
        }

        // Labels from applied categories
        const planId = task.planId || "";
        const catDescriptions = categoryDescriptionsMap.get(planId) || {};
        const appliedCatObj = task.appliedCategories || {};

        const labels: TrelloLabel[] = [];
        Object.entries(appliedCatObj).forEach(([catKey, isApplied]) => {
          if (isApplied) {
            const customName = catDescriptions[catKey];
            const defaultNames: Record<string, string> = {
              category1: "Pink",
              category2: "Cranberry",
              category3: "Yellow",
              category4: "Green",
              category5: "Blue",
              category6: "Purple",
              category7: "Peach",
              category8: "Cyan",
            };
            const colorMap: Record<string, string> = {
              category1: "pink",
              category2: "red",
              category3: "yellow",
              category4: "green",
              category5: "blue",
              category6: "purple",
              category7: "orange",
              category8: "sky",
            };
            const name = customName || defaultNames[catKey] || catKey;
            const color = colorMap[catKey] || "blue";
            labels.push({ id: `label-${planId}-${catKey}`, name, color });
          }
        });

        return {
          id: taskId,
          title: task.title || "",
          description,
          statusId: bucketId,
          statusName,
          due: dueDateTime,
          start: startDateTime,
          dueComplete: isCompleted,
          members,
          memberIds,
          labels,
          priority,
          checklistTotal,
          checklistDone,
          checklists,
          url: `https://tasks.office.com/ms.portal/vi-vn/Home/Task/${taskId}`,
          shortUrl: `https://tasks.office.com/ms.portal/vi-vn/Home/Task/${taskId}`,
          lastActivity: task.createdDateTime || now.toISOString(),
          pos: 0,
          attachments,
          coverUrl,
          cover: coverUrl,
          badges: {
            checkItems: checklistTotal,
            checkItemsChecked: checklistDone,
            attachments: attachments.length,
            comments: 0,
            description: !!description,
            due: dueDateTime,
            dueComplete: isCompleted,
          },
        };
      }),
    );

    // ── Classify buckets ──
    const listStageMap = new Map<string, StageGroup>();
    allRawBuckets.forEach((b) => {
      listStageMap.set(b.id, classifyStageGroup(b.name));
    });

    const operationsLists: OperationsList[] = allRawBuckets.map(
      (bucket, idx) => ({
        id: bucket.id,
        name: bucket.name,
        pos: idx,
        closed: false,
        stageGroup: listStageMap.get(bucket.id) || "other",
        cards: allCards.filter((c) => c.statusId === bucket.id),
      }),
    );

    // ── Stage Pipeline ──
    const stageOrder: StageGroup[] = [
      "idea",
      "doing",
      "pending",
      "fix",
      "done",
      "listing",
      "other",
    ];
    const stageCardsMap = new Map<StageGroup, TrelloTask[]>();
    const stageListNames = new Map<StageGroup, Set<string>>();

    stageOrder.forEach((s) => {
      stageCardsMap.set(s, []);
      stageListNames.set(s, new Set());
    });

    allCards.forEach((card) => {
      const sg = listStageMap.get(card.statusId) || "other";
      stageCardsMap.get(sg)!.push(card);
      stageListNames.get(sg)!.add(card.statusName);
    });

    const totalCards = allCards.length;
    const stagePipeline: StagePipeline[] = stageOrder
      .map((key) => {
        const cards = stageCardsMap.get(key) || [];
        return {
          key,
          name: STAGE_DISPLAY_NAMES[key],
          listNames: Array.from(stageListNames.get(key) || []),
          count: cards.length,
          percentage:
            totalCards > 0 ? Math.round((cards.length / totalCards) * 100) : 0,
          cards,
        };
      })
      .filter(
        (s) =>
          s.count > 0 ||
          ["idea", "doing", "pending", "fix", "done"].includes(s.key),
      );

    // ── Summary counters ──
    const isDoneStage = (listId: string) =>
      (listStageMap.get(listId) || "other") === "done";
    const isDoingStage = (listId: string) =>
      (listStageMap.get(listId) || "other") === "doing";
    const isPendingStage = (listId: string) =>
      (listStageMap.get(listId) || "other") === "pending";
    const isFixStage = (listId: string) =>
      (listStageMap.get(listId) || "other") === "fix";

    let inProgress = 0;
    let pendingCount = 0;
    let needFixCount = 0;
    let totalOverdue = 0;
    let totalDoneToday = 0;

    const bucketSummariesMap = new Map<
      string,
      { id: string; name: string; count: number }
    >();
    operationsLists.forEach((list) => {
      bucketSummariesMap.set(list.id, {
        id: list.id,
        name: list.name,
        count: 0,
      });
    });

    // ── Staff workload ──
    const staffMap = new Map<string, StaffWorkload>();
    Array.from(usersMap.values()).forEach((m) => {
      const initialBucketCounts: Record<string, number> = {};
      operationsLists.forEach((list) => {
        initialBucketCounts[list.id] = 0;
      });
      staffMap.set(m.id, {
        id: m.id,
        fullName: m.fullName,
        username: m.username,
        initials: m.initials,
        avatarUrl: m.avatarUrl,
        currentTasks: 0,
        doing: 0,
        pending: 0,
        needFix: 0,
        doneToday: 0,
        overdue: 0,
        bucketCounts: initialBucketCounts,
        mainCurrentTask: null,
      });
    });

    allCards.forEach((card) => {
      const isDone = isDoneStage(card.statusId) || card.dueComplete;
      const isDoing = isDoingStage(card.statusId);
      const isPending = isPendingStage(card.statusId);
      const isFix = isFixStage(card.statusId);
      const isOverdue = !!(
        card.due &&
        !card.dueComplete &&
        new Date(card.due) < now
      );
      const isCompletedToday =
        card.dueComplete && card.lastActivity?.startsWith(todayStr);

      if (isDoing) inProgress++;
      if (isPending) pendingCount++;
      if (isFix) needFixCount++;
      if (isOverdue) totalOverdue++;
      if (isCompletedToday) totalDoneToday++;

      if (bucketSummariesMap.has(card.statusId)) {
        bucketSummariesMap.get(card.statusId)!.count++;
      }

      card.memberIds.forEach((mId) => {
        const staff = staffMap.get(mId);
        if (!staff) return;

        staff.bucketCounts[card.statusId] =
          (staff.bucketCounts[card.statusId] || 0) + 1;

        if (!isDone) {
          staff.currentTasks++;
          if (isDoing) staff.doing++;
          if (isPending) staff.pending++;
          if (isFix) staff.needFix++;
          if (isOverdue) staff.overdue++;

          if (isDoing || !staff.mainCurrentTask) {
            const priorityWeight = (p: string | null) => {
              if (!p) return 0;
              const w: Record<string, number> = {
                Urgent: 4,
                High: 3,
                Important: 3,
                Medium: 2,
                Low: 1,
              };
              return w[p] || 0;
            };
            const existingWeight = staff.mainCurrentTask
              ? priorityWeight(
                  allCards.find((c) => c.id === staff.mainCurrentTask!.id)
                    ?.priority || null,
                )
              : -1;
            const cardWeight = priorityWeight(card.priority);

            if (isDoing && cardWeight >= existingWeight) {
              staff.mainCurrentTask = {
                id: card.id,
                title: card.title,
                listName: card.statusName,
                priority: card.priority,
              };
            } else if (!staff.mainCurrentTask) {
              staff.mainCurrentTask = {
                id: card.id,
                title: card.title,
                listName: card.statusName,
                priority: card.priority,
              };
            }
          }
        }

        if (isCompletedToday) staff.doneToday++;
      });
    });

    const staffArray = Array.from(staffMap.values()).sort((a, b) => {
      if (b.currentTasks !== a.currentTasks) {
        return b.currentTasks - a.currentTasks;
      }
      return a.fullName.localeCompare(b.fullName);
    });
    const activeStaffCount = staffArray.filter(
      (s) => s.currentTasks > 0,
    ).length;

    // ── Live Activity ──
    const activitiesList: TrelloActivity[] = [];

    allRawTasks.forEach((task) => {
      const taskId = task.id || "";
      const taskTitle = task.title || "a task";

      if (task.createdDateTime) {
        const createdBy = task.createdBy?.user;
        const creatorId = createdBy?.id || "unknown-creator";
        const matchedCreator = usersMap.get(creatorId);
        const creatorName =
          matchedCreator && matchedCreator.fullName !== "Unknown User"
            ? matchedCreator.fullName
            : createdBy?.displayName || "Someone";

        activitiesList.push({
          id: `create-${taskId}-${task.createdDateTime}`,
          type: "createCard",
          date: task.createdDateTime,
          memberCreator: {
            id: creatorId,
            fullName: creatorName,
            avatarUrl: matchedCreator?.avatarUrl || null,
          },
          data: { card: { id: taskId, name: taskTitle } },
        });
      }

      if (task.percentComplete === 100 && task.completedDateTime) {
        const completedBy = task.completedBy?.user;
        const completerId = completedBy?.id || "unknown-completer";
        const matchedCompleter = usersMap.get(completerId);
        const completerName =
          matchedCompleter && matchedCompleter.fullName !== "Unknown User"
            ? matchedCompleter.fullName
            : completedBy?.displayName || "Someone";

        activitiesList.push({
          id: `complete-${taskId}-${task.completedDateTime}`,
          type: "completeCard",
          date: task.completedDateTime,
          memberCreator: {
            id: completerId,
            fullName: completerName,
            avatarUrl: matchedCompleter?.avatarUrl || null,
          },
          data: {
            card: { id: taskId, name: taskTitle },
            listAfter: { id: "done", name: "Done" },
          },
        });
      }

      if (task.assignments && typeof task.assignments === "object") {
        Object.entries(task.assignments).forEach(
          ([assigneeId, assignmentVal]) => {
            const assignedDateTime = assignmentVal?.assignedDateTime;
            if (!assignedDateTime) return;

            const assignerId =
              assignmentVal?.assignedBy?.user?.id || "unknown-assigner";
            const matchedAssigner = usersMap.get(assignerId);
            const assignerName =
              matchedAssigner && matchedAssigner.fullName !== "Unknown User"
                ? matchedAssigner.fullName
                : assignmentVal?.assignedBy?.user?.displayName || "Someone";

            const matchedAssignee = usersMap.get(assigneeId);
            const assigneeName =
              matchedAssignee && matchedAssignee.fullName !== "Unknown User"
                ? matchedAssignee.fullName
                : "Someone";

            activitiesList.push({
              id: `assign-${taskId}-${assigneeId}-${assignedDateTime}`,
              type: "addMemberToCard",
              date: assignedDateTime,
              memberCreator: {
                id: assignerId,
                fullName: assignerName,
                avatarUrl: matchedAssigner?.avatarUrl || null,
              },
              data: {
                card: { id: taskId, name: taskTitle },
                member: { id: assigneeId, fullName: assigneeName },
              },
            });
          },
        );
      }
    });

    activitiesList.sort((a, b) => {
      const timeA = new Date(a.date).getTime();
      const timeB = new Date(b.date).getTime();
      if (timeA !== timeB) return timeB - timeA;
      const priority: Record<string, number> = {
        completeCard: 3,
        addMemberToCard: 2,
        createCard: 1,
      };
      return (priority[b.type] || 0) - (priority[a.type] || 0);
    });

    const liveActivity = activitiesList.slice(0, 50);

    return {
      fetchedAt: now.toISOString(),
      board: { id: channelInfo.id, name: channelInfo.displayName, url: "" },
      plans,
      currentPlanId: currentPlanId || "",
      summary: {
        totalTasks: totalCards,
        activeStaff: activeStaffCount,
        inProgress,
        pending: pendingCount,
        needFix: needFixCount,
        doneToday: totalDoneToday,
        overdue: totalOverdue,
      },
      bucketSummaries: Array.from(bucketSummariesMap.values()),
      stagePipeline,
      staff: staffArray,
      lists: operationsLists,
      cards: allCards,
      liveActivity,
    };
  }
}
