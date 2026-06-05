import { Roles } from "../../common/decorators/roles.decorator";
import { Controller, Get, Post, Put, Delete, Param, Body, Query, UseGuards, Req } from "@nestjs/common";
import { PrintingHousesService } from "./printing-houses.service";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { AuthenticatedGuard } from "../auth/guards/authenticated.guard";
import { CreatePrintingHouseDto } from "./dto/create-printing-house.dto";
import { UpdatePrintingHouseDto } from "./dto/update-printing-house.dto";
import { FilterPrintingHouseDto } from "./dto/filter-printing-house.dto";
import { CreateDocumentLinkDto } from "./dto/create-document-link.dto";
import { CreateWalletDepositDto } from "./dto/create-wallet-deposit.dto";
import { UpdateWalletDepositDto } from "./dto/update-wallet-deposit.dto";
import { RequireAdminPermission } from "../../common/decorators/permissions.decorator";
import { AdminModule, SystemAction } from "../authorization/entities/permission.entity";

@ApiTags("Printing Houses")
@ApiBearerAuth()
@UseGuards(AuthenticatedGuard)
@Roles('Admin', 'Manager', 'Employee')
@Controller("printing-houses")
export class PrintingHousesController {
  constructor(private readonly printingHousesService: PrintingHousesService) { }

  @Get()
  @RequireAdminPermission(AdminModule.PNL_MANAGEMENT, SystemAction.VIEW)
  @ApiOperation({ summary: "List printing houses" })
  findAll(@Query() query: FilterPrintingHouseDto) {
    return this.printingHousesService.findAll(query);
  }

  @Post()
  @RequireAdminPermission(AdminModule.PNL_MANAGEMENT, SystemAction.CREATE)
  @ApiOperation({ summary: "Create printing house" })
  create(@Body() dto: CreatePrintingHouseDto, @Req() req: any) {
    return this.printingHousesService.create(dto, req.user?.id);
  }

  @Get(":id")
  @RequireAdminPermission(AdminModule.PNL_MANAGEMENT, SystemAction.VIEW)
  @ApiOperation({ summary: "Get details of a printing house" })
  findOne(@Param("id") id: string) {
    return this.printingHousesService.findOne(+id);
  }

  @Put(":id")
  @RequireAdminPermission(AdminModule.PNL_MANAGEMENT, SystemAction.EDIT)
  @ApiOperation({ summary: "Update printing house" })
  update(@Param("id") id: string, @Body() dto: UpdatePrintingHouseDto, @Req() req: any) {
    return this.printingHousesService.update(+id, dto, req.user?.id);
  }

  @Delete(":id")
  @RequireAdminPermission(AdminModule.PNL_MANAGEMENT, SystemAction.DELETE)
  @ApiOperation({ summary: "Soft delete printing house" })
  remove(@Param("id") id: string) {
    return this.printingHousesService.remove(+id);
  }

  @Post(":id/documents")
  @RequireAdminPermission(AdminModule.PNL_MANAGEMENT, SystemAction.CREATE)
  @ApiOperation({ summary: "Add document link" })
  addDocument(@Param("id") id: string, @Body() dto: CreateDocumentLinkDto) {
    return this.printingHousesService.addDocument(+id, dto);
  }

  @Delete("documents/:docId")
  @RequireAdminPermission(AdminModule.PNL_MANAGEMENT, SystemAction.DELETE)
  @ApiOperation({ summary: "Delete document link" })
  removeDocument(@Param("docId") docId: string) {
    return this.printingHousesService.removeDocument(+docId);
  }

  @Post(":id/deposits")
  @RequireAdminPermission(AdminModule.PNL_MANAGEMENT, SystemAction.CREATE)
  @ApiOperation({ summary: "Add wallet deposit" })
  addDeposit(@Param("id") id: string, @Body() dto: CreateWalletDepositDto, @Req() req: any) {
    return this.printingHousesService.addWalletDeposit(+id, dto.amount, dto.notes, dto.depositDate, req.user?.id);
  }

  @Put(":id/deposits/:depositId")
  @RequireAdminPermission(AdminModule.PNL_MANAGEMENT, SystemAction.EDIT)
  @ApiOperation({ summary: "Update wallet deposit" })
  updateDeposit(@Param("id") id: string, @Param("depositId") depositId: string, @Body() dto: UpdateWalletDepositDto, @Req() req: any) {
    return this.printingHousesService.updateWalletDeposit(+id, +depositId, dto, req.user?.id);
  }

  @Get(":id/deposits")
  @RequireAdminPermission(AdminModule.PNL_MANAGEMENT, SystemAction.VIEW)
  @ApiOperation({ summary: "Get wallet deposits" })
  getDeposits(@Param("id") id: string) {
    return this.printingHousesService.getWalletDeposits(+id);
  }
}

@ApiTags("Printing Houses")
@ApiBearerAuth()
@UseGuards(AuthenticatedGuard)
@Roles('Admin', 'Manager', 'Employee')
@Controller("stats/printing-houses")
export class PrintingHousesStatsController {
  constructor(private readonly printingHousesService: PrintingHousesService) { }

  @Get()
  @RequireAdminPermission(AdminModule.PNL_MANAGEMENT, SystemAction.VIEW)
  @ApiOperation({ summary: "Get dashboard stats" })
  getStats() {
    return this.printingHousesService.getDashboardStats();
  }

  @Get("report")
  @RequireAdminPermission(AdminModule.PNL_MANAGEMENT, SystemAction.VIEW)
  @ApiOperation({ summary: "Get report dashboard data" })
  getReportData() {
    return this.printingHousesService.getReportData();
  }
}
