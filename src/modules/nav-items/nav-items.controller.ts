import { Controller, Get, Post, Body, Patch, Param, Delete, ParseIntPipe, Query } from '@nestjs/common';
import { NavItemsService } from './nav-items.service';
import { CreateNavItemDto } from './dto/create-nav-item.dto';
import { UpdateNavItemDto } from './dto/update-nav-item.dto';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../users/entities/user.entity';

@ApiTags('Nav Items')
@Controller('nav-items')
@ApiBearerAuth()
export class NavItemsController {
  constructor(private readonly navItemsService: NavItemsService) {}

  @Get()
  @ApiOperation({ summary: 'Get navigation items, optionally filtered by view' })
  @ApiQuery({ name: 'view', enum: ['manager', 'employee'], required: false })
  findAll(@Query('view') view?: 'manager' | 'employee') {
    return this.navItemsService.findAll(view);
  }

  @Post()
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Create a new navigation item (Admin only)' })
  create(@Body() createNavItemDto: CreateNavItemDto) {
    return this.navItemsService.create(createNavItemDto);
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Update a navigation item (Admin only)' })
  update(@Param('id', ParseIntPipe) id: number, @Body() updateNavItemDto: UpdateNavItemDto) {
    return this.navItemsService.update(id, updateNavItemDto);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Delete a navigation item (Admin only)' })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.navItemsService.remove(id);
  }
}

