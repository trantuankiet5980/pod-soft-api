import { Test, TestingModule } from "@nestjs/testing";
import { getRepositoryToken } from "@nestjs/typeorm";
import { DataSource, Repository } from "typeorm";
import { ConfigService } from "@nestjs/config";
import { CronJobsService } from "./cron-jobs.service";
import { CronWork } from "./entities/cron-work.entity";
import { SyncService } from "../sync/sync.service";
import { CashFlowSummaryService } from "../cash-flow/cash-flow-summary.service";

describe("CronJobsService", () => {
  let service: CronJobsService;
  let cronWorkRepo: Repository<CronWork>;
  let dataSource: DataSource;
  let configService: ConfigService;

  const mockQueryBuilder = {
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    setLock: jest.fn().mockReturnThis(),
    setOnLocked: jest.fn().mockReturnThis(),
    getMany: jest.fn().mockResolvedValue([]),
  };

  const mockCronWorkRepo = {
    createQueryBuilder: jest.fn(() => mockQueryBuilder),
    findOne: jest.fn(),
    findOneOrFail: jest.fn(),
    save: jest.fn((w) => Promise.resolve(w)),
  };

  const mockEntityManager = {
    getRepository: jest.fn(() => mockCronWorkRepo),
  };

  const mockDataSource = {
    transaction: jest.fn((cb) => cb(mockEntityManager)),
  };

  const mockConfigService = {
    get: jest.fn().mockReturnValue(true),
  };

  const mockSyncService = {
    syncTeeinblue: jest.fn(),
    syncShopify: jest.fn(),
    fullReconcile: jest.fn(),
  };

  const mockCashFlowSummaryService = {
    calculateDailySummary: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CronJobsService,
        {
          provide: getRepositoryToken(CronWork),
          useValue: mockCronWorkRepo,
        },
        {
          provide: DataSource,
          useValue: mockDataSource,
        },
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
        {
          provide: SyncService,
          useValue: mockSyncService,
        },
        {
          provide: CashFlowSummaryService,
          useValue: mockCashFlowSummaryService,
        },
      ],
    }).compile();

    service = module.get<CronJobsService>(CronJobsService);
    cronWorkRepo = module.get<Repository<CronWork>>(getRepositoryToken(CronWork));
    dataSource = module.get<DataSource>(DataSource);
    configService = module.get<ConfigService>(ConfigService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("should be defined and instantiable", () => {
    expect(service).toBeDefined();
    expect(service).toBeInstanceOf(CronJobsService);
  });

  describe("handleSchedulerTick", () => {
    it("should skip running if cron is disabled globally", async () => {
      mockConfigService.get.mockReturnValueOnce(false);

      await service.handleSchedulerTick();

      expect(mockDataSource.transaction).not.toHaveBeenCalled();
    });

    it("should query for due works if cron is enabled", async () => {
      mockConfigService.get.mockReturnValueOnce(true);
      mockQueryBuilder.getMany.mockResolvedValueOnce([]);

      await service.handleSchedulerTick();

      expect(mockDataSource.transaction).toHaveBeenCalled();
      expect(mockCronWorkRepo.createQueryBuilder).toHaveBeenCalledWith("work");
      expect(mockQueryBuilder.getMany).toHaveBeenCalled();
    });
  });

  describe("calculateNextRun helper", () => {
    it("should correctly parse expression to get next execution date", () => {
      const nextRunDate = (service as any).calculateNextRun("*/10 * * * *");
      expect(nextRunDate).toBeInstanceOf(Date);
      expect(nextRunDate.getTime()).toBeGreaterThan(Date.now());
    });

    it("should return fallback date if expression is invalid", () => {
      const nextRunDate = (service as any).calculateNextRun("invalid-cron-expression");
      expect(nextRunDate).toBeInstanceOf(Date);
      expect(nextRunDate.getTime()).toBeGreaterThan(Date.now());
    });
  });
});
