import { Controller, Get, Post, Body, Patch, Param, Delete, ParseIntPipe, Query } from "@nestjs/common";
import { ApiTags, ApiOperation, ApiBearerAuth, ApiCookieAuth } from "@nestjs/swagger";
import { PositionsService } from "./positions.service";
import { CreatePositionDto } from "./dto/create-position.dto";
import { UpdatePositionDto } from "./dto/update-position.dto";
import { Roles } from "../../common/decorators/roles.decorator";
import { RequireAdminPermission } from "../../common/decorators/permissions.decorator";
import { AuthenticatedOnly } from "../../common/decorators/authenticated-only.decorator";
import { AdminModule, SystemAction, SystemFeature } from "../authorization/entities/permission.entity";
import { PaginationDto } from "../../common/dto/pagination.dto";

@Controller('positions')
@ApiTags('Positions')
@ApiCookieAuth()
@ApiBearerAuth()
export class PositionsController {
  constructor(private readonly positionsService: PositionsService) {}

  @Get()
  @Roles('Admin', 'Manager', 'Employee')
  @AuthenticatedOnly()
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.VIEW, SystemFeature.POSITIONS)
  @ApiOperation({ summary: "Get all positions" })
  async findAll(@Query() query: PaginationDto & { departmentId?: number }) {
    return this.positionsService.findAll(query);
  }

  @Post()
  @Roles('Admin', 'Manager')
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.CREATE, SystemFeature.POSITIONS)
  @ApiOperation({ summary: 'Create a position' })
  create(@Body() createPositionDto: CreatePositionDto) {
    return this.positionsService.create(createPositionDto);
  }

  @Get(':id')
  @Roles('Admin', 'Manager', 'Employee')
  @AuthenticatedOnly()
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.VIEW, SystemFeature.POSITIONS)
  @ApiOperation({ summary: 'Get a position by id' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.positionsService.findOne(id);
  }

  @Patch(':id')
  @Roles('Admin', 'Manager')
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.EDIT, SystemFeature.POSITIONS)
  @ApiOperation({ summary: 'Update a position' })
  update(@Param('id', ParseIntPipe) id: number, @Body() updatePositionDto: UpdatePositionDto) {
    return this.positionsService.update(id, updatePositionDto);
  }

  @Delete(':id')
  @Roles('Admin', 'Manager')
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.DELETE, SystemFeature.POSITIONS)
  @ApiOperation({ summary: 'Delete a position' })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.positionsService.remove(id);
  }
}
