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
  Put,
  UseInterceptors,
  Req,
} from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiCookieAuth,
  ApiBearerAuth,
} from "@nestjs/swagger";
import { plainToInstance } from "class-transformer";
import { IsArray, IsInt, ArrayUnique } from "class-validator";
import { Type } from "class-transformer";
import { ApiProperty } from "@nestjs/swagger";
import { GroupsService } from "../services/groups.service";
import { CreateGroupDto } from "../dto/create-group.dto";
import { UpdateGroupDto } from "../dto/update-group.dto";
import { GroupResponseDto } from "../dto/group-response.dto";
import { PaginationDto } from "../../../common/dto/pagination.dto";
import { PaginatedResponseDto } from "../../../common/dto/paginated-response.dto";
import { AuditLog } from "../../../common/decorators/audit-log.decorator";
import { AuditLogInterceptor } from "../../../common/interceptors/audit-log.interceptor";

class AssignRolesDto {
  @ApiProperty({ type: [Number], example: [1, 2] })
  @IsArray()
  @IsInt({ each: true })
  @ArrayUnique()
  @Type(() => Number)
  roleIds: number[];
}

@ApiTags("Groups")
@ApiBearerAuth()
@ApiCookieAuth()
@Controller("groups")
@UseInterceptors(AuditLogInterceptor)
export class GroupsController {
  constructor(private readonly groupsService: GroupsService) {}

  @Post()
  @ApiOperation({ summary: "Create a new group" })
  @ApiResponse({ status: 201, type: GroupResponseDto })
  @AuditLog("Users & Roles", "Groups", "Created group {name}")
  async create(@Body() dto: CreateGroupDto): Promise<GroupResponseDto> {
    const group = await this.groupsService.create(dto);
    return plainToInstance(GroupResponseDto, group);
  }

  @Get()
  @ApiOperation({ summary: "List all groups with pagination and search" })
  @ApiResponse({ status: 200, type: PaginatedResponseDto<GroupResponseDto> })
  async findAll(@Query() paginationDto: PaginationDto) {
    const result = await this.groupsService.findAll(paginationDto);
    return {
      ...result,
      data: result.data.map((g) => plainToInstance(GroupResponseDto, g)),
    };
  }

  @Get(":id")
  @ApiOperation({ summary: "Get group by ID (includes roles and their permissions)" })
  @ApiResponse({ status: 200, type: GroupResponseDto })
  async findOne(@Param("id", ParseIntPipe) id: number): Promise<GroupResponseDto> {
    const group = await this.groupsService.findOne(id);
    return plainToInstance(GroupResponseDto, group);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Update group name or description" })
  @ApiResponse({ status: 200, type: GroupResponseDto })
  @AuditLog("Users & Roles", "Groups", "Updated group {name}")
  async update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateGroupDto,
  ): Promise<GroupResponseDto> {
    const group = await this.groupsService.update(id, dto);
    return plainToInstance(GroupResponseDto, group);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Delete a group" })
  @ApiResponse({ status: 204 })
  @AuditLog("Users & Roles", "Groups", "Deleted group ID {id}")
  async remove(@Param("id", ParseIntPipe) id: number, @Req() req: any): Promise<void> {
    const group = await this.groupsService.findOne(id);
    req['auditLogAction'] = `Deleted group ${group.name}`;
    await this.groupsService.remove(id);
  }

  @Put(":id/roles")
  @ApiOperation({
    summary: "Assign roles to a group (replaces existing role assignments)",
  })
  @ApiResponse({ status: 200, type: GroupResponseDto })
  @AuditLog("Users & Roles", "Groups", "Assigned roles to group ID {id}")
  async assignRoles(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: AssignRolesDto,
  ): Promise<GroupResponseDto> {
    const group = await this.groupsService.assignRoles(id, dto.roleIds);
    return plainToInstance(GroupResponseDto, group);
  }
}
