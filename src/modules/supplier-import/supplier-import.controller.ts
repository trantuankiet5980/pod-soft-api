import {
  Controller,
  Get,
  Param,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import "multer";
import { PaginationDto } from "../../common/dto/pagination.dto";
import { PaginatedResponseDto } from "../../common/dto/paginated-response.dto";
import { Public } from "../../common/decorators/public.decorator";
import { ImportHistory } from "../import-history/entities/import-history.entity";
import {
  SupplierImportMode,
  SupplierImportService,
} from "./supplier-import.service";

@ApiTags("supplier-imports")
@ApiBearerAuth()
@Public()
@Controller("supplier-imports")
export class SupplierImportController {
  constructor(private readonly supplierImportService: SupplierImportService) {}

  @Post(":supplierCode/upload")
  @UseInterceptors(FileInterceptor("file"))
  @ApiConsumes("multipart/form-data")
  @ApiBody({
    schema: {
      type: "object",
      properties: {
        file: {
          type: "string",
          format: "binary",
        },
      },
    },
  })
  @ApiOperation({
    summary: "Upload supplier Excel file and normalize SKU costs",
  })
  @ApiResponse({ status: 201, type: ImportHistory })
  upload(
    @Param("supplierCode") supplierCode: string,
    @Query("mode") mode: SupplierImportMode = "merge",
    @Query("effectiveFrom") effectiveFrom: string | undefined,
    @UploadedFile() file: Express.Multer.File,
  ): Promise<ImportHistory> {
    return this.supplierImportService.importSupplierFile(
      supplierCode,
      file,
      mode,
      effectiveFrom,
    );
  }

  @Get()
  @ApiOperation({ summary: "Get supplier import history" })
  @ApiResponse({ status: 200, type: PaginatedResponseDto<ImportHistory> })
  findAll(@Query() paginationDto: PaginationDto) {
    return this.supplierImportService.findAll(paginationDto);
  }
}
