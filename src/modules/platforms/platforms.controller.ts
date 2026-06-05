import { Roles } from "../../common/decorators/roles.decorator";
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
  UseInterceptors,
  Req,
} from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from "@nestjs/swagger";
import { plainToInstance } from "class-transformer";
import { RequireAdminPermission } from "../../common/decorators/permissions.decorator";
import { AdminModule, SystemAction, SystemFeature } from "../authorization/entities/permission.entity";
import { PlatformsService } from "./platforms.service";
import { CreatePlatformDto } from "./dto/create-platform.dto";
import { UpdatePlatformDto } from "./dto/update-platform.dto";
import { PlatformResponseDto } from "./dto/platform-response.dto";
import { PaginationDto } from "../../common/dto/pagination.dto";
import { PaginatedResponseDto } from "../../common/dto/paginated-response.dto";
import { AuditLog } from "../../common/decorators/audit-log.decorator";
import { AuditLogInterceptor } from "../../common/interceptors/audit-log.interceptor";

@Roles('Admin', 'Manager')
@Controller("platforms")
@ApiTags("Platforms")
@ApiBearerAuth()
@Roles('Admin', 'Manager')
@UseInterceptors(AuditLogInterceptor)
export class PlatformsController {
  constructor(private readonly platformsService: PlatformsService) {}

  @Post()
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.CREATE, SystemFeature.PLATFORM_MANAGEMENT)
  @ApiOperation({ summary: "Create a new platform (Admin only)" })
  @ApiResponse({ status: 201, type: PlatformResponseDto })
  @AuditLog("Platform Management", "Platforms", "Created platform {name}")
  async create(
    @Body() createPlatformDto: CreatePlatformDto,
  ): Promise<PlatformResponseDto> {
    const platform = await this.platformsService.create(createPlatformDto);
    return plainToInstance(PlatformResponseDto, platform);
  }

  @Get()
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.VIEW, SystemFeature.PLATFORM_MANAGEMENT)
  @ApiOperation({ summary: "Get all platforms (Admin only)" })
  @ApiResponse({ status: 200, type: PaginatedResponseDto<PlatformResponseDto> })
  async findAll(@Query() paginationDto: PaginationDto) {
    const result = await this.platformsService.findAll(paginationDto);
    return {
      ...result,
      data: result.data.map((platform) =>
        plainToInstance(PlatformResponseDto, platform),
      ),
    };
  }

  @Get(":id")
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.VIEW, SystemFeature.PLATFORM_MANAGEMENT)
  @ApiOperation({ summary: "Get platform by ID (Admin only)" })
  @ApiResponse({ status: 200, type: PlatformResponseDto })
  async findOne(
    @Param("id", ParseIntPipe) id: number,
  ): Promise<PlatformResponseDto> {
    const platform = await this.platformsService.findOneOrFail(id);
    return plainToInstance(PlatformResponseDto, platform);
  }

  @Patch(":id")
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.EDIT, SystemFeature.PLATFORM_MANAGEMENT)
  @ApiOperation({ summary: "Update a platform (Admin only)" })
  @ApiResponse({ status: 200, type: PlatformResponseDto })
  @AuditLog("Platform Management", "Platforms", "Updated platform")
  async update(
    @Param("id", ParseIntPipe) id: number,
    @Body() updatePlatformDto: UpdatePlatformDto,
    @Req() req: any,
  ): Promise<PlatformResponseDto> {
    const platform = await this.platformsService.update(id, updatePlatformDto);
    req['auditLogAction'] = `Updated platform ${platform.platformName}`;
    return plainToInstance(PlatformResponseDto, platform);
  }

  @Delete(":id")
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.DELETE, SystemFeature.PLATFORM_MANAGEMENT)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Soft delete a platform (Admin only)" })
  @ApiResponse({ status: 204 })
  @AuditLog("Platform Management", "Platforms", "Deleted platform")
  async remove(@Param("id", ParseIntPipe) id: number, @Req() req: any): Promise<void> {
    const platform = await this.platformsService.findOneOrFail(id);
    req['auditLogAction'] = `Deleted platform ${platform.platformName}`;
    await this.platformsService.remove(id);
  }
}
