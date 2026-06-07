import { Test, TestingModule } from "@nestjs/testing";
import { AuthService } from "./auth.service";
import { UsersService } from "../users/users.service";
import * as bcrypt from "bcrypt";
import { DataSource } from "typeorm";

jest.mock("bcrypt");

describe("AuthService", () => {
  let service: AuthService;
  let mockUsersService: jest.Mocked<Partial<UsersService>>;

  beforeEach(async () => {
    mockUsersService = {
      findByUsername: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: mockUsersService },
        {
          provide: DataSource,
          useValue: {
            getRepository: jest.fn().mockReturnValue({
              findOne: jest.fn().mockResolvedValue(null),
            }),
          },
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("should return the user if validation is successful", async () => {
    const mockUser: any = {
      id: 1,
      username: "test",
      passwordHash: "hashed",
      isSuperAdmin: true,
    };
    (mockUsersService.findByUsername as jest.Mock).mockResolvedValue(mockUser);
    (bcrypt.compare as jest.Mock).mockResolvedValue(true);

    const result = await service.validateUser("test", "password123");

    expect(result).toEqual(mockUser);
    expect(mockUsersService.findByUsername).toHaveBeenCalledWith("test");
    expect(bcrypt.compare).toHaveBeenCalledWith("password123", "hashed");
  });

  it("should return null if user is not found", async () => {
    (mockUsersService.findByUsername as jest.Mock).mockResolvedValue(null);

    const result = await service.validateUser("test", "password123");

    expect(result).toBeNull();
  });

  it("should return null if password compare fails", async () => {
    const mockUser: any = {
      id: 1,
      username: "test",
      passwordHash: "hashed",
      isSuperAdmin: true,
    };
    (mockUsersService.findByUsername as jest.Mock).mockResolvedValue(mockUser);
    (bcrypt.compare as jest.Mock).mockResolvedValue(false);

    const result = await service.validateUser("test", "wrongPassword");

    expect(result).toBeNull();
  });
});
