import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { Public } from "../../common/decorators/public.decorator";
import { PaginatedResponseDto } from "../../common/dto/paginated-response.dto";
import { PaginationDto } from "../../common/dto/pagination.dto";
import { CompanyOverheadService } from "./company-overhead.service";
import { CreateCompanyOverheadDto } from "./dto/create-company-overhead.dto";
import { UpdateCompanyOverheadDto } from "./dto/update-company-overhead.dto";
import { CompanyOverhead } from "./entities/company-overhead.entity";

@ApiTags("company-overheads")
@ApiBearerAuth()
@Public()
@Controller("company-overheads")
export class CompanyOverheadsController {
  constructor(
    private readonly companyOverheadService: CompanyOverheadService,
  ) {}

  @Post()
  @ApiOperation({
    summary:
      "Create daily company overhead and recalculate P&L overhead allocation",
  })
  @ApiResponse({ status: 201, type: CompanyOverhead })
  create(@Body() dto: CreateCompanyOverheadDto): Promise<CompanyOverhead> {
    return this.companyOverheadService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: "Get company overhead entries" })
  @ApiResponse({ status: 200, type: PaginatedResponseDto<CompanyOverhead> })
  findAll(@Query() paginationDto: PaginationDto) {
    return this.companyOverheadService.findAll(paginationDto);
  }

  @Get(":id")
  @ApiOperation({ summary: "Get one company overhead entry" })
  @ApiResponse({ status: 200, type: CompanyOverhead })
  findOne(@Param("id", ParseIntPipe) id: number): Promise<CompanyOverhead> {
    return this.companyOverheadService.findOneOrFail(id);
  }

  @Patch(":id")
  @ApiOperation({
    summary: "Update company overhead and recalculate affected P&L",
  })
  @ApiResponse({ status: 200, type: CompanyOverhead })
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateCompanyOverheadDto,
  ): Promise<CompanyOverhead> {
    return this.companyOverheadService.update(id, dto);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: "Delete company overhead and recalculate affected P&L",
  })
  remove(@Param("id", ParseIntPipe) id: number): Promise<void> {
    return this.companyOverheadService.remove(id);
  }
}
