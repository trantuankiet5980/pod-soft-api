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
} from "@nestjs/swagger";
import { plainToInstance } from "class-transformer";
import { RolesService } from "../services/roles.service";
import { CreateRoleDto } from "../dto/create-role.dto";
import { UpdateRoleDto } from "../dto/update-role.dto";
import { RoleResponseDto } from "../dto/role-response.dto";
import { PaginationDto } from "../../../common/dto/pagination.dto";
import { PaginatedResponseDto } from "../../../common/dto/paginated-response.dto";

@ApiTags("roles")
@ApiCookieAuth()
@Controller("roles")
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  @Post()
  @ApiOperation({ summary: "Create a new role with optional permission IDs" })
  @ApiResponse({ status: 201, type: RoleResponseDto })
  async create(@Body() dto: CreateRoleDto): Promise<RoleResponseDto> {
    const role = await this.rolesService.create(dto);
    return plainToInstance(RoleResponseDto, role);
  }

  @Get()
  @ApiOperation({ summary: "List all roles with pagination and search" })
  @ApiResponse({ status: 200, type: PaginatedResponseDto<RoleResponseDto> })
  async findAll(@Query() paginationDto: PaginationDto) {
    const result = await this.rolesService.findAll(paginationDto);
    return {
      ...result,
      data: result.data.map((r) => plainToInstance(RoleResponseDto, r)),
    };
  }

  @Get(":id")
  @ApiOperation({ summary: "Get role by ID (includes permissions array)" })
  @ApiResponse({ status: 200, type: RoleResponseDto })
  async findOne(@Param("id", ParseIntPipe) id: number): Promise<RoleResponseDto> {
    const role = await this.rolesService.findOne(id);
    return plainToInstance(RoleResponseDto, role);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Update role. Pass permissionIds to replace the full permission set" })
  @ApiResponse({ status: 200, type: RoleResponseDto })
  async update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateRoleDto,
  ): Promise<RoleResponseDto> {
    const role = await this.rolesService.update(id, dto);
    return plainToInstance(RoleResponseDto, role);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Delete a role" })
  @ApiResponse({ status: 204 })
  async remove(@Param("id", ParseIntPipe) id: number): Promise<void> {
    await this.rolesService.remove(id);
  }
}
