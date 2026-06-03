import { Roles } from "../../common/decorators/roles.decorator";
import { Controller, Get, Query } from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from "@nestjs/swagger";
import { plainToInstance } from "class-transformer";
import { RequireAdminPermission } from "../../common/decorators/permissions.decorator";
import { AdminModule, SystemAction } from "../authorization/entities/permission.entity";
import { ImportHistoryService } from "./import-history.service";
import { ImportHistoryResponseDto } from "./dto/import-history-response.dto";
import { PaginationDto } from "../../common/dto/pagination.dto";
import { PaginatedResponseDto } from "../../common/dto/paginated-response.dto";

@ApiTags("import-history")
@ApiBearerAuth()
@Roles('Admin', 'Manager')
@Controller("import-history")
@Roles('Admin', 'Manager')
export class ImportHistoryController {
  constructor(private readonly importHistoryService: ImportHistoryService) {}

  @Get()
  @RequireAdminPermission(AdminModule.ORDER_MANAGEMENT, SystemAction.VIEW)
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
