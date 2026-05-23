import {
  Injectable,
  Logger,
  HttpException,
  HttpStatus,
  Inject,
} from "@nestjs/common";
import { CACHE_MANAGER } from "@nestjs/cache-manager";
import type { Cache } from "cache-manager";
import { ConfigService } from "@nestjs/config";
import type {
  TrelloWorkspace,
  TrelloBoard,
  TrelloList,
  TrelloTask,
  TrelloMember,
  TrelloLabel,
  TrelloChecklist,
  TrelloActivity,
  TrelloStaffMetric,
  TrelloBoardDetailResponse,
  TrelloReportResponse,
  RawTrelloCard,
  RawTrelloAction,
  StageGroup,
  StagePipeline,
  StaffWorkload,
  OperationsList,
  CommandCenterReport,
} from "./trello.types";

@Injectable()
export class TrelloService {
  private readonly logger = new Logger(TrelloService.name);
  private readonly apiKey: string;
  private readonly token: string;

  constructor(
    private readonly configService: ConfigService,
    @Inject(CACHE_MANAGER) private readonly cacheManager: Cache,
  ) {
    this.apiKey = this.configService.get<string>("trello.apiKey", "");
    this.token = this.configService.get<string>("trello.token", "");

    if (!this.apiKey || !this.token) {
      this.logger.warn(
        "TRELLO_API_KEY or TRELLO_TOKEN is missing. Trello API calls will fail.",
      );
    }
  }

  // ── Cache helper ──

  /**
   * Wraps a fetcher function with in-memory cache.
   * @param key   Unique cache key
   * @param ttl   Time-to-live in milliseconds
   * @param fetcher  Async function that fetches fresh data
   */
  private async withCache<T>(
    key: string,
    ttl: number,
    fetcher: () => Promise<T>,
  ): Promise<T> {
    const cached = await this.cacheManager.get<T>(key);
    if (cached !== undefined && cached !== null) {
      this.logger.debug(`[CACHE HIT] ${key}`);
      return cached;
    }
    this.logger.debug(`[CACHE MISS] ${key}`);
    const data = await fetcher();
    await this.cacheManager.set(key, data, ttl);
    return data;
  }

  // ── Base Trello API helper ──

