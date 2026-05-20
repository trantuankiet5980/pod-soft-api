import { Test, TestingModule } from "@nestjs/testing";
import { TeamsController } from "./teams.controller";
import { TeamsService } from "./teams.service";

describe("TeamsController", () => {
  let controller: TeamsController;
  let service: TeamsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [TeamsController],
      providers: [
        {
          provide: TeamsService,
          useValue: {
            getWorkspaces: jest.fn().mockResolvedValue([]),
            getBoards: jest.fn().mockResolvedValue([]),
            getCommandCenterReport: jest.fn().mockResolvedValue({}),
          },
        },
      ],
    }).compile();

    controller = module.get<TeamsController>(TeamsController);
    service = module.get<TeamsService>(TeamsService);
  });

  it("should be defined", () => {
    expect(controller).toBeDefined();
  });

  describe("getWorkspaces", () => {
    it("should call teamsService.getWorkspaces", async () => {
      await controller.getWorkspaces();
      expect(service.getWorkspaces).toHaveBeenCalled();
    });
  });

  describe("getBoards", () => {
    it("should call teamsService.getBoards with workspaceId", async () => {
      const workspaceId = "test-workspace";
      await controller.getBoards(workspaceId);
      expect(service.getBoards).toHaveBeenCalledWith(workspaceId);
    });
  });

  describe("getCommandCenterReport", () => {
    it("should call teamsService.getCommandCenterReport with boardId and planId", async () => {
      const boardId = "test-board";
      const planId = "test-plan";
      await controller.getCommandCenterReport(boardId, { planId });
      expect(service.getCommandCenterReport).toHaveBeenCalledWith(
        boardId,
        planId,
      );
    });
  });
});
