import { Controller, Get, Post, Body } from "@nestjs/common";
import { ApiTags, ApiOperation, ApiCookieAuth } from "@nestjs/swagger";
import { AssetsService } from "./assets.service";
import { CreateAssetCategoryDto } from "./dto/create-category.dto";

import { Roles } from "../../common/decorators/roles.decorator";
import { UserRole } from "../users/entities/user.entity";

@ApiTags("Asset Categories")
@ApiCookieAuth()
@Controller("asset-categories")
export class AssetCategoriesController {
  constructor(private readonly assetsService: AssetsService) { }

  @Post()
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  @ApiOperation({ summary: "Create a new asset category" })
  create(@Body() createDto: CreateAssetCategoryDto) {
    return this.assetsService.createCategory(createDto);
  }

  @Get()
  @Roles(UserRole.ADMIN, UserRole.MANAGER, UserRole.EMPLOYEE)
  @ApiOperation({ summary: "Get all asset categories" })
  findAll() {
    return this.assetsService.findAllCategories();
  }
}
