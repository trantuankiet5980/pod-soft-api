import { Test, TestingModule } from "@nestjs/testing";
import { ConfigService } from "@nestjs/config";
import { TeamsService } from "./teams.service";

describe("TeamsService", () => {
  let service: TeamsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TeamsService,
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn().mockImplementation((key: string) => {
              if (key === "msGraph.teamId") return "test-team-id";
              if (key === "msGraph.directoryId") return "test-directory-id";
              if (key === "msGraph.clientId") return "test-client-id";
              if (key === "msGraph.clientSecret") return "test-client-secret";
              return null;
            }),
          },
        },
      ],
    }).compile();

    service = module.get<TeamsService>(TeamsService);
  });

  it("should be defined", () => {
    expect(service).toBeDefined();
  });

  describe("getWorkspaces", () => {
    it("should return fallback workspace if fetch fails", async () => {
      const workspaces = await service.getWorkspaces();
      expect(workspaces).toEqual([
        {
          id: "test-team-id",
          name: "POD Operations Team",
          displayName: "POD Operations Team",
          url: "",
        },
      ]);
    });
  });
});
