import { Test, TestingModule } from "@nestjs/testing";
import { AuthService } from "./auth.service";
import { UsersService } from "../users/users.service";
import { JwtService } from "@nestjs/jwt";
import { ConfigService } from "@nestjs/config";
import { UnauthorizedException } from "@nestjs/common";
import * as bcrypt from "bcrypt";
import { UserRole } from "../users/entities/user.entity";

jest.mock("bcrypt");

describe("AuthService", () => {
  let service: AuthService;
  let mockUsersService: jest.Mocked<Partial<UsersService>>;
  let mockJwtService: jest.Mocked<Partial<JwtService>>;
  let mockConfigService: jest.Mocked<Partial<ConfigService>>;

  beforeEach(async () => {
    mockUsersService = {
      findByUsername: jest.fn(),
      findOneOrFail: jest.fn(),
    };
    mockJwtService = {
      signAsync: jest.fn().mockResolvedValue("token"),
    };
    mockConfigService = {
      getOrThrow: jest.fn().mockReturnValue("secret"),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: mockUsersService },
        { provide: JwtService, useValue: mockJwtService },
        { provide: ConfigService, useValue: mockConfigService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it("should return tokens on successful login", async () => {
    const mockUser: any = {
      id: 1,
      username: "test",
      passwordHash: "hashed",
      role: UserRole.ADMIN,
    };
    (mockUsersService.findByUsername as jest.Mock).mockResolvedValue(mockUser);
    (bcrypt.compare as jest.Mock).mockResolvedValue(true);

    const result = await service.login({
      username: "test",
      password: "password123",
    });

    expect(result).toHaveProperty("accessToken", "token");
    expect(result).toHaveProperty("refreshToken", "token");
  });

  it("should throw UnauthorizedException on invalid credentials", async () => {
    (mockUsersService.findByUsername as jest.Mock).mockResolvedValue(null);

    await expect(
      service.login({ username: "test", password: "wrong" }),
    ).rejects.toThrow(UnauthorizedException);
  });
});
