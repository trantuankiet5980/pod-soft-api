import { Controller, Get, Post, Body } from "@nestjs/common";
import { ApiTags, ApiOperation, ApiCookieAuth, ApiBearerAuth } from "@nestjs/swagger";
import { AssetsService } from "./assets.service";
import { CreateAssetCategoryDto } from "./dto/create-category.dto";

import { Roles } from "../../common/decorators/roles.decorator";

@ApiTags("Asset Categories")
@ApiBearerAuth()
@ApiCookieAuth()
@Controller("asset-categories")
export class AssetCategoriesController {
  constructor(private readonly assetsService: AssetsService) { }

  @Post()
  @Roles('Admin', 'Manager')
  @ApiOperation({ summary: "Create a new asset category" })
  create(@Body() createDto: CreateAssetCategoryDto) {
    return this.assetsService.createCategory(createDto);
  }

  @Get()
  @Roles('Admin', 'Manager', 'Employee')
  @ApiOperation({ summary: "Get all asset categories" })
  findAll() {
    return this.assetsService.findAllCategories();
  }
}
