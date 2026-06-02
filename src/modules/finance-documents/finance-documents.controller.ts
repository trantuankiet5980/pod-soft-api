import { Controller, Get, Post, Body, Param, Put } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { FinanceDocumentsService } from './finance-documents.service';
import { CreateFinanceDocumentDto, UpdateFinanceDocumentDto, ApproveFinanceDocumentDto } from './dto/finance-document.dto';
import { SUPER_ADMIN_ID } from '../../common/constants/roles.constant';

// Note: In real implementation, extract userId from req.user
const MOCK_USER_ID = SUPER_ADMIN_ID;

@ApiTags('Finance Documents')
@ApiBearerAuth()
@Controller('finance-documents')
export class FinanceDocumentsController {
  constructor(private readonly service: FinanceDocumentsService) {}

  @Post()
  @ApiOperation({ summary: 'Submit a new finance document' })
  create(@Body() createDto: CreateFinanceDocumentDto) {
    return this.service.create(MOCK_USER_ID, createDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all finance documents' })
  findAll() {
    return this.service.findAll();
  }

  @Get('my-documents')
  @ApiOperation({ summary: 'Get finance documents for current user' })
  findMyDocuments() {
    return this.service.findAll(MOCK_USER_ID);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get specific finance document' })
  findOne(@Param('id') id: string) {
    return this.service.findOne(+id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update specific document' })
  update(@Param('id') id: string, @Body() updateDto: UpdateFinanceDocumentDto) {
    return this.service.update(+id, MOCK_USER_ID, updateDto);
  }

  @Post(':id/approve')
  @ApiOperation({ summary: 'Approve or Reject document' })
  approve(@Param('id') id: string, @Body() dto: ApproveFinanceDocumentDto) {
    return this.service.processApproval(+id, MOCK_USER_ID, dto);
  }
}