  private async trelloFetch<T>(
    path: string,
    params: Record<string, string> = {},
  ): Promise<T> {
    const searchParams = new URLSearchParams({
      key: this.apiKey,
      token: this.token,
      ...params,
    });
    const url = `https://api.trello.com/1${path}?${searchParams.toString()}`;

    const res = await fetch(url, {
      headers: { Accept: "application/json" },
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new HttpException(
        `Trello API error (${res.status}): ${text || res.statusText}`,
        res.status >= 500 ? HttpStatus.BAD_GATEWAY : HttpStatus.BAD_REQUEST,
      );
    }

    return res.json() as Promise<T>;
  }

  // ── Priority extraction ──

  private readonly PRIORITY_LABELS = [
    "urgent",
    "high",
    "medium",
    "low",
  ] as const;

  private extractPriority(labels: TrelloLabel[]): string | null {
    for (const label of labels) {
      const lower = label.name.toLowerCase().trim();
      if ((this.PRIORITY_LABELS as readonly string[]).includes(lower)) {
        return (
          label.name.charAt(0).toUpperCase() + label.name.slice(1).toLowerCase()
        );
      }
    }
    return null;
  }

  // ── Stage Classification ──

  private classifyStageGroup(listName: string): StageGroup {
    const n = listName.toLowerCase().trim();
    if (n.includes("idea") || n.includes("backlog")) return "idea";
    if (n.includes("doing") || n.includes("progress") || n.includes("đang làm"))
      return "doing";
    if (n.includes("pending") || n.includes("waiting") || n.includes("chờ"))
      return "pending";
    if (n.includes("fix") || n.includes("need fix")) return "fix";
    if (
      n.includes("done") ||
      n.includes("completed") ||
      n.includes("hoàn thành")
    )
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

  private readonly STAGE_DISPLAY_NAMES: Record<StageGroup, string> = {
    idea: "Idea / Backlog",
    doing: "In Progress",
    pending: "Pending",
    fix: "Need Fix",
    done: "Done",
    listing: "Listing / Upload",
    other: "Other",
  };

  // ── Card Normalization ──

  private normalizeCard(
    card: RawTrelloCard,
    listsMap: Map<string, string>,
  ): TrelloTask {
    interface RawCheckItem {
      id: string;
      name: string;
      state: "complete" | "incomplete";
    }
    interface RawChecklist {
      id: string;
      name: string;
      checkItems?: RawCheckItem[];
    }
    interface RawMember {
      id: string;
      fullName: string;
      username: string;
      initials: string;
      avatarUrl?: string | null;
    }

    const checklists: TrelloChecklist[] = (
      (card.checklists as RawChecklist[]) || []
    ).map((cl) => ({
      id: cl.id,
      name: cl.name,
      checkItems: (cl.checkItems || []).map((ci) => ({
        id: ci.id,
        name: ci.name,
        state: ci.state,
      })),
    }));

    let checklistTotal = 0;
    let checklistDone = 0;
    for (const cl of checklists) {
      checklistTotal += cl.checkItems.length;
      checklistDone += cl.checkItems.filter(
        (ci) => ci.state === "complete",
      ).length;
    }

    const labels: TrelloLabel[] = (card.labels || []).map((l: TrelloLabel) => ({
      id: l.id,
      name: l.name,
      color: l.color,
    }));

    const members: TrelloMember[] = ((card.members as RawMember[]) || []).map(
      (m) => ({
        id: m.id,
        fullName: m.fullName,
        username: m.username,
        initials: m.initials,
        avatarUrl: m.avatarUrl || null,
      }),
    );

    return {
      id: card.id,
      title: card.name,
      description: card.desc || "",
      statusId: card.idList,
      statusName: listsMap.get(card.idList) || "Unknown",
      due: card.due || null,
      start: card.start || null,
      dueComplete: card.dueComplete ?? false,
      members,
      memberIds: card.idMembers || [],
      labels,
      priority: this.extractPriority(labels),
      checklistTotal,
      checklistDone,
      checklists,
      url: card.url,
      shortUrl: card.shortUrl,
      lastActivity: card.dateLastActivity,
      pos: card.pos,
      badges: card.badges,
      coverUrl: (() => {
        if (card.idAttachmentCover && card.attachments) {
          const att = card.attachments.find(
            (a) => a.id === card.idAttachmentCover,
          );
          if (att) return att.url;
        }
        if (card.cover?.scaled && card.cover.scaled.length > 0) {
          return card.cover.scaled[card.cover.scaled.length - 1].url;
        }
        return null;
      })(),
    };
  }

  // ── Sub-fetchers ──

  private async fetchLists(
    boardId: string,
  ): Promise<{ id: string; name: string; pos: number; closed: boolean }[]> {
    return this.trelloFetch<
      { id: string; name: string; pos: number; closed: boolean }[]
    >(`/boards/${boardId}/lists`);
  }

  private async fetchCards(boardId: string): Promise<RawTrelloCard[]> {
    return this.trelloFetch<RawTrelloCard[]>(`/boards/${boardId}/cards`, {
      fields: "all",
      checklists: "all",
      attachments: "true",
      attachment_fields: "all",
      members: "true",
      member_fields: "fullName,username,initials,avatarUrl",
    });
  }

  private async fetchBoardMembers(boardId: string): Promise<TrelloMember[]> {
    const members = await this.trelloFetch<TrelloMember[]>(
      `/boards/${boardId}/members`,
      {
        fields: "fullName,username,initials,avatarUrl",
      },
    );
    return members.map((m) => ({
      id: m.id,
      fullName: m.fullName,
      username: m.username,
      initials: m.initials,
      avatarUrl: m.avatarUrl || null,
    }));
  }

  // ── Public API Methods ──

  async fetchWorkspaces(): Promise<TrelloWorkspace[]> {
    return this.withCache<TrelloWorkspace[]>(
      "trello:workspaces",
      5 * 60 * 1000, // 5 phút
      () => this._fetchWorkspaces(),
    );
  }

  private async _fetchWorkspaces(): Promise<TrelloWorkspace[]> {
    interface RawOrg {
      id: string;
      name: string;
      displayName: string;
      url: string;
    }

    const orgs = await this.trelloFetch<RawOrg[]>("/members/me/organizations", {
      fields: "id,name,displayName,url",
    });

    const workspacesMap = new Map<string, TrelloWorkspace>();
    orgs.forEach((org) => {
      workspacesMap.set(org.id, {
        id: org.id,
        name: org.name,
        displayName: org.displayName,
        url: org.url,
      });
    });

    const boards = await this.trelloFetch<{ idOrganization: string | null }[]>(
      "/members/me/boards",
      {
        filter: "open",
        fields: "idOrganization",
      },
    );

    const missingOrgIds = new Set<string>();
    let hasPersonalBoards = false;

    boards.forEach((b) => {
      if (b.idOrganization) {
        if (!workspacesMap.has(b.idOrganization)) {
          missingOrgIds.add(b.idOrganization);
        }
      } else {
        hasPersonalBoards = true;
      }
    });

    if (missingOrgIds.size > 0) {
      await Promise.all(
        Array.from(missingOrgIds).map(async (orgId) => {
          try {
            const org = await this.trelloFetch<RawOrg>(
              `/organizations/${orgId}`,
              {
                fields: "id,name,displayName,url",
              },
            );
            workspacesMap.set(org.id, {
              id: org.id,
              name: org.name,
              displayName: org.displayName,
              url: org.url,
            });
          } catch (e) {
            this.logger.error(`Failed to fetch organization ${orgId}:`, e);
            workspacesMap.set(orgId, {
              id: orgId,
              name: "other",
              displayName: "Other Workspace",
              url: "",
            });
          }
        }),
      );
    }

    const workspaces = Array.from(workspacesMap.values());

    if (hasPersonalBoards) {
      workspaces.unshift({
        id: "personal",
        name: "personal",
        displayName: "Personal Boards (No Workspace)",
        url: "",
      });
    }

    return workspaces;
  }

  async fetchAllBoards(): Promise<TrelloBoard[]> {
    return this.withCache<TrelloBoard[]>(
      "trello:boards:all",
      5 * 60 * 1000, // 5 phút
      () => this._fetchAllBoards(),
    );
  }

  private async _fetchAllBoards(): Promise<TrelloBoard[]> {
    interface RawBoard {
      id: string;
      name: string;
      desc: string;
      url: string;
      closed: boolean;
      idOrganization: string;
      prefs?: {
        backgroundColor?: string;
        backgroundImage?: string;
        backgroundImageScaled?: {
          url: string;
          width: number;
          height: number;
        }[];
      };
    }
    const boards = await this.trelloFetch<RawBoard[]>("/members/me/boards", {
      filter: "open",
      fields: "id,name,desc,url,closed,idOrganization,prefs",
    });
    return boards.map((board) => ({
      id: board.id,
      name: board.name,
      desc: board.desc || "",
      url: board.url,
      closed: board.closed,
      workspaceId: board.idOrganization,
      prefs: board.prefs
        ? {
            backgroundColor: board.prefs.backgroundColor,
            backgroundImage: board.prefs.backgroundImage,
            backgroundImageScaled: board.prefs.backgroundImageScaled?.map(
              (s) => ({ url: s.url }),
            ),
          }
        : undefined,
    }));
  }

  async fetchBoardsByWorkspace(workspaceId: string): Promise<TrelloBoard[]> {
    return this.withCache<TrelloBoard[]>(
      `trello:boards:ws:${workspaceId}`,
      5 * 60 * 1000, // 5 phút
      () => this._fetchBoardsByWorkspace(workspaceId),
    );
  }

  private async _fetchBoardsByWorkspace(
    workspaceId: string,
  ): Promise<TrelloBoard[]> {
    interface RawBoard {
      id: string;
      name: string;
      desc: string;
      url: string;
      closed: boolean;
      idOrganization: string;
      prefs?: {
        backgroundColor?: string;
        backgroundImage?: string;
        backgroundImageScaled?: {
          url: string;
          width: number;
          height: number;
        }[];
      };
    }

    let boards: RawBoard[];
    if (workspaceId === "personal") {
      const allBoards = await this.trelloFetch<RawBoard[]>(
        "/members/me/boards",
        {
          filter: "open",
          fields: "id,name,desc,url,closed,idOrganization,prefs",
        },
      );
      boards = allBoards.filter((b) => !b.idOrganization);
    } else {
      boards = await this.trelloFetch<RawBoard[]>(
        `/organizations/${workspaceId}/boards`,
        {
          filter: "open",
          fields: "id,name,desc,url,closed,idOrganization,prefs",
        },
      );
    }

    return boards.map((board) => ({
      id: board.id,
      name: board.name,
      desc: board.desc || "",
      url: board.url,
      closed: board.closed,
      workspaceId: board.idOrganization || "personal",
      prefs: board.prefs
        ? {
            backgroundColor: board.prefs.backgroundColor,
            backgroundImage: board.prefs.backgroundImage,
            backgroundImageScaled: board.prefs.backgroundImageScaled?.map(
              (s) => ({ url: s.url }),
            ),
          }
        : undefined,
    }));
  }

  async fetchBoardDetail(boardId: string): Promise<TrelloBoardDetailResponse> {
    return this.withCache<TrelloBoardDetailResponse>(
      `trello:board:detail:${boardId}`,
      2 * 60 * 1000, // 2 phút
      () => this._fetchBoardDetail(boardId),
    );
  }

  private async _fetchBoardDetail(
    boardId: string,
  ): Promise<TrelloBoardDetailResponse> {
    const [boardInfo, rawLists, rawCards, members] = await Promise.all([
      this.trelloFetch<{ id: string; name: string; desc: string; url: string }>(
        `/boards/${boardId}`,
      ),
      this.fetchLists(boardId),
      this.fetchCards(boardId),
      this.fetchBoardMembers(boardId),
    ]);

    const listsMap = new Map<string, string>(
      rawLists.map((l) => [l.id, l.name]),
    );
    const sortedLists = [...rawLists].sort((a, b) => a.pos - b.pos);
    const allCards = rawCards.map((card) => this.normalizeCard(card, listsMap));

    const listsWithCards: TrelloList[] = sortedLists.map((list) => ({
      id: list.id,
      name: list.name,
      pos: list.pos,
      closed: list.closed,
      cards: allCards
        .filter((c) => c.statusId === list.id)
        .sort((a, b) => a.pos - b.pos),
    }));

    const now = new Date();
    const overdueCards = allCards.filter(
      (c) => c.due && !c.dueComplete && new Date(c.due) < now,
    ).length;
    const completedCards = allCards.filter((c) => c.dueComplete).length;

    return {
      fetchedAt: new Date().toISOString(),
      board: {
        id: boardInfo.id,
        name: boardInfo.name,
        desc: boardInfo.desc || "",
        url: boardInfo.url,
      },
      summary: {
        totalLists: rawLists.length,
        totalCards: allCards.length,
        overdueCards,
        completedCards,
      },
      members,
      lists: listsWithCards,
      cards: allCards,
    };
  }

  async fetchBoardReport(boardId: string): Promise<TrelloReportResponse> {
    return this.withCache<TrelloReportResponse>(
      `trello:board:report:${boardId}`,
      2 * 60 * 1000, // 2 phút
      () => this._fetchBoardReport(boardId),
    );
  }

  private async _fetchBoardReport(
    boardId: string,
  ): Promise<TrelloReportResponse> {
    let actions: RawTrelloAction[] = [];
    try {
      actions = await this.trelloFetch<RawTrelloAction[]>(
        `/boards/${boardId}/actions`,
        { limit: "50" },
      );
    } catch (err) {
      this.logger.warn(`Failed to fetch board actions:`, err);
    }

    const [boardInfo, rawLists, rawCards, members] = await Promise.all([
      this.trelloFetch<{ id: string; name: string; url: string }>(
        `/boards/${boardId}`,
      ),
      this.fetchLists(boardId),
      this.fetchCards(boardId),
      this.fetchBoardMembers(boardId),
    ]);

    const now = new Date();
    const todayStr = now.toISOString().split("T")[0];
    const listsMap = new Map<string, string>(
      rawLists.map((l) => [l.id, l.name]),
    );
    const sortedLists = [...rawLists].sort((a, b) => a.pos - b.pos);
    const allCards = rawCards.map((card) => this.normalizeCard(card, listsMap));

    const isDoneList = (name: string) => {
      const n = name.toLowerCase();
      return (
        n.includes("done") ||
        n.includes("completed") ||
        n.includes("archive") ||
        n.includes("hoàn thành")
      );
    };
    const isInProgressList = (name: string) => {
      const n = name.toLowerCase();
      return (
        n.includes("in progress") ||
        n.includes("doing") ||
        n.includes("đang làm")
      );
    };
    const isQCListOrLabel = (name: string) => {
      const n = name.toLowerCase();
      return (
        n.includes("qc") || n.includes("waiting qc") || n.includes("chờ qc")
      );
    };
    const isQCFailedListOrLabel = (name: string) => {
      const n = name.toLowerCase();
      return n.includes("qc failed");
    };

    const staffMetrics = new Map<string, TrelloStaffMetric>();
    members.forEach((m) => {
      staffMetrics.set(m.id, {
        ...m,
        activeTasks: 0,
        completedToday: 0,
        overdue: 0,
        qcFailed: 0,
      });
    });

    let tasksInProgress = 0;
    let waitingQC = 0;
    let totalOverdue = 0;
    let totalCompletedToday = 0;

    allCards.forEach((card) => {
      const listName = card.statusName;
      const isDone = isDoneList(listName);
      const isOverdue =
        card.due && !card.dueComplete && new Date(card.due) < now;

      if (!isDone && isInProgressList(listName)) tasksInProgress++;
      if (
        isQCListOrLabel(listName) ||
        card.labels.some((l) => isQCListOrLabel(l.name))
      )
        waitingQC++;
      if (isOverdue) totalOverdue++;
      if (card.dueComplete && card.due?.startsWith(todayStr))
        totalCompletedToday++;

      card.memberIds.forEach((mId) => {
        const metric = staffMetrics.get(mId);
        if (metric) {
          if (!isDone) metric.activeTasks++;
          if (isOverdue) metric.overdue++;
          if (
            isQCFailedListOrLabel(listName) ||
            card.labels.some((l) => isQCFailedListOrLabel(l.name))
          )
            metric.qcFailed++;
          if (card.dueComplete && card.due?.startsWith(todayStr))
            metric.completedToday++;
        }
      });
    });

    actions.forEach((action) => {
      const data = action.data as {
        listAfter?: { name: string };
        listBefore?: { name: string };
        card?: { id: string };
      };
      if (action.type === "updateCard" && data.listAfter && data.listBefore) {
        const listAfter = data.listAfter.name;
        const actionDate = action.date.split("T")[0];
        if (isDoneList(listAfter) && actionDate === todayStr) {
          const cardId = data.card?.id;
          if (cardId) {
            const card = allCards.find((c) => c.id === cardId);
            if (card) {
              card.memberIds.forEach((mId) => {
                const metric = staffMetrics.get(mId);
                if (metric) metric.completedToday++;
              });
            }
          }
        }
      }
    });

    const staffArray = Array.from(staffMetrics.values());
    const activeStaffCount = staffArray.filter((s) => s.activeTasks > 0).length;

    const liveActivity: TrelloActivity[] = actions.map((a) => ({
      id: a.id,
      type: a.type,
      date: a.date,
      memberCreator: {
        id: a.memberCreator.id,
        fullName: a.memberCreator.fullName,
        avatarUrl: a.memberCreator.avatarUrl
          ? `${a.memberCreator.avatarUrl}/50.png`
          : null,
      },
      data: a.data,
    }));

    const listsWithCards: TrelloList[] = sortedLists.map((list) => ({
      id: list.id,
      name: list.name,
      pos: list.pos,
      closed: list.closed,
      cards: allCards
        .filter((c) => c.statusId === list.id)
        .sort((a, b) => a.pos - b.pos),
    }));

    return {
      fetchedAt: now.toISOString(),
      board: { id: boardInfo.id, name: boardInfo.name, url: boardInfo.url },
      summary: {
        activeStaff: activeStaffCount,
        tasksInProgress,
        waitingQC,
        completedToday: totalCompletedToday,
        overdue: totalOverdue,
      },
      staff: staffArray,
      lists: listsWithCards,
      cards: allCards,
      liveActivity,
    };
  }

  async fetchCommandCenterReport(
    boardId: string,
  ): Promise<CommandCenterReport> {
    return this.withCache<CommandCenterReport>(
      `trello:board:cc:${boardId}`,
      2 * 60 * 1000, // 2 phút
      () => this._fetchCommandCenterReport(boardId),
    );
  }

  private async _fetchCommandCenterReport(
    boardId: string,
  ): Promise<CommandCenterReport> {
    let actions: RawTrelloAction[] = [];
    try {
      actions = await this.trelloFetch<RawTrelloAction[]>(
        `/boards/${boardId}/actions`,
        { limit: "100" },
      );
    } catch (err) {
      this.logger.warn(`Failed to fetch board actions:`, err);
    }

    const [boardInfo, rawLists, rawCards, members] = await Promise.all([
      this.trelloFetch<{ id: string; name: string; url: string }>(
        `/boards/${boardId}`,
      ),
      this.fetchLists(boardId),
      this.fetchCards(boardId),
      this.fetchBoardMembers(boardId),
    ]);

    const now = new Date();
    const todayStr = now.toISOString().split("T")[0];
    const listsMap = new Map<string, string>(
      rawLists.map((l) => [l.id, l.name]),
    );
    const sortedLists = [...rawLists].sort((a, b) => a.pos - b.pos);
    const allCards = rawCards.map((card) => this.normalizeCard(card, listsMap));

    // Classify lists into stage groups
    const listStageMap = new Map<string, StageGroup>();
    sortedLists.forEach((list) => {
      listStageMap.set(list.id, this.classifyStageGroup(list.name));
    });

    const operationsLists: OperationsList[] = sortedLists.map((list) => ({
      id: list.id,
      name: list.name,
      pos: list.pos,
      closed: list.closed,
      stageGroup: listStageMap.get(list.id) || "other",
      cards: allCards
        .filter((c) => c.statusId === list.id)
        .sort((a, b) => a.pos - b.pos),
    }));

    // Stage Pipeline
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
          name: this.STAGE_DISPLAY_NAMES[key],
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

    // Summary counters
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

    // Track cards moved to done today via actions
    const doneMovedTodayCardIds = new Set<string>();
    actions.forEach((action) => {
      const data = action.data as {
        listAfter?: { name: string; id?: string };
        listBefore?: { name: string };
        card?: { id: string };
      };
      if (action.type === "updateCard" && data.listAfter && data.listBefore) {
        const actionDate = action.date.split("T")[0];
        const afterGroup = this.classifyStageGroup(data.listAfter.name);
        if (afterGroup === "done" && actionDate === todayStr && data.card?.id) {
          doneMovedTodayCardIds.add(data.card.id);
        }
      }
    });

    // Staff workload tracking
    const staffMap = new Map<string, StaffWorkload>();
    members.forEach((m) => {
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
        bucketCounts: {},
        mainCurrentTask: null,
      });
    });

    allCards.forEach((card) => {
      const isDone = isDoneStage(card.statusId);
      const isDoing = isDoingStage(card.statusId);
      const isPending = isPendingStage(card.statusId);
      const isFix = isFixStage(card.statusId);
      const isOverdue = !!(
        card.due &&
        !card.dueComplete &&
        new Date(card.due) < now
      );
      const isMovedDoneToday = doneMovedTodayCardIds.has(card.id);

      if (isDoing) inProgress++;
      if (isPending) pendingCount++;
      if (isFix) needFixCount++;
      if (isOverdue) totalOverdue++;
      if (isMovedDoneToday) totalDoneToday++;

      card.memberIds.forEach((mId) => {
        const staff = staffMap.get(mId);
        if (!staff) return;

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

        if (isMovedDoneToday) staff.doneToday++;
      });
    });

    const staffArray = Array.from(staffMap.values());
    const activeStaffCount = staffArray.filter(
      (s) => s.currentTasks > 0,
    ).length;

    // Live Activity
    const liveActivity: TrelloActivity[] = actions.slice(0, 50).map((a) => ({
      id: a.id,
      type: a.type,
      date: a.date,
      memberCreator: {
        id: a.memberCreator.id,
        fullName: a.memberCreator.fullName,
        avatarUrl: a.memberCreator.avatarUrl
          ? `${a.memberCreator.avatarUrl}/50.png`
          : null,
      },
      data: a.data,
    }));

    return {
      fetchedAt: now.toISOString(),
      board: { id: boardInfo.id, name: boardInfo.name, url: boardInfo.url },
      summary: {
        totalTasks: totalCards,
        activeStaff: activeStaffCount,
        inProgress,
        pending: pendingCount,
        needFix: needFixCount,
        doneToday: totalDoneToday,
        overdue: totalOverdue,
      },
      stagePipeline,
      staff: staffArray,
      lists: operationsLists,
      cards: allCards,
      liveActivity,
    };
  }

