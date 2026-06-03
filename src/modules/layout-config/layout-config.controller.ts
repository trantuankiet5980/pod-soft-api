import { Roles } from "../../common/decorators/roles.decorator";
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Put,
  Query,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiCookieAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { RequireAdminPermission } from "../../common/decorators/permissions.decorator";
import { AdminModule, SystemAction, SystemFeature } from "../authorization/entities/permission.entity";
import { LayoutComponentConfigDto } from "./dto/layout-component-config.dto";
import { LayoutConfigQueryDto } from "./dto/layout-config-query.dto";
import { SaveLayoutDto } from "./dto/save-layout.dto";
import { LayoutConfigService } from "./layout-config.service";

@ApiTags("layout-config")
@ApiBearerAuth()
@ApiCookieAuth()
@Roles('Admin', 'Manager')
@Controller("layout-config")
@Roles('Admin', 'Manager')
export class LayoutConfigController {
  constructor(private readonly layoutConfigService: LayoutConfigService) {}

  @Get()
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.VIEW, SystemFeature.DASHBOARD_LAYOUT)
  @ApiOperation({ summary: "Get saved layout override for a screen" })
  @ApiResponse({ status: 200, type: [LayoutComponentConfigDto] })
  async getConfig(
    @Query() query: LayoutConfigQueryDto,
    @CurrentUser("id") userId: number,
  ) {
    return this.layoutConfigService.getConfig(
      userId,
      query.screen,
      query.scope,
    );
  }

  @Put()
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.EDIT, SystemFeature.DASHBOARD_LAYOUT)
  @ApiOperation({ summary: "Save layout override for a screen" })
  @ApiResponse({ status: 200, type: [LayoutComponentConfigDto] })
  async saveConfig(
    @Body() dto: SaveLayoutDto,
    @CurrentUser("id") userId: number,
  ) {
    return this.layoutConfigService.save(userId, dto);
  }

  @Delete("reset")
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.DELETE, SystemFeature.DASHBOARD_LAYOUT)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Reset layout override for a screen" })
  @ApiResponse({ status: 200, type: [LayoutComponentConfigDto] })
  async reset(
    @Query() query: LayoutConfigQueryDto,
    @CurrentUser("id") userId: number,
  ) {
    return this.layoutConfigService.reset(userId, query.screen, query.scope);
  }
}
