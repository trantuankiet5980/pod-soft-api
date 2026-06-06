import { Controller, Get, Post, Body, Patch, Param, Delete, Query, ParseIntPipe } from "@nestjs/common";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { SubcategoriesService } from "./subcategories.service";
import { CreateSubcategoryDto } from "./dto/create-subcategory.dto";
import { UpdateSubcategoryDto } from "./dto/update-subcategory.dto";
import { RequireAdminPermission } from "../../common/decorators/permissions.decorator";
import { AdminModule, SystemAction, SystemFeature } from "../../modules/authorization/entities/permission.entity";

@Controller("assets/subcategories")
@ApiTags("Asset Subcategories")
@ApiBearerAuth()
export class SubcategoriesController {
  constructor(private readonly service: SubcategoriesService) {}

  @Get()
  @RequireAdminPermission(AdminModule.ASSETS, SystemAction.VIEW, SystemFeature.ASSET_TYPE)
  @ApiOperation({ summary: "Get all subcategories" })
  findAll(@Query("type") type?: string) {
    return this.service.findAll(type);
  }

  @Get(":id")
  @RequireAdminPermission(AdminModule.ASSETS, SystemAction.VIEW, SystemFeature.ASSET_TYPE)
  @ApiOperation({ summary: "Get subcategory by ID" })
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }

  @Post()
  @RequireAdminPermission(AdminModule.ASSETS, SystemAction.CREATE, SystemFeature.ASSET_TYPE)
  @ApiOperation({ summary: "Create a subcategory" })
  create(@Body() dto: CreateSubcategoryDto) {
    return this.service.create(dto);
  }

  @Patch(":id")
  @RequireAdminPermission(AdminModule.ASSETS, SystemAction.EDIT, SystemFeature.ASSET_TYPE)
  @ApiOperation({ summary: "Update a subcategory" })
  update(@Param("id", ParseIntPipe) id: number, @Body() dto: UpdateSubcategoryDto) {
    return this.service.update(id, dto);
  }

  @Delete(":id")
  @RequireAdminPermission(AdminModule.ASSETS, SystemAction.DELETE, SystemFeature.ASSET_TYPE)
  @ApiOperation({ summary: "Delete a subcategory" })
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.service.remove(id);
  }
}
