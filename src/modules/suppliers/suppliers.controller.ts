import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator';
import { SupplierCostService } from './supplier-cost.service';

@ApiTags('suppliers')
@ApiBearerAuth()
@Public()
@Controller('suppliers')
export class SuppliersController {
  constructor(private readonly supplierCostService: SupplierCostService) {}

  @Get()
  @ApiOperation({ summary: 'Get supported supplier import adapters' })
  listSuppliers(): Promise<Array<{ code: string; name: string }>> {
    return this.supplierCostService.listSuppliers();
  }
}
