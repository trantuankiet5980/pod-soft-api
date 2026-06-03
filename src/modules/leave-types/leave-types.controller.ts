import { Controller, Get, Post, Body, Param, Put, Delete } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { LeaveTypesService } from './leave-types.service';
import { CreateLeaveTypeDto, UpdateLeaveTypeDto } from './dto/leave-type.dto';

@ApiTags('Leave Types')
@ApiBearerAuth()
@Controller('leave-types')
export class LeaveTypesController {
  constructor(private readonly leaveTypesService: LeaveTypesService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new leave type (Admin)' })
  create(@Body() createDto: CreateLeaveTypeDto) {
    return this.leaveTypesService.create(createDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all leave types' })
  findAll() {
    return this.leaveTypesService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a specific leave type' })
  findOne(@Param('id') id: string) {
    return this.leaveTypesService.findOne(+id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a leave type' })
  update(@Param('id') id: string, @Body() updateDto: UpdateLeaveTypeDto) {
    return this.leaveTypesService.update(+id, updateDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a leave type' })
  remove(@Param('id') id: string) {
    return this.leaveTypesService.remove(+id);
  }
}
