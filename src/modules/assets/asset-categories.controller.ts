import { Controller, Get, Post, Body } from "@nestjs/common";
import { ApiTags, ApiOperation, ApiCookieAuth, ApiBearerAuth } from "@nestjs/swagger";
import { AssetsService } from "./assets.service";
import { CreateAssetCategoryDto } from "./dto/create-category.dto";

import { Roles } from "../../common/decorators/roles.decorator";
import { RequireAdminPermission } from "../../common/decorators/permissions.decorator";
import { AdminModule, SystemAction, SystemFeature } from "../authorization/entities/permission.entity";

@ApiTags("Asset Categories")
@ApiBearerAuth()
@ApiCookieAuth()
@Controller("asset-categories")
export class AssetCategoriesController {
  constructor(private readonly assetsService: AssetsService) { }

  @Post()
  @Roles('Admin', 'Manager')
  @RequireAdminPermission(AdminModule.ASSETS, SystemAction.CREATE, SystemFeature.ASSET_TYPE)
  @ApiOperation({ summary: "Create a new asset category" })
  create(@Body() createDto: CreateAssetCategoryDto) {
    return this.assetsService.createCategory(createDto);
  }

  @Get()
  @Roles('Admin', 'Manager', 'Employee')
  @RequireAdminPermission(AdminModule.ASSETS, SystemAction.VIEW, SystemFeature.ASSET_TYPE)
  @ApiOperation({ summary: "Get all asset categories" })
  findAll() {
    return this.assetsService.findAllCategories();
  }
}
