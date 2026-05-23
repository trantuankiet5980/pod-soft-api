import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  ParseIntPipe,
  HttpCode,
  HttpStatus,
} from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiCookieAuth,
  ApiBearerAuth,
} from "@nestjs/swagger";
import { plainToInstance } from "class-transformer";
import { UsersService } from "./users.service";
import { CreateUserDto } from "./dto/create-user.dto";
import { UpdateUserDto } from "./dto/update-user.dto";
import { UserResponseDto } from "./dto/user-response.dto";
import { PaginationDto } from "../../common/dto/pagination.dto";
import { PaginatedResponseDto } from "../../common/dto/paginated-response.dto";
import { Roles } from "../../common/decorators/roles.decorator";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { RequestUser } from "../../common/types/request-user.interface";
import { UserRole } from "./entities/user.entity";

@ApiTags("users")
@ApiCookieAuth()
@ApiBearerAuth()
@Controller("users")
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: "Create a new user (Admin only)" })
  @ApiResponse({ status: 201, type: UserResponseDto })
  async create(@Body() createUserDto: CreateUserDto): Promise<UserResponseDto> {
    const user = await this.usersService.create(createUserDto);
    return plainToInstance(UserResponseDto, user);
  }

  @Get()
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({
    summary: "Get all users with search & pagination (Admin, Manager only)",
  })
  @ApiResponse({ status: 200, type: PaginatedResponseDto<UserResponseDto> })
  async findAll(@Query() paginationDto: PaginationDto) {
    const result = await this.usersService.findAll(paginationDto);
    return {
      ...result,
      data: result.data.map((user) => plainToInstance(UserResponseDto, user)),
    };
  }

  @Get(":id")
  @ApiOperation({ summary: "Get user by ID" })
  @ApiResponse({ status: 200, type: UserResponseDto })
  async findOne(
    @Param("id", ParseIntPipe) id: number,
  ): Promise<UserResponseDto> {
    const user = await this.usersService.findOneOrFail(id);
    return plainToInstance(UserResponseDto, user);
  }

  @Patch(":id")
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: "Update user (Admin only)" })
  @ApiResponse({ status: 200, type: UserResponseDto })
  async update(
    @Param("id", ParseIntPipe) id: number,
    @Body() updateUserDto: UpdateUserDto,
  ): Promise<UserResponseDto> {
    const user = await this.usersService.update(id, updateUserDto);
    return plainToInstance(UserResponseDto, user);
  }

  @Delete(":id")
  @Roles(UserRole.ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Soft delete user (Admin only)" })
  @ApiResponse({ status: 204 })
  async remove(@Param("id", ParseIntPipe) id: number): Promise<void> {
    await this.usersService.remove(id);
  }

  @Get(":id/activity-logs")
  @ApiOperation({ summary: "Get user activity logs" })
  @ApiResponse({ status: 200 })
  async getActivityLogs(@Param("id", ParseIntPipe) id: number) {
    return this.usersService.getActivityLogs(id);
  }

  @Get("me/nav-preferences")
  @ApiOperation({ summary: "Get current user navigation preferences" })
  @ApiResponse({ status: 200 })
  async getNavPreference(@CurrentUser() user: RequestUser): Promise<{ manager: string[]; employee: string[] }> {
    return this.usersService.getNavPreference(user.id);
  }

  @Patch("me/nav-preferences")
  @ApiOperation({ summary: "Update current user navigation preferences" })
  @ApiResponse({ status: 204 })
  @HttpCode(HttpStatus.NO_CONTENT)
  async updateNavPreference(
    @CurrentUser() user: RequestUser,
    @Body("navOrder") navOrder: { manager: string[]; employee: string[] },
  ): Promise<void> {
    await this.usersService.updateNavPreference(user.id, navOrder);
  }
}
