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
import { BadRequestException } from "@nestjs/common";
import "multer";
import { PaginationDto } from "../../common/dto/pagination.dto";
import { PaginatedResponseDto } from "../../common/dto/paginated-response.dto";
import { Roles } from "../../common/decorators/roles.decorator";
import { RequireAdminPermission } from "../../common/decorators/permissions.decorator";
import { AdminModule, SystemAction } from "../authorization/entities/permission.entity";
import { ImportHistory } from "../import-history/entities/import-history.entity";
import {
  SupplierImportMode,
  SupplierImportService,
} from "./supplier-import.service";

const ALLOWED_MIMETYPES = [
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", // .xlsx
  "application/vnd.ms-excel",                                          // .xls
  "text/csv",                                                          // .csv
];

@ApiTags("supplier-imports")
@ApiBearerAuth()
@Controller("supplier-imports")
@Roles('Admin', 'Manager')
export class SupplierImportController {
  constructor(private readonly supplierImportService: SupplierImportService) { }

  @Post(":supplierCode/upload")
  @RequireAdminPermission(AdminModule.PNL_MANAGEMENT, SystemAction.CREATE)
  @UseInterceptors(FileInterceptor("file", {
    limits: { fileSize: 500 * 1024 * 1024 }, // 500 MB max
    fileFilter: (_req, file, cb) => {
      if (!ALLOWED_MIMETYPES.includes(file.mimetype)) {
        return cb(new BadRequestException("Only .xlsx, .xls, and .csv files are allowed"), false);
      }
      cb(null, true);
    },
  }))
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
  @RequireAdminPermission(AdminModule.PNL_MANAGEMENT, SystemAction.VIEW)
  @ApiOperation({ summary: "Get supplier import history" })
  @ApiResponse({ status: 200, type: PaginatedResponseDto<ImportHistory> })
  findAll(@Query() paginationDto: PaginationDto) {
    return this.supplierImportService.findAll(paginationDto);
  }
}
