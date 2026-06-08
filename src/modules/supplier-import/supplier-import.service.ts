import { BadRequestException, Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import * as ExcelJS from "exceljs";
import * as JSZip from "jszip";
import "multer";
import { Repository } from "typeorm";
import { PaginationDto } from "../../common/dto/pagination.dto";
import { PaginatedResponseDto } from "../../common/dto/paginated-response.dto";
import { CloudinaryService } from "../../common/services/cloudinary.service";
import { ImportHistory } from "../import-history/entities/import-history.entity";
import { SupplierCostService } from "../suppliers/supplier-cost.service";
import { DreamshipParser } from "./parsers/dreamship.parser";
import { FalconprintParser } from "./parsers/falconprint.parser";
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
  private readonly logger = new Logger(SupplierImportService.name);
  private readonly parsers: Map<string, SupplierParser>;

  constructor(
    @InjectRepository(ImportHistory)
    private readonly importHistoryRepository: Repository<ImportHistory>,
    private readonly supplierCostService: SupplierCostService,
    private readonly cloudinaryService: CloudinaryService,
  ) {
    const parserList: SupplierParser[] = [
      new DreamshipParser(),
      new FalconprintParser(),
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
      const workbook = await this.loadWorkbook(file.buffer);
      const result = parser.parse(workbook);
      if (result.rows.length === 0) {
        throw new BadRequestException(
          result.errors[0] ?? "No importable supplier rows found",
        );
      }

      // Upload images to Cloudinary if parser extracted any
      if (result.images?.length) {
        await this.uploadAndMapImages(
          result.rows,
          result.images,
          supplierCode,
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

  private async loadWorkbook(buffer: Buffer): Promise<ExcelJS.Workbook> {
    const workbook = new ExcelJS.Workbook();
    try {
      await workbook.xlsx.load(buffer as never);
      return workbook;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (!message.toLowerCase().includes("anchors")) throw error;

      const sanitizedBuffer = await this.stripDrawingParts(buffer);
      const sanitizedWorkbook = new ExcelJS.Workbook();
      await sanitizedWorkbook.xlsx.load(
        sanitizedBuffer as never,
        { ignoreNodes: ["drawing", "picture"] } as never,
      );
      return sanitizedWorkbook;
    }
  }

  private async stripDrawingParts(buffer: Buffer): Promise<Buffer> {
    const zip = await JSZip.loadAsync(buffer);
    zip.forEach((path) => {
      if (path.startsWith("xl/drawings/") || path.startsWith("xl/media/")) {
        zip.remove(path);
      }
    });
    return zip.generateAsync({ type: "nodebuffer" });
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

  private async uploadAndMapImages(
    rows: import("../suppliers/supplier-cost.service").SupplierCostImportRow[],
    images: import("./parsers/supplier-parser.interface").ImageExtract[],
    supplierCode: string,
  ): Promise<void> {
    // Build items for batch upload
    const uploadItems = images.map((img, idx) => ({
      buffer: img.buffer,
      publicId: `${supplierCode}_row${img.rowNumber}_${idx}`,
    }));

    const urls = await this.cloudinaryService.uploadMany(uploadItems, {
      folder: "CostCenter",
    });

    // Build rowNumber -> imageUrl map
    const imageUrlByRow = new Map<number, string>();
    for (let i = 0; i < images.length; i++) {
      if (urls[i]) {
        imageUrlByRow.set(images[i].rowNumber, urls[i]!);
      }
    }

    if (imageUrlByRow.size === 0) return;

    this.logger.log(
      `Uploaded ${imageUrlByRow.size}/${images.length} images to Cloudinary for ${supplierCode}`,
    );

    // Assign imageUrl to matching rows
    for (const row of rows) {
      const rowNumber = (row.rawSource as Record<string, unknown>)
        ?.rowNumber as number | undefined;
      if (rowNumber && imageUrlByRow.has(rowNumber)) {
        row.imageUrl = imageUrlByRow.get(rowNumber);
      }
    }
  }
}
