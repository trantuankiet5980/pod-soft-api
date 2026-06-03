import { Controller, Post, Get, Res, UseGuards, Req, HttpCode, HttpStatus } from "@nestjs/common";
import { ApiTags, ApiOperation, ApiResponse, ApiBody, ApiCookieAuth, ApiBearerAuth } from "@nestjs/swagger";
import { Public } from "../../common/decorators/public.decorator";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { UserResponseDto } from "../users/dto/user-response.dto";
import { UsersService } from "../users/users.service";
import { plainToInstance } from "class-transformer";
import { LocalAuthGuard } from "./guards/local-auth.guard";
import { LoginDto } from "./dto/login.dto";
import { Request, Response } from "express";
import { getEffectiveRole, getRoleNames } from "../users/utils/user-access.util";

@ApiTags("auth") // added MR-005 fix - updated 2026-05-29
@ApiBearerAuth() // added MR-005 fix - updated 2026-05-29
@Controller("auth")
export class AuthController {
  constructor(private readonly usersService: UsersService) {}

  private async buildUserResponse(userId: number): Promise<UserResponseDto> {
    const user = await this.usersService.findOneOrFail(userId);
    const permissions = await this.usersService.getUserPermissions(userId);

    return plainToInstance(UserResponseDto, {
      ...user,
      role: getEffectiveRole(user),
      roles: getRoleNames(user),
      permissions,
    });
  }

  @Public()
  @UseGuards(LocalAuthGuard)
  @Post("login")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Login using username and password" })
  @ApiBody({ type: LoginDto })
  @ApiResponse({ status: 200, description: "Successfully logged in" })
  async login(@Req() req: Request) {
    const userDto = await this.buildUserResponse((req.user as any).id);
    return { user: userDto };
  }

  @Public()
  @Post("logout")
  @ApiCookieAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Logout and destroy session" })
  @ApiResponse({ status: 200, description: "Successfully logged out" })
  async logout(@Req() req: Request, @Res() res: Response) {
    return new Promise<void>((resolve, reject) => {
      req.logout((err) => {
        if (err) return reject(err);
        req.session.destroy((err2) => {
          if (err2) return reject(err2);
          // Expire connect.sid cookie trên browser ngay lập tức
          res.clearCookie('connect.sid', { path: '/' });
          res.json({ message: 'Logged out successfully' });
          resolve();
        });
      });
    });
  }

  @Get("me")
  @ApiCookieAuth()
  @ApiOperation({ summary: "Get current user profile" })
  @ApiResponse({ status: 200, type: UserResponseDto })
  async getProfile(@CurrentUser() user: any): Promise<UserResponseDto> {
    return this.buildUserResponse(user.id);
  }
}