  // ── Card-level endpoints ──

  async fetchCardDetails(cardId: string): Promise<Record<string, unknown>> {
    return this.withCache<Record<string, unknown>>(
      `trello:card:${cardId}`,
      60 * 1000, // 1 phút
      () =>
        this.trelloFetch<Record<string, unknown>>(`/cards/${cardId}`, {
          fields: "all",
          members: "true",
          member_fields: "fullName,username,avatarUrl",
          checklists: "all",
          actions: "all",
          labels: "true",
          attachments: "true",
          attachment_fields: "all",
        }),
    );
  }

  async fetchCardActions(cardId: string): Promise<RawTrelloAction[]> {
    return this.withCache<RawTrelloAction[]>(
      `trello:card:actions:${cardId}`,
      60 * 1000, // 1 phút
      () => this.trelloFetch<RawTrelloAction[]>(`/cards/${cardId}/actions`),
    );
  }

  // ── Image Proxy ──

  async proxyImage(
    imageUrl: string,
  ): Promise<{ buffer: Buffer; contentType: string }> {
    const allowedDomains = [
      "trello.com",
      "trellocdn.com",
      "trello-attachments.s3.amazonaws.com",
      "attachments.trellocdn.com",
    ];

    let parsedUrl: URL;
    try {
      parsedUrl = new URL(imageUrl);
    } catch {
      throw new HttpException("Invalid URL", HttpStatus.BAD_REQUEST);
    }

    const isAllowed = allowedDomains.some(
      (domain) =>
        parsedUrl.hostname === domain ||
        parsedUrl.hostname.endsWith(`.${domain}`),
    );
    if (!isAllowed) {
      throw new HttpException("URL domain not allowed", HttpStatus.FORBIDDEN);
    }

    let targetUrl = imageUrl;
    let headers: Record<string, string> = {
      "User-Agent": "Mozilla/5.0 (compatible; POD-CRM/1.0)",
    };

    if (parsedUrl.hostname.includes("trello.com")) {
      parsedUrl.searchParams.set("key", this.apiKey);
      parsedUrl.searchParams.set("token", this.token);
      targetUrl = parsedUrl.toString();

      headers["Authorization"] =
        `OAuth oauth_consumer_key="${this.apiKey}", oauth_token="${this.token}"`;

      const initialResponse = await fetch(targetUrl, {
        headers,
        redirect: "manual",
      });

      if (initialResponse.status >= 300 && initialResponse.status < 400) {
        const location = initialResponse.headers.get("location");
        if (location) {
          targetUrl = location;
          headers = { "User-Agent": "Mozilla/5.0 (compatible; POD-CRM/1.0)" };
        } else {
          throw new HttpException(
            "Redirect location missing",
            initialResponse.status,
          );
        }
      } else if (!initialResponse.ok) {
        throw new HttpException(
          `Failed to fetch image from Trello: ${initialResponse.status}`,
          initialResponse.status,
        );
      } else {
        const contentType =
          initialResponse.headers.get("content-type") || "image/jpeg";
        const arrayBuffer = await initialResponse.arrayBuffer();
        return { buffer: Buffer.from(arrayBuffer), contentType };
      }
    }

    const response = await fetch(targetUrl, { headers });
    if (!response.ok) {
      throw new HttpException(
        `Failed to fetch image: ${response.status}`,
        response.status,
      );
    }

    const contentType = response.headers.get("content-type") || "image/jpeg";
    const arrayBuffer = await response.arrayBuffer();
    return { buffer: Buffer.from(arrayBuffer), contentType };
  }
}
