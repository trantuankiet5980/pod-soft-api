import { Controller, Get, Post, Body, Patch, Param, Delete, ParseIntPipe, Query, UseInterceptors, Req } from '@nestjs/common';
import { NavItemsService } from './nav-items.service';
import { CreateNavItemDto } from './dto/create-nav-item.dto';
import { UpdateNavItemDto } from './dto/update-nav-item.dto';
import { ReorderNavItemsDto } from './dto/reorder-nav-items.dto';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { Roles } from '../../common/decorators/roles.decorator';
import { RequireAdminPermission } from '../../common/decorators/permissions.decorator';
import { AdminModule, SystemAction, SystemFeature } from '../authorization/entities/permission.entity';
import { AuditLog } from '../../common/decorators/audit-log.decorator';
import { AuditLogInterceptor } from '../../common/interceptors/audit-log.interceptor';
import { AuthenticatedOnly } from '../../common/decorators/authenticated-only.decorator';

@Controller('nav-items')
@ApiTags('Nav Items') // Swagger tags for navigation menu (MR-005a)
@ApiBearerAuth() // JWT Authentication required (MR-005b)
@UseInterceptors(AuditLogInterceptor)
export class NavItemsController {
  constructor(private readonly navItemsService: NavItemsService) {}

  @Get()
  @AuthenticatedOnly()
  @ApiOperation({ summary: 'Get navigation items, optionally filtered by view' })
  @ApiQuery({ name: 'view', enum: ['manager', 'employee'], required: false })
  findAll(@Query('view') view?: 'manager' | 'employee') {
    return this.navItemsService.findAll(view);
  }

  @Post()
  @Roles('Admin')
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.CREATE, SystemFeature.NAVIGATION_MENU)
  @ApiOperation({ summary: 'Create a new navigation item (Admin only)' })
  @AuditLog('Settings', 'Navigation Menu', 'Created nav item (Label: {label})')
  create(@Body() createNavItemDto: CreateNavItemDto) {
    return this.navItemsService.create(createNavItemDto);
  }

  @Patch('reorder')
  @Roles('Admin')
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.EDIT, SystemFeature.NAVIGATION_MENU)
  @ApiOperation({ summary: 'Reorder navigation items (Admin only)' })
  @AuditLog('Settings', 'Navigation Menu', 'Reordered navigation items')
  reorder(@Body() reorderDto: ReorderNavItemsDto) {
    return this.navItemsService.reorder(reorderDto.ids);
  }

  @Patch(':id')
  @Roles('Admin')
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.EDIT, SystemFeature.NAVIGATION_MENU)
  @ApiOperation({ summary: 'Update a navigation item (Admin only)' })
  @AuditLog('Settings', 'Navigation Menu', 'Updated nav item ID {id}')
  update(@Param('id', ParseIntPipe) id: number, @Body() updateNavItemDto: UpdateNavItemDto) {
    return this.navItemsService.update(id, updateNavItemDto);
  }

  @Delete(':id')
  @Roles('Admin')
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.DELETE, SystemFeature.NAVIGATION_MENU)
  @ApiOperation({ summary: 'Delete a navigation item (Admin only)' })
  @AuditLog('Settings', 'Navigation Menu', 'Deleted nav item ID {id}')
  async remove(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    const item = await this.navItemsService.findOne(id);
    req['auditLogAction'] = `Deleted nav item '${item.label}'`;
    return this.navItemsService.remove(id);
  }
}

