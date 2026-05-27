import { Controller, Get, Post, Body, Patch, Param, Req, ParseIntPipe, Query } from "@nestjs/common";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { AssetsService } from "./assets.service";
import { CreateAssetDto } from "./dto/create-asset.dto";
import { UpdateAssetDto } from "./dto/update-asset.dto";
import { AssignAssetDto, RevokeAssetDto, UpdateAssetStatusDto } from "./dto/asset-actions.dto";

import { Roles } from "../../common/decorators/roles.decorator";
import { UserRole } from "../users/entities/user.entity";

@Controller("assets")
@ApiTags("Assets")
@ApiBearerAuth()
export class AssetsController {
  constructor(private readonly assetsService: AssetsService) { }

  @Post()
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: "Create a new asset batch" })
  create(@Body() createAssetDto: CreateAssetDto, @Req() req: any) {
    return this.assetsService.createAsset(createAssetDto, req.user.id);
  }

  @Get()
  @Roles(UserRole.ADMIN, UserRole.MANAGER, UserRole.EMPLOYEE)
  @ApiOperation({ summary: "Get all assets" })
  findAll(@Query() query: any) {
    return this.assetsService.findAllAssets(query);
  }

  @Get("dashboard/summary")
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: "Get dashboard summary" })
  getDashboardSummary() {
    return this.assetsService.getDashboardSummary();
  }

  @Get("dashboard/by-department")
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: "Get dashboard by department" })
  getDashboardByDepartment() {
    return this.assetsService.getDashboardByDepartment();
  }

  @Get("alerts")
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: "Get asset alerts" })
  getAlerts() {
    return []; // Handled inside summary for now, but placeholder for separate call
  }

  @Get(":id")
  @Roles(UserRole.ADMIN, UserRole.MANAGER, UserRole.EMPLOYEE)
  @ApiOperation({ summary: "Get asset details by ID" })
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.assetsService.getAssetById(id);
  }

  @Patch(":id")
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: "Update an asset (e.g. name, quantity)" })
  update(@Param("id", ParseIntPipe) id: number, @Body() updateDto: UpdateAssetDto, @Req() req: any) {
    return this.assetsService.updateAsset(id, updateDto, req.user.id);
  }

  @Post(":id/assign")
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: "Assign an asset to a user/department" })
  assign(@Param("id", ParseIntPipe) id: number, @Body() assignDto: AssignAssetDto, @Req() req: any) {
    return this.assetsService.assignAsset(id, assignDto, req.user.id);
  }

  @Post(":id/revoke")
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: "Revoke an asset from a user" })
  revoke(@Param("id", ParseIntPipe) id: number, @Body() revokeDto: RevokeAssetDto, @Req() req: any) {
    return this.assetsService.revokeAsset(id, revokeDto, req.user.id);
  }

  @Patch(":id/status")
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: "Update asset quantity status" })
  updateStatus(@Param("id", ParseIntPipe) id: number, @Body() statusDto: UpdateAssetStatusDto, @Req() req: any) {
    return this.assetsService.updateStatus(id, statusDto, req.user.id);
  }

  @Get(":id/history")
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: "Get asset full history" })
  getHistory(@Param("id", ParseIntPipe) id: number) {
    return this.assetsService.getAssetHistory(id);
  }
}
