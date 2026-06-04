import { Controller, Get, Post, Put, Body, Param, Req, Res, Query } from '@nestjs/common';
import { Response } from 'express';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { ContractsService } from './contracts.service';
import { DocumentService } from './document.service';
import { CreateContractDto } from './dto/create-contract.dto';
import { UpdateContractDto } from './dto/update-contract.dto';
import { Contract } from './entities/contract.entity';
import { RequireAdminPermission } from '../../common/decorators/permissions.decorator';
import { AdminModule, SystemAction, SystemFeature } from '../authorization/entities/permission.entity';

@ApiTags('Contracts')
@ApiBearerAuth()
@Controller('employees/:employeeId/contracts')
export class ContractsController {
  constructor(
    private readonly contractsService: ContractsService,
    private readonly documentService: DocumentService,
  ) {}

  @Get()
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.VIEW, SystemFeature.EMPLOYEE_MANAGEMENT)
  @ApiOperation({ summary: 'Find all contracts by employee with pagination' })
  findAll(
    @Param('employeeId') employeeId: string,
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
  ): Promise<[Contract[], number]> {
    return this.contractsService.findAllByEmployee(employeeId, limit ? Number(limit) : 10, offset ? Number(offset) : 0);
  }

  @Post()
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.CREATE, SystemFeature.EMPLOYEE_MANAGEMENT)
  create(
    @Param('employeeId') employeeId: string,
    @Body() createContractDto: CreateContractDto,
    @Req() req: any,
  ): Promise<Contract> {
    createContractDto.employeeId = employeeId;
    const userId = req.user?.id || 1; // Fallback to 1 for dummy auth
    return this.contractsService.create(createContractDto, userId);
  }

  @Put(':id')
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.EDIT, SystemFeature.EMPLOYEE_MANAGEMENT)
  update(
    @Param('id') id: string,
    @Body() updateDto: UpdateContractDto,
    @Req() req: any,
  ): Promise<Contract> {
    const userId = req.user?.id || 1;
    return this.contractsService.update(id, updateDto, userId);
  }

  @Post(':id/activate')
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.EDIT, SystemFeature.EMPLOYEE_MANAGEMENT)
  activate(@Param('id') id: string, @Req() req: any): Promise<Contract> {
    const userId = req.user?.id || 1;
    return this.contractsService.activate(id, userId);
  }

  @Post(':id/terminate')
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.EDIT, SystemFeature.EMPLOYEE_MANAGEMENT)
  terminate(@Param('id') id: string, @Req() req: any): Promise<Contract> {
    const userId = req.user?.id || 1;
    return this.contractsService.terminate(id, userId);
  }

  @Post(':id/documents/generate')
  @RequireAdminPermission(AdminModule.SETTING, SystemAction.VIEW, SystemFeature.EMPLOYEE_MANAGEMENT)
  async generateDocument(
    @Param('id') contractId: string,
    @Body('documentType') documentType: string,
    @Res() res: Response
  ) {
    const contract = await this.contractsService.findById(contractId);
    
    // Create a clean filename with the employee's name and document type
    const employeeName = contract.employee?.fullName?.replace(/\s+/g, '_') || 'Employee';
    const cleanDocType = documentType.replace(/_/g, '-');
    const fileName = `Contract_${employeeName}_${cleanDocType}.pdf`;
    
    const filePath = await this.documentService.generateContractDocument(
      `${documentType.toLowerCase()}.pdf`, 
      contract, 
      fileName
    );
    
    res.download(filePath, fileName);
  }
}
