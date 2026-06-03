import { Roles } from "../../common/decorators/roles.decorator";
import { Controller, Get, Query } from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from "@nestjs/swagger";
import { plainToInstance } from "class-transformer";
import { ImportHistoryService } from "./import-history.service";
import { ImportHistoryResponseDto } from "./dto/import-history-response.dto";
import { PaginationDto } from "../../common/dto/pagination.dto";
import { PaginatedResponseDto } from "../../common/dto/paginated-response.dto";

@ApiTags("import-history")
@ApiBearerAuth()
@Roles('Admin', 'Manager')
@Controller("import-history")
export class ImportHistoryController {
  constructor(private readonly importHistoryService: ImportHistoryService) {}

  @Get()
  @ApiOperation({ summary: "Get list of import history records" })
  @ApiResponse({
    status: 200,
    type: PaginatedResponseDto<ImportHistoryResponseDto>,
  })
  async findAll(@Query() paginationDto: PaginationDto) {
    const result = await this.importHistoryService.findAll(paginationDto);
    return {
      ...result,
      data: result.data.map((ih) =>
        plainToInstance(ImportHistoryResponseDto, ih),
      ),
    };
  }
}
