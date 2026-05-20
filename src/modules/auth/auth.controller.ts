import { Controller, Post, Body, Get, UseGuards } from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from "@nestjs/swagger";
import { AuthService } from "./auth.service";
import { UsersService } from "../users/users.service";
import { LoginDto } from "./dto/login.dto";
import { TokensResponseDto } from "./dto/tokens-response.dto";
import { Public } from "../../common/decorators/public.decorator";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { RequestUser } from "../../common/types/request-user.interface";
import { UserResponseDto } from "../users/dto/user-response.dto";
import { plainToInstance } from "class-transformer";
import { AuthGuard } from "@nestjs/passport";

@ApiTags("auth")
@Controller("auth")
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly usersService: UsersService,
  ) {}

  @Public()
  @Post("login")
  @ApiOperation({ summary: "Login and get tokens" })
  @ApiResponse({ status: 201, type: TokensResponseDto })
  async login(@Body() dto: LoginDto): Promise<TokensResponseDto> {
    return this.authService.login(dto);
  }

  @Public()
  @UseGuards(AuthGuard("jwt-refresh"))
  @Post("refresh")
  @ApiBearerAuth()
  @ApiOperation({ summary: "Refresh tokens using refresh token" })
  @ApiResponse({ status: 201, type: TokensResponseDto })
  async refresh(@CurrentUser() user: RequestUser): Promise<TokensResponseDto> {
    return this.authService.refreshToken(user);
  }

  @Get("me")
  @ApiBearerAuth()
  @ApiOperation({ summary: "Get current user profile" })
  @ApiResponse({ status: 200, type: UserResponseDto })
  async getProfile(@CurrentUser() user: RequestUser): Promise<UserResponseDto> {
    const fullUser = await this.usersService.findOneOrFail(user.id);
    return plainToInstance(UserResponseDto, fullUser);
  }
}
