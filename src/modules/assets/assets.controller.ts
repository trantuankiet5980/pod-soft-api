import { Controller, Get, Post, Body, Patch, Param, Req, ParseIntPipe, Query } from "@nestjs/common";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { AssetsService } from "./assets.service";
import { CreateAssetDto } from "./dto/create-asset.dto";
import { UpdateAssetDto } from "./dto/update-asset.dto";
import { AssignAssetDto, RevokeAssetDto, UpdateAssetStatusDto } from "./dto/asset-actions.dto";

import { Roles } from "../../common/decorators/roles.decorator";
import { RequireAdminPermission } from "../../common/decorators/permissions.decorator";
import { AdminModule, SystemAction, SystemFeature } from "../authorization/entities/permission.entity";

@Controller("assets")
@ApiTags("Assets")
@ApiBearerAuth()
export class AssetsController {
  constructor(private readonly assetsService: AssetsService) { }

  @Post()
  @Roles('Admin', 'Manager')
  @RequireAdminPermission(AdminModule.ASSETS, SystemAction.CREATE, SystemFeature.ASSET_TYPE)
  @ApiOperation({ summary: "Create a new asset batch" })
  create(@Body() createAssetDto: CreateAssetDto, @Req() req: any) {
    return this.assetsService.createAsset(createAssetDto, req.user.id);
  }

  @Get()
  @Roles('Admin', 'Manager', 'Employee')
  @RequireAdminPermission(AdminModule.ASSETS, SystemAction.VIEW, SystemFeature.ASSET_TYPE)
  @ApiOperation({ summary: "Get all assets" })
  findAll(@Query() query: any) {
    return this.assetsService.findAllAssets(query);
  }

  @Get("dashboard/summary")
  @Roles('Admin', 'Manager')
  @RequireAdminPermission(AdminModule.ASSETS, SystemAction.VIEW, SystemFeature.ASSET_DASHBOARD)
  @ApiOperation({ summary: "Get dashboard summary" })
  getDashboardSummary(@Query() query: any) {
    return this.assetsService.getDashboardSummary(query);
  }

  @Get("dashboard/by-department")
  @Roles('Admin', 'Manager')
  @RequireAdminPermission(AdminModule.ASSETS, SystemAction.VIEW, SystemFeature.ASSET_DASHBOARD)
  @ApiOperation({ summary: "Get dashboard by department" })
  getDashboardByDepartment() {
    return this.assetsService.getDashboardByDepartment();
  }

  @Get("alerts")
  @Roles('Admin', 'Manager')
  @RequireAdminPermission(AdminModule.ASSETS, SystemAction.VIEW, SystemFeature.ASSET_DASHBOARD)
  @ApiOperation({ summary: "Get asset alerts" })
  getAlerts() {
    return []; // Handled inside summary for now, but placeholder for separate call
  }

  @Get(":id([0-9]+)")
  @Roles('Admin', 'Manager', 'Employee')
  @RequireAdminPermission(AdminModule.ASSETS, SystemAction.VIEW, SystemFeature.ASSET_TYPE)
  @ApiOperation({ summary: "Get asset details by ID" })
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.assetsService.getAssetById(id);
  }

  @Patch(":id([0-9]+)")
  @Roles('Admin', 'Manager')
  @RequireAdminPermission(AdminModule.ASSETS, SystemAction.EDIT, SystemFeature.ASSET_TYPE)
  @ApiOperation({ summary: "Update an asset (e.g. name, quantity)" })
  update(@Param("id", ParseIntPipe) id: number, @Body() updateDto: UpdateAssetDto, @Req() req: any) {
    return this.assetsService.updateAsset(id, updateDto, req.user.id);
  }

  @Post(":id([0-9]+)/assign")
  @Roles('Admin', 'Manager')
  @RequireAdminPermission(AdminModule.ASSETS, SystemAction.EDIT, SystemFeature.ASSET_TYPE)
  @ApiOperation({ summary: "Assign an asset to a user/department" })
  assign(@Param("id", ParseIntPipe) id: number, @Body() assignDto: AssignAssetDto, @Req() req: any) {
    return this.assetsService.assignAsset(id, assignDto, req.user.id);
  }

  @Post(":id([0-9]+)/revoke")
  @Roles('Admin', 'Manager')
  @RequireAdminPermission(AdminModule.ASSETS, SystemAction.EDIT, SystemFeature.ASSET_TYPE)
  @ApiOperation({ summary: "Revoke an asset from a user" })
  revoke(@Param("id", ParseIntPipe) id: number, @Body() revokeDto: RevokeAssetDto, @Req() req: any) {
    return this.assetsService.revokeAsset(id, revokeDto, req.user.id);
  }

  @Patch(":id([0-9]+)/status")
  @Roles('Admin', 'Manager')
  @RequireAdminPermission(AdminModule.ASSETS, SystemAction.EDIT, SystemFeature.ASSET_TYPE)
  @ApiOperation({ summary: "Update asset quantity status" })
  updateStatus(@Param("id", ParseIntPipe) id: number, @Body() statusDto: UpdateAssetStatusDto, @Req() req: any) {
    return this.assetsService.updateStatus(id, statusDto, req.user.id);
  }

  @Get(":id([0-9]+)/history")
  @Roles('Admin', 'Manager')
  @RequireAdminPermission(AdminModule.ASSETS, SystemAction.VIEW, SystemFeature.ASSET_TYPE)
  @ApiOperation({ summary: "Get asset full history" })
  getHistory(@Param("id", ParseIntPipe) id: number) {
    return this.assetsService.getAssetHistory(id);
  }

  @Patch("assignments/:assignmentId")
  @Roles('Admin', 'Manager')
  @RequireAdminPermission(AdminModule.ASSETS, SystemAction.EDIT, SystemFeature.ASSET_TYPE)
  @ApiOperation({ summary: "Update assignment (e.g. assign employee)" })
  updateAssignment(
    @Param("assignmentId", ParseIntPipe) assignmentId: number,
    @Body() body: { employeeId?: number },
    @Req() req: any,
  ) {
    return this.assetsService.updateAssignment(assignmentId, body, req.user.id);
  }

  @Patch("items/:itemId")
  @Roles('Admin', 'Manager')
  @RequireAdminPermission(AdminModule.ASSETS, SystemAction.EDIT, SystemFeature.ASSET_TYPE)
  @ApiOperation({ summary: "Update specific asset item details (name, code, status)" })
  updateItem(
    @Param("itemId", ParseIntPipe) itemId: number,
    @Body() body: any,
    @Req() req: any,
  ) {
    return this.assetsService.updateAssetItem(itemId, body, req.user.id);
  }
}
