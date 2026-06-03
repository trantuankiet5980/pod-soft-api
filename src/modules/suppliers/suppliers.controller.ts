import { Roles } from "../../common/decorators/roles.decorator";
import { Controller, Get } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { RequireAdminPermission } from "../../common/decorators/permissions.decorator";
import { AdminModule, SystemAction } from "../authorization/entities/permission.entity";
import { SupplierCostService } from "./supplier-cost.service";

@ApiTags("suppliers")
@ApiBearerAuth()
@Controller("suppliers")
@Roles('Admin', 'Manager')
export class SuppliersController {
  constructor(private readonly supplierCostService: SupplierCostService) {}

  @Get()
  @RequireAdminPermission(AdminModule.PNL_MANAGEMENT, SystemAction.VIEW)
  @ApiOperation({ summary: "Get supported supplier import adapters" })
  listSuppliers(): Promise<Array<{ code: string; name: string }>> {
    return this.supplierCostService.listSuppliers();
  }
}
