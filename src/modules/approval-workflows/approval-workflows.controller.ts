import { Controller, Get, Post, Put, Delete, Body, Query, UseGuards } from '@nestjs/common';
import { ApprovalWorkflowsService } from './approval-workflows.service';

@Controller('admin/request-voucher-config')
export class ApprovalWorkflowsController {
  constructor(private readonly workflowsService: ApprovalWorkflowsService) {}

  @Get()
  async getConfig() {
    const data = await this.workflowsService.getConfigData();
    return { data };
  }

  @Post()
  async createConfig(@Body() body: any) {
    const data = await this.workflowsService.createConfig(body);
    return { data };
  }

  @Put()
  async updateConfig(@Body() body: any) {
    const data = await this.workflowsService.updateConfig(body);
    return { data };
  }

  @Delete()
  async deleteConfig(@Query('catalogCode') catalogCode: string) {
    return this.workflowsService.deleteConfig(catalogCode);
  }
}
