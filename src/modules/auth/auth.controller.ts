import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Req,
  Res,
  UseGuards,
} from "@nestjs/common";
import { ApiTags, ApiOperation, ApiResponse, ApiBody, ApiCookieAuth, ApiBearerAuth } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import { DataSource } from "typeorm";
import { Public } from "../../common/decorators/public.decorator";
import { AuthenticatedOnly } from "../../common/decorators/authenticated-only.decorator";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { Roles } from "../../common/decorators/roles.decorator";
import { RequireAdminPermission } from "../../common/decorators/permissions.decorator";
import { UserResponseDto } from "../users/dto/user-response.dto";
import { UsersService } from "../users/users.service";
import { plainToInstance } from "class-transformer";
import { LocalAuthGuard } from "./guards/local-auth.guard";
import { LoginDto } from "./dto/login.dto";
import { Request, Response } from "express";
import { getEffectiveRole, getRoleNames } from "../users/utils/user-access.util";
import { AdminModule, SystemAction, SystemFeature } from "../authorization/entities/permission.entity";

@ApiTags("auth") // added MR-005 fix - updated 2026-05-29
@ApiBearerAuth() // added MR-005 fix - updated 2026-05-29
@Controller("auth")
export class AuthController {
  constructor(
    private readonly usersService: UsersService,
    private readonly dataSource: DataSource,
  ) { }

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
  @Get("csrf")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Issue a CSRF cookie for browser clients" })
  @ApiResponse({ status: 200, description: "CSRF cookie issued" })
  getCsrfToken() {
    return { ok: true };
  }

  @Public()
  @UseGuards(LocalAuthGuard)
  @Post("login")
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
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
      req.logout((err: any) => {
        if (err) return reject(err);
        (req as any).session.destroy((err2: any) => {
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
  @AuthenticatedOnly()
  @ApiCookieAuth()
  @ApiOperation({ summary: "Get current user profile" })
  @ApiResponse({ status: 200, type: UserResponseDto })
  async getProfile(@CurrentUser() user: any): Promise<UserResponseDto> {
    return this.buildUserResponse(user.id);
  }

  @Get("sessions")
  @Roles('Admin')
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.VIEW, SystemFeature.EMPLOYEE_MANAGEMENT)
  @ApiCookieAuth()
  @ApiOperation({ summary: "List active login sessions" })
  async listSessions() {
    return this.dataSource.query(`
      SELECT
        sid,
        expire,
        sess #>> '{passport,user,id}' AS "userId",
        sess #>> '{passport,user,username}' AS "username",
        sess #>> '{passport,user,fullName}' AS "fullName"
      FROM "session"
      WHERE expire > NOW()
      ORDER BY expire DESC
    `);
  }

  @Delete("sessions/:sid")
  @Roles('Admin')
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.DELETE, SystemFeature.EMPLOYEE_MANAGEMENT)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiCookieAuth()
  @ApiOperation({ summary: "Revoke one login session by session ID" })
  async revokeSession(@Param("sid") sid: string): Promise<void> {
    await this.dataSource.query(`DELETE FROM "session" WHERE sid = $1`, [sid]);
  }

  @Delete("users/:id/sessions")
  @Roles('Admin')
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.DELETE, SystemFeature.EMPLOYEE_MANAGEMENT)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiCookieAuth()
  @ApiOperation({ summary: "Revoke all login sessions for one user" })
  async revokeUserSessions(
    @Param("id", ParseIntPipe) userId: number,
  ): Promise<void> {
    await this.dataSource.query(
      `
        DELETE FROM "session"
        WHERE sess #>> '{passport,user,id}' = $1
           OR sess #>> '{passport,user}' = $1
      `,
      [String(userId)],
    );
  }
}
