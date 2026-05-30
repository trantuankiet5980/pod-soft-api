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

@ApiTags("auth") // added MR-005 fix - updated 2026-05-29
@ApiBearerAuth() // added MR-005 fix - updated 2026-05-29
@Controller("auth")
export class AuthController {
  constructor(private readonly usersService: UsersService) {}
  @Public()
  @UseGuards(LocalAuthGuard)
  @Post("login")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Login using username and password" })
  @ApiBody({ type: LoginDto })
  @ApiResponse({ status: 200, description: "Successfully logged in" })
  async login(@Req() req: Request) {
    const userDto = plainToInstance(UserResponseDto, req.user);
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
    const roles = (user.userRoles || [])
      .map((ur: any) => ur.role?.name)
      .filter(Boolean);

    // Fetch effective permissions (union of all roles, including group-inherited roles)
    const permissions = await this.usersService.getUserPermissions(user.id);

    return plainToInstance(UserResponseDto, {
      ...user,
      role: user.role,
      roles: [...new Set(roles)],
      permissions,
    }); 
  }
}
