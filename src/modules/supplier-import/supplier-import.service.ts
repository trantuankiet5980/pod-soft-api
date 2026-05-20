import { BadRequestException, Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import * as ExcelJS from "exceljs";
import "multer";
import { Repository } from "typeorm";
import { PaginationDto } from "../../common/dto/pagination.dto";
import { PaginatedResponseDto } from "../../common/dto/paginated-response.dto";
import { ImportHistory } from "../import-history/entities/import-history.entity";
import { SupplierCostService } from "../suppliers/supplier-cost.service";
import { DreamshipParser } from "./parsers/dreamship.parser";
import { FlashpodParser } from "./parsers/flashpod.parser";
import { LenfulParser } from "./parsers/lenful.parser";
import { MerchizeParser } from "./parsers/merchize.parser";
import { PrintwayParser } from "./parsers/printway.parser";
import { SupplierParser } from "./parsers/supplier-parser.interface";
import { SwiftpodParser } from "./parsers/swiftpod.parser";
import { ZootpopParser } from "./parsers/zootpop.parser";

export type SupplierImportMode = "merge" | "replace";

@Injectable()
export class SupplierImportService {
  private readonly parsers: Map<string, SupplierParser>;

  constructor(
    @InjectRepository(ImportHistory)
    private readonly importHistoryRepository: Repository<ImportHistory>,
    private readonly supplierCostService: SupplierCostService,
  ) {
    const parserList: SupplierParser[] = [
      new DreamshipParser(),
      new FlashpodParser(),
      new LenfulParser(),
      new MerchizeParser(),
      new PrintwayParser(),
      new SwiftpodParser(),
      new ZootpopParser(),
    ];
    this.parsers = new Map(
      parserList.map((parser) => [parser.supplierCode, parser]),
    );
  }

  async importSupplierFile(
    supplierCode: string,
    file: Express.Multer.File,
    mode: SupplierImportMode = "merge",
    effectiveFrom?: string,
  ): Promise<ImportHistory> {
    const parser = this.parsers.get(supplierCode);
    if (!parser)
      throw new BadRequestException(
        `Unsupported supplier code: ${supplierCode}`,
      );
    if (!file) throw new BadRequestException("Excel file is required");
    if (!["merge", "replace"].includes(mode))
      throw new BadRequestException(`Unsupported import mode: ${mode}`);

    const history = this.importHistoryRepository.create({
      fileName: file.originalname,
      supplierCode,
      status: "Processing",
    });
    await this.importHistoryRepository.save(history);

    try {
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(file.buffer as never);
      const result = parser.parse(workbook);
      if (result.rows.length === 0) {
        throw new BadRequestException(
          result.errors[0] ?? "No importable supplier rows found",
        );
      }

      const importResult = await this.supplierCostService.upsertMany(
        result.rows,
        {
          mode,
          supplierName: parser.supplierName,
          effectiveFrom,
        },
      );
      Object.assign(history, {
        status: result.errors.length ? "Partial" : "Success",
        importedRows: result.rows.length,
        errorCount: result.errors.length,
        errorDetails: {
          mode,
          effectiveFrom: importResult.effectiveFrom,
          deactivatedRows: importResult.deactivated,
          errors: result.errors,
        },
      });
    } catch (error) {
      Object.assign(history, {
        status: "Failed",
        importedRows: 0,
        errorCount: 1,
        errorDetails: {
          errors: [error instanceof Error ? error.message : String(error)],
        },
      });
    }

    return this.importHistoryRepository.save(history);
  }

  async findAll(
    paginationDto: PaginationDto,
  ): Promise<PaginatedResponseDto<ImportHistory>> {
    const { page = 1, limit = 20, search } = paginationDto;
    const query = this.importHistoryRepository
      .createQueryBuilder("history")
      .where("history.isDeleted = :isDeleted", { isDeleted: false });

    if (search) {
      query.andWhere(
        "(history.fileName ILIKE :search OR history.supplierCode ILIKE :search)",
        {
          search: `%${search}%`,
        },
      );
    }

    const [data, total] = await query
      .orderBy("history.uploadDate", "DESC")
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }
}
