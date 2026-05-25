import { Controller, Get, Post, Body, Patch, Param, Req, ParseIntPipe } from "@nestjs/common";
import { ApiTags, ApiOperation, ApiCookieAuth } from "@nestjs/swagger";
import { AssetsService } from "./assets.service";
import { CreateAssetDto } from "./dto/create-asset.dto";
import { AssignAssetDto, RevokeAssetDto, UpdateAssetStatusDto } from "./dto/asset-actions.dto";

import { Roles } from "../../common/decorators/roles.decorator";
import { UserRole } from "../users/entities/user.entity";

@ApiTags("Assets")
@ApiCookieAuth()
@Controller("assets")
export class AssetsController {
  constructor(private readonly assetsService: AssetsService) { }

  @Post()
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: "Create a new asset" })
  create(@Body() createAssetDto: CreateAssetDto, @Req() req: any) {
    return this.assetsService.createAsset(createAssetDto, req.user.id);
  }

  @Get()
  @Roles(UserRole.ADMIN, UserRole.MANAGER, UserRole.EMPLOYEE)
  @ApiOperation({ summary: "Get all assets" })
  findAll() {
    return this.assetsService.findAllAssets();
  }

  @Patch(":id/assign")
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: "Assign an asset to a user" })
  assign(@Param("id", ParseIntPipe) id: number, @Body() assignDto: AssignAssetDto, @Req() req: any) {
    return this.assetsService.assignAsset(id, assignDto, req.user.id);
  }

  @Patch(":id/revoke")
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: "Revoke an asset from a user" })
  revoke(@Param("id", ParseIntPipe) id: number, @Body() revokeDto: RevokeAssetDto, @Req() req: any) {
    return this.assetsService.revokeAsset(id, revokeDto, req.user.id);
  }

  @Patch(":id/status")
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: "Update asset status" })
  updateStatus(@Param("id", ParseIntPipe) id: number, @Body() statusDto: UpdateAssetStatusDto, @Req() req: any) {
    return this.assetsService.updateStatus(id, statusDto, req.user.id);
  }

  @Get(":id/history")
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: "Get asset history" })
  getHistory(@Param("id", ParseIntPipe) id: number) {
    return this.assetsService.getAssetHistory(id);
  }
}
