import { Roles } from "../../common/decorators/roles.decorator";
import { Controller, Get } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { SupplierCostService } from "./supplier-cost.service";

@ApiTags("suppliers")
@ApiBearerAuth()
@Roles('Admin', 'Manager')
@Controller("suppliers")
export class SuppliersController {
  constructor(private readonly supplierCostService: SupplierCostService) {}

  @Get()
  @ApiOperation({ summary: "Get supported supplier import adapters" })
  listSuppliers(): Promise<Array<{ code: string; name: string }>> {
    return this.supplierCostService.listSuppliers();
  }
}
