import { PartialType } from '@nestjs/swagger';
import { CreateSupplierSkuCostDto } from './create-supplier-sku-cost.dto';

export class UpdateSupplierSkuCostDto extends PartialType(CreateSupplierSkuCostDto) {}
