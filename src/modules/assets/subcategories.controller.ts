import { Controller, Get, Post, Body, Patch, Param, Delete, Query, ParseIntPipe } from "@nestjs/common";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { SubcategoriesService } from "./subcategories.service";
import { CreateSubcategoryDto } from "./dto/create-subcategory.dto";
import { UpdateSubcategoryDto } from "./dto/update-subcategory.dto";
import { Roles } from "../../common/decorators/roles.decorator";

@Controller("assets/subcategories")
@ApiTags("Asset Subcategories")
@ApiBearerAuth()
export class SubcategoriesController {
  constructor(private readonly service: SubcategoriesService) {}

  @Get()
  @Roles("Admin", "Manager", "Employee")
  @ApiOperation({ summary: "Get all subcategories" })
  findAll(@Query("type") type?: string) {
    return this.service.findAll(type);
  }

  @Get(":id")
  @Roles("Admin", "Manager")
  @ApiOperation({ summary: "Get subcategory by ID" })
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }

  @Post()
  @Roles("Admin", "Manager")
  @ApiOperation({ summary: "Create a subcategory" })
  create(@Body() dto: CreateSubcategoryDto) {
    return this.service.create(dto);
  }

  @Patch(":id")
  @Roles("Admin", "Manager")
  @ApiOperation({ summary: "Update a subcategory" })
  update(@Param("id", ParseIntPipe) id: number, @Body() dto: UpdateSubcategoryDto) {
    return this.service.update(id, dto);
  }

  @Delete(":id")
  @Roles("Admin", "Manager")
  @ApiOperation({ summary: "Delete a subcategory" })
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.service.remove(id);
  }
}
