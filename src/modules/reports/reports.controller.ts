import { Controller, Get, Post, Body, Param, Put } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ReportsService } from './reports.service';
import { CreateReportDto, UpdateReportDto, ApproveReportDto } from './dto/report.dto';

import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequestUser } from '../../common/types/request-user.interface';

@ApiTags('Reports')
@ApiBearerAuth()
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Post()
  @ApiOperation({ summary: 'Submit a new report' })
  create(@CurrentUser('id') userId: number, @Body() createDto: CreateReportDto) {
    return this.reportsService.create(userId, createDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all reports' })
  findAll() {
    return this.reportsService.findAll();
  }

  @Get('my-reports')
  @ApiOperation({ summary: 'Get reports for current user' })
  findMyReports(@CurrentUser('id') userId: number) {
    return this.reportsService.findAll(userId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get specific report' })
  findOne(@Param('id') id: string) {
    return this.reportsService.findOne(+id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update specific report' })
  update(@Param('id') id: string, @CurrentUser('id') userId: number, @Body() updateDto: UpdateReportDto) {
    return this.reportsService.update(+id, userId, updateDto);
  }

  @Post(':id/approve-l1')
  @ApiOperation({ summary: 'Approve or Reject at Level 1' })
  approveL1(@Param('id') id: string, @CurrentUser('id') userId: number, @Body() dto: ApproveReportDto) {
    return this.reportsService.processApproval(+id, userId, dto, 1);
  }

  @Post(':id/approve-l2')
  @ApiOperation({ summary: 'Approve or Reject at Level 2' })
  approveL2(@Param('id') id: string, @CurrentUser('id') userId: number, @Body() dto: ApproveReportDto) {
    return this.reportsService.processApproval(+id, userId, dto, 2);
  }
}
