import { Controller, Get, Post, Put, Delete, Body, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RequireAdminPermission } from '../../common/decorators/permissions.decorator';
import { AdminModule, SystemAction } from '../authorization/entities/permission.entity';
import { ApprovalWorkflowsService } from './approval-workflows.service';

@ApiTags('Approval Workflows')
@ApiBearerAuth()
@Controller('admin/request-voucher-config')
export class ApprovalWorkflowsController {
  constructor(private readonly workflowsService: ApprovalWorkflowsService) {}

  @Get()
  @RequireAdminPermission(AdminModule.CASH_FLOW, SystemAction.VIEW)
  async getConfig() {
    const data = await this.workflowsService.getConfigData();
    return { data };
  }

  @Post()
  @RequireAdminPermission(AdminModule.CASH_FLOW, SystemAction.CREATE)
  async createConfig(@Body() body: any) {
    const data = await this.workflowsService.createConfig(body);
    return { data };
  }

  @Put()
  @RequireAdminPermission(AdminModule.CASH_FLOW, SystemAction.EDIT)
  async updateConfig(@Body() body: any) {
    const data = await this.workflowsService.updateConfig(body);
    return { data };
  }

  @Delete()
  @RequireAdminPermission(AdminModule.CASH_FLOW, SystemAction.DELETE)
  async deleteConfig(@Query('catalogCode') catalogCode: string) {
    return this.workflowsService.deleteConfig(catalogCode);
  }
}
