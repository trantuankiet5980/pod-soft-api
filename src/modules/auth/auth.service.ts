import { Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { ConfigService } from "@nestjs/config";
import { UsersService } from "../users/users.service";
import { LoginDto } from "./dto/login.dto";
import { TokensResponseDto } from "./dto/tokens-response.dto";
import { User } from "../users/entities/user.entity";
import * as bcrypt from "bcrypt";
import { RequestUser } from "../../common/types/request-user.interface";

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async login(dto: LoginDto): Promise<TokensResponseDto> {
    const user = await this.usersService.findByUsername(dto.username);
    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      throw new UnauthorizedException("Invalid credentials");
    }
    return this.generateTokens(user);
  }

  async refreshToken(user: RequestUser): Promise<TokensResponseDto> {
    const fullUser = await this.usersService.findOneOrFail(user.id);
    return this.generateTokens(fullUser);
  }

  private async generateTokens(user: User): Promise<TokensResponseDto> {
    const payload = { sub: user.id, username: user.username, role: user.role };
    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: this.configService.getOrThrow("jwt.secret"),
        expiresIn: "15m",
      }),
      this.jwtService.signAsync(payload, {
        secret: this.configService.getOrThrow("jwt.refreshSecret"),
        expiresIn: "7d",
      }),
    ]);
    return { accessToken, refreshToken };
  }
}
