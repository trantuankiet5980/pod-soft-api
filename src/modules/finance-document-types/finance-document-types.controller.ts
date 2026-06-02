import { Controller, Get, Post, Body, Param, Put, Delete } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { FinanceDocumentTypesService } from './finance-document-types.service';
import { CreateFinanceDocumentTypeDto, UpdateFinanceDocumentTypeDto } from './dto/finance-document-type.dto';

@ApiTags('Finance Document Types')
@ApiBearerAuth()
@Controller('finance-document-types')
export class FinanceDocumentTypesController {
  constructor(private readonly service: FinanceDocumentTypesService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new finance document type (Admin)' })
  create(@Body() createDto: CreateFinanceDocumentTypeDto) {
    return this.service.create(createDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all finance document types' })
  findAll() {
    return this.service.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a specific finance document type' })
  findOne(@Param('id') id: string) {
    return this.service.findOne(+id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a finance document type' })
  update(@Param('id') id: string, @Body() updateDto: UpdateFinanceDocumentTypeDto) {
    return this.service.update(+id, updateDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a finance document type' })
  remove(@Param('id') id: string) {
    return this.service.remove(+id);
  }
}
