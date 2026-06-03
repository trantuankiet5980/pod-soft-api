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
import { PaginationDto } from "../../common/dto/pagination.dto";
import { PaginatedResponseDto } from "../../common/dto/paginated-response.dto";
import { Roles } from "../../common/decorators/roles.decorator";
import { AdSpendService } from "./ad-spend.service";
import { CreateAdSpendDto } from "./dto/create-ad-spend.dto";
import { UpdateAdSpendDto } from "./dto/update-ad-spend.dto";
import { AdSpend } from "./entities/ad-spend.entity";

@ApiTags("ad-spends")
@ApiBearerAuth()
@Roles('Admin', 'Manager')
@Controller("ad-spends")
export class AdSpendsController {
  constructor(private readonly adSpendService: AdSpendService) {}

  @Post()
  @ApiOperation({
    summary: "Create daily ad spend and recalculate P&L ad allocation",
  })
  @ApiResponse({ status: 201, type: AdSpend })
  create(@Body() dto: CreateAdSpendDto): Promise<AdSpend> {
    return this.adSpendService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: "Get ad spend entries" })
  @ApiResponse({ status: 200, type: PaginatedResponseDto<AdSpend> })
  findAll(@Query() paginationDto: PaginationDto) {
    return this.adSpendService.findAll(paginationDto);
  }

  @Get(":id")
  @ApiOperation({ summary: "Get one ad spend entry" })
  @ApiResponse({ status: 200, type: AdSpend })
  findOne(@Param("id", ParseIntPipe) id: number): Promise<AdSpend> {
    return this.adSpendService.findOneOrFail(id);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Update ad spend and recalculate affected P&L" })
  @ApiResponse({ status: 200, type: AdSpend })
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateAdSpendDto,
  ): Promise<AdSpend> {
    return this.adSpendService.update(id, dto);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Delete ad spend and recalculate affected P&L" })
  remove(@Param("id", ParseIntPipe) id: number): Promise<void> {
    return this.adSpendService.remove(id);
  }
}
