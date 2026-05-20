import { Test, TestingModule } from "@nestjs/testing";
import { TasksService } from "./tasks.service";
import { getRepositoryToken } from "@nestjs/typeorm";
import { Task, TaskStatus } from "./entities/task.entity";
import { TaskChecklist } from "./entities/task-checklist.entity";
import { NotFoundException } from "@nestjs/common";
import { User } from "../users/entities/user.entity";

describe("TasksService", () => {
  let service: TasksService;
  let mockTaskRepo: any;
  let mockChecklistRepo: any;
  let mockUserRepo: any;

  beforeEach(async () => {
    mockTaskRepo = {
      create: jest.fn().mockImplementation((dto) => dto),
      save: jest
        .fn()
        .mockImplementation((task) => Promise.resolve({ id: 1, ...task })),
      findOne: jest.fn(),
      createQueryBuilder: jest.fn(),
    };
    mockChecklistRepo = {
      create: jest.fn().mockImplementation((dto) => dto),
      save: jest
        .fn()
        .mockImplementation((c) => Promise.resolve({ id: 1, ...c })),
    };
    mockUserRepo = {
      find: jest.fn().mockResolvedValue([]),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TasksService,
        { provide: getRepositoryToken(Task), useValue: mockTaskRepo },
        {
          provide: getRepositoryToken(TaskChecklist),
          useValue: mockChecklistRepo,
        },
        { provide: getRepositoryToken(User), useValue: mockUserRepo },
      ],
    }).compile();

    service = module.get<TasksService>(TasksService);
  });

  it("should create a task", async () => {
    const dto: any = { title: "Test Task", status: TaskStatus.TODO };
    const user: any = { id: 1 };
    const result = await service.create(dto, user);
    expect(result).toMatchObject({ title: "Test Task", createdById: 1 });
  });

  it("should find one task or throw", async () => {
    mockTaskRepo.findOne.mockResolvedValue({
      id: 1,
      isDeleted: false,
      checklists: [],
    });
    const result = await service.findOneOrFail(1);
    expect(result.id).toBe(1);

    mockTaskRepo.findOne.mockResolvedValue(null);
    await expect(service.findOneOrFail(99)).rejects.toThrow(NotFoundException);
  });
});
