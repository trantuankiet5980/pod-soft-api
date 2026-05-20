import { PartialType } from "@nestjs/swagger";
import { CreateSupplierSkuCostDto } from "./create-supplier-sku-cost.dto";

/**
 * PartialType preserves the CreateSupplierSkuCostDto @ApiPropertyOptional
 * metadata and class-validator decorators such as @IsOptional.
 */
export class UpdateSupplierSkuCostDto extends PartialType(
  CreateSupplierSkuCostDto,
) {}
