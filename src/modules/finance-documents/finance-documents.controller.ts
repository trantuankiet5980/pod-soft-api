import { Controller, Get, Post, Body, Param, Put } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { FinanceDocumentsService } from './finance-documents.service';
import { CreateFinanceDocumentDto, UpdateFinanceDocumentDto, ApproveFinanceDocumentDto } from './dto/finance-document.dto';
import { SUPER_ADMIN_ID } from '../../common/constants/roles.constant';
import { AuthenticatedOnly } from '../../common/decorators/authenticated-only.decorator';
import { RequireAdminPermission } from '../../common/decorators/permissions.decorator';
import { AdminModule, SystemAction } from '../authorization/entities/permission.entity';

// Note: In real implementation, extract userId from req.user
const MOCK_USER_ID = SUPER_ADMIN_ID;

@ApiTags('Finance Documents')
@ApiBearerAuth()
@Controller('finance-documents')
export class FinanceDocumentsController {
  constructor(private readonly service: FinanceDocumentsService) {}

  @Post()
  @AuthenticatedOnly()
  @ApiOperation({ summary: 'Submit a new finance document' })
  create(@Body() createDto: CreateFinanceDocumentDto) {
    return this.service.create(MOCK_USER_ID, createDto);
  }

  @Get()
  @RequireAdminPermission(AdminModule.CASH_FLOW, SystemAction.VIEW)
  @ApiOperation({ summary: 'Get all finance documents' })
  findAll() {
    return this.service.findAll();
  }

  @Get('my-documents')
  @AuthenticatedOnly()
  @ApiOperation({ summary: 'Get finance documents for current user' })
  findMyDocuments() {
    return this.service.findAll(MOCK_USER_ID);
  }

  @Get(':id')
  @AuthenticatedOnly()
  @ApiOperation({ summary: 'Get specific finance document' })
  findOne(@Param('id') id: string) {
    return this.service.findOne(+id);
  }

  @Put(':id')
  @AuthenticatedOnly()
  @ApiOperation({ summary: 'Update specific document' })
  update(@Param('id') id: string, @Body() updateDto: UpdateFinanceDocumentDto) {
    return this.service.update(+id, MOCK_USER_ID, updateDto);
  }

  @Post(':id/approve')
  @RequireAdminPermission(AdminModule.CASH_FLOW, SystemAction.EDIT)
  @ApiOperation({ summary: 'Approve or Reject document' })
  approve(@Param('id') id: string, @Body() dto: ApproveFinanceDocumentDto) {
    return this.service.processApproval(+id, MOCK_USER_ID, dto);
  }
}
