import { Roles } from "../../common/decorators/roles.decorator";
import { Controller, Get, Post, Put, Delete, Param, Body, Query, UseGuards, Req } from "@nestjs/common";
import { PrintingHousesService } from "./printing-houses.service";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { AuthenticatedGuard } from "../auth/guards/authenticated.guard";
import { CreatePrintingHouseDto } from "./dto/create-printing-house.dto";
import { UpdatePrintingHouseDto } from "./dto/update-printing-house.dto";
import { FilterPrintingHouseDto } from "./dto/filter-printing-house.dto";
import { CreateDocumentLinkDto } from "./dto/create-document-link.dto";

@ApiTags("Printing Houses")
@ApiBearerAuth()
@UseGuards(AuthenticatedGuard)
@Roles('Admin', 'Manager')
@Controller("printing-houses")
export class PrintingHousesController {
  constructor(private readonly printingHousesService: PrintingHousesService) {}

  @Get()
  @ApiOperation({ summary: "List printing houses" })
  findAll(@Query() query: FilterPrintingHouseDto) {
    return this.printingHousesService.findAll(query);
  }

  @Post()
  @ApiOperation({ summary: "Create printing house" })
  create(@Body() dto: CreatePrintingHouseDto, @Req() req: any) {
    return this.printingHousesService.create(dto, req.user?.id);
  }

  @Get(":id")
  @ApiOperation({ summary: "Get details of a printing house" })
  findOne(@Param("id") id: string) {
    return this.printingHousesService.findOne(+id);
  }

  @Put(":id")
  @ApiOperation({ summary: "Update printing house" })
  update(@Param("id") id: string, @Body() dto: UpdatePrintingHouseDto, @Req() req: any) {
    return this.printingHousesService.update(+id, dto, req.user?.id);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Soft delete printing house" })
  remove(@Param("id") id: string) {
    return this.printingHousesService.remove(+id);
  }

  @Post(":id/documents")
  @ApiOperation({ summary: "Add document link" })
  addDocument(@Param("id") id: string, @Body() dto: CreateDocumentLinkDto) {
    return this.printingHousesService.addDocument(+id, dto);
  }

  @Delete("documents/:docId")
  @ApiOperation({ summary: "Delete document link" })
  removeDocument(@Param("docId") docId: string) {
    return this.printingHousesService.removeDocument(+docId);
  }
}

@ApiTags("Printing Houses")
@ApiBearerAuth()
@UseGuards(AuthenticatedGuard)
@Roles('Admin', 'Manager')
@Controller("stats/printing-houses")
export class PrintingHousesStatsController {
  constructor(private readonly printingHousesService: PrintingHousesService) {}

  @Get()
  @ApiOperation({ summary: "Get dashboard stats" })
  getStats() {
    return this.printingHousesService.getDashboardStats();
  }

  @Get("report")
  @ApiOperation({ summary: "Get report dashboard data" })
  getReportData() {
    return this.printingHousesService.getReportData();
  }
}
