import {
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { In, Repository } from "typeorm";
import { PaginationDto } from "../../common/dto/pagination.dto";
import { PaginatedResponseDto } from "../../common/dto/paginated-response.dto";
import { OrdersService } from "../orders/orders.service";
import { PnlService } from "../pnl/pnl.service";
import { CreateSupplierSkuCostDto } from "./dto/create-supplier-sku-cost.dto";
import { UpdateSupplierSkuCostDto } from "./dto/update-supplier-sku-cost.dto";
import { SupplierSkuCost } from "./entities/supplier-sku-cost.entity";

export interface SupplierCostImportRow extends CreateSupplierSkuCostDto {
  rawSource?: Record<string, unknown>;
}

export interface SupplierCostImportOptions {
  mode?: "merge" | "replace";
  supplierName?: string;
  effectiveFrom?: string | Date;
}

type SupplierCostNormalizableDto = Omit<
  Partial<CreateSupplierSkuCostDto>,
  "effectiveFrom" | "effectiveTo"
> & {
  effectiveFrom?: string | Date | null;
  effectiveTo?: string | null;
  rawSource?: Record<string, unknown>;
  imageUrl?: string | null;
};

type NormalizedSupplierCost = SupplierCostNormalizableDto & {
  sourceKey: string;
  versionKey: string;
  effectiveFrom: string;
  effectiveTo: string | null;
  supplierSku: string;
};

interface NormalizedSupplierCostImportRow {
  row: SupplierCostImportRow;
  normalized: NormalizedSupplierCost;
}

@Injectable()
export class SupplierCostService {
  constructor(
    @InjectRepository(SupplierSkuCost)
    private readonly supplierCostRepository: Repository<SupplierSkuCost>,
    private readonly ordersService: OrdersService,
    private readonly pnlService: PnlService,
  ) {}

  async create(dto: CreateSupplierSkuCostDto): Promise<SupplierSkuCost> {
    const normalized = this.normalizeDto(dto);
    const existing = await this.supplierCostRepository.findOne({
      where: { versionKey: normalized.versionKey },
    });
    if (existing)
      throw new ConflictException(
        `Supplier cost row ${normalized.versionKey} already exists`,
      );
    const entity = this.supplierCostRepository.create(normalized);
    const saved = await this.supplierCostRepository.save(entity);
    await this.rebalanceSourceKeyVersions(saved.sourceKey);
    await this.recalculateAffectedOrders(saved.supplierSku);
    return saved;
  }

  async findAll(
    paginationDto: PaginationDto,
  ): Promise<PaginatedResponseDto<SupplierSkuCost>> {
    const { page = 1, limit = 20, search } = paginationDto;
    const query = this.supplierCostRepository.createQueryBuilder("cost");

    if (search) {
      query.where(
        "(cost.supplierSku ILIKE :search OR cost.supplierName ILIKE :search OR cost.productType ILIKE :search)",
        {
          search: `%${search}%`,
        },
      );
    }

    const [data, total] = await query
      .orderBy("cost.supplierName", "ASC")
      .addOrderBy("cost.supplierSku", "ASC")
      .addOrderBy("cost.effectiveFrom", "DESC")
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

  async findOneOrFail(id: number): Promise<SupplierSkuCost> {
    const entity = await this.supplierCostRepository.findOne({ where: { id } });
    if (!entity)
      throw new NotFoundException(`Supplier SKU cost with ID ${id} not found`);
    return entity;
  }

  async update(
    id: number,
    dto: UpdateSupplierSkuCostDto,
  ): Promise<SupplierSkuCost> {
    const entity = await this.findOneOrFail(id);
    const previousSourceKey = entity.sourceKey;
    const previousSku = entity.supplierSku;
    const normalized = this.normalizeDto({ ...entity, ...dto } as SupplierCostNormalizableDto);
    const existing = await this.supplierCostRepository.findOne({
      where: { versionKey: normalized.versionKey },
    });
    if (existing && existing.id !== entity.id) {
      throw new ConflictException(
        `Supplier cost row ${normalized.versionKey} already exists`,
      );
    }

    Object.assign(entity, normalized);
    const saved = await this.supplierCostRepository.save(entity);
    await this.rebalanceSourceKeyVersions(previousSourceKey);
    await this.rebalanceSourceKeyVersions(saved.sourceKey);
    await this.recalculateAffectedOrders(previousSku);
    if (previousSku !== saved.supplierSku)
      await this.recalculateAffectedOrders(saved.supplierSku);
    return saved;
  }

  async remove(id: number): Promise<void> {
    const entity = await this.findOneOrFail(id);
    entity.active = false;
    entity.effectiveTo =
      entity.effectiveTo ?? this.dayBefore(this.todayDateString());
    await this.supplierCostRepository.save(entity);
    await this.recalculateAffectedOrders(entity.supplierSku);
  }

  async listSuppliers(): Promise<Array<{ code: string; name: string }>> {
    return [
      { code: "dreamship", name: "Dreamship" },
      { code: "falconprint", name: "FalconPrint-Fulfillment" },
      { code: "flashpod", name: "FlashPOD" },
      { code: "lenful", name: "LENFUL" },
      { code: "merchize", name: "Merchize" },
      { code: "printway", name: "Printway" },
      { code: "swiftpod", name: "SwiftPOD" },
      { code: "zootpop", name: "Zootpop" },
    ];
  }

  async upsertMany(
    rows: SupplierCostImportRow[],
    options: SupplierCostImportOptions = {},
  ): Promise<{
    imported: number;
    updatedSkus: string[];
    deactivated: number;
    effectiveFrom: string;
  }> {
    const affectedSkus = new Set<string>();
    const supplierName = options.supplierName ?? rows[0]?.supplierName;
    const effectiveFrom = this.normalizeDateString(options.effectiveFrom);
    const normalizedRowsByVersionKey = new Map<
      string,
      NormalizedSupplierCostImportRow
    >();
    for (const row of rows) {
      const normalized = this.normalizeDto({ ...row, effectiveFrom });
      if (!normalized.supplierSku) continue;
      normalizedRowsByVersionKey.set(normalized.versionKey, {
        row,
        normalized,
      });
    }
    const normalizedRows = [...normalizedRowsByVersionKey.values()];
    const incomingSourceKeys = new Set(
      normalizedRows.map(({ normalized }) => normalized.sourceKey),
    );
    let deactivated = 0;

    if (options.mode === "replace" && supplierName) {
      const activeRows = await this.supplierCostRepository.find({
        where: { supplierName, active: true },
      });
      const rowsToDeactivate = activeRows.filter(
        (activeRow) => !incomingSourceKeys.has(activeRow.sourceKey),
      );

      for (const activeRow of rowsToDeactivate) {
        affectedSkus.add(activeRow.supplierSku);
      }
      deactivated = rowsToDeactivate.length;
      await this.deactivateRows(rowsToDeactivate, effectiveFrom);
    }

    await this.bulkUpsert(normalizedRows);
    await this.rebalanceSourceKeyVersionsBulk([...incomingSourceKeys]);

    const updatedSkus = [
      ...new Set(
        normalizedRows
          .map(({ normalized }) => normalized.supplierSku)
          .filter(Boolean),
      ),
    ];
    updatedSkus.forEach((sku) => affectedSkus.add(sku));
    const orderIds = await this.ordersService.findOrderIdsBySupplierSkus([
      ...affectedSkus,
    ]);
    await this.pnlService.recalculateOrders(orderIds);

    return { imported: rows.length, updatedSkus, deactivated, effectiveFrom };
  }

  private async bulkUpsert(
    rows: NormalizedSupplierCostImportRow[],
  ): Promise<void> {
    for (const chunk of this.chunkArray(rows, 1000)) {
      const entities = chunk.map(({ row, normalized }) =>
        this.supplierCostRepository.create({
          ...normalized,
          active: true,
          rawSource: row.rawSource,
          imageUrl: row.imageUrl ?? null,
        }),
      );
      await this.supplierCostRepository.upsert(entities as never, [
        "versionKey",
      ]);
    }
  }

  private async deactivateRows(
    rows: SupplierSkuCost[],
    effectiveFrom: string,
  ): Promise<void> {
    if (!rows.length) return;
    const effectiveTo = this.dayBefore(effectiveFrom);
    for (const chunk of this.chunkArray(rows, 1000)) {
      await this.supplierCostRepository.update(
        { id: In(chunk.map((row) => row.id)) },
        { active: false, effectiveTo },
      );
    }
  }

  private async rebalanceSourceKeyVersionsBulk(
    sourceKeys: string[],
  ): Promise<void> {
    const uniqueSourceKeys = [...new Set(sourceKeys.filter(Boolean))];
    if (!uniqueSourceKeys.length) return;

    for (const chunk of this.chunkArray(uniqueSourceKeys, 5000)) {
      await this.supplierCostRepository.query(
        `
        WITH ranked AS (
          SELECT
            id,
            LEAD(effective_from) OVER (
              PARTITION BY source_key
              ORDER BY effective_from ASC, id ASC
            ) AS next_effective_from
          FROM supplier_sku_costs
          WHERE source_key = ANY($1)
        ),
        prepared AS (
          SELECT
            id,
            CASE
              WHEN next_effective_from IS NULL THEN NULL
              ELSE (next_effective_from - INTERVAL '1 day')::date
            END AS next_effective_to,
            (next_effective_from IS NULL) AS next_active
          FROM ranked
        )
        UPDATE supplier_sku_costs AS cost
        SET
          effective_to = prepared.next_effective_to,
          active = prepared.next_active,
          updated_at = NOW()
        FROM prepared
        WHERE cost.id = prepared.id
          AND (
            cost.effective_to IS DISTINCT FROM prepared.next_effective_to
            OR cost.active IS DISTINCT FROM prepared.next_active
          )
        `,
        [chunk],
      );
    }
  }

  private normalizeDto<T extends SupplierCostNormalizableDto>(
    dto: T,
  ): T & {
    sourceKey: string;
    versionKey: string;
    effectiveFrom: string;
    effectiveTo: string | null;
  } {
    const effectiveFrom = this.normalizeDateString(dto.effectiveFrom);
    const effectiveTo = dto.effectiveTo
      ? this.normalizeDateString(dto.effectiveTo)
      : null;
    const normalized = {
      ...dto,
      supplierSku: dto.supplierSku?.trim(),
      supplierName: dto.supplierName?.trim(),
      productType: dto.productType?.trim(),
      color: dto.color?.trim(),
      size: dto.size?.trim(),
      currency: dto.currency ?? "USD",
      additionalShippingCost: dto.additionalShippingCost ?? 0,
      effectiveFrom,
      effectiveTo,
      active: dto.active ?? true,
    };
    const sourceKey = this.buildSourceKey(normalized);

    return {
      ...normalized,
      sourceKey,
      versionKey: this.buildVersionKey(sourceKey, effectiveFrom),
    };
  }

  private buildSourceKey(dto: SupplierCostNormalizableDto): string {
    return [
      dto.supplierName,
      dto.supplierSku,
      dto.productType,
      dto.color,
      dto.size,
    ]
      .map((value) => (value ?? "").toString().trim().toLowerCase())
      .join("|");
  }

  private buildVersionKey(sourceKey: string, effectiveFrom: string): string {
    return `${sourceKey}|${effectiveFrom}`;
  }

  private async rebalanceSourceKeyVersions(sourceKey: string): Promise<void> {
    if (!sourceKey) return;

    const versions = await this.supplierCostRepository
      .createQueryBuilder("cost")
      .where("cost.sourceKey = :sourceKey", { sourceKey })
      .orderBy("cost.effectiveFrom", "ASC")
      .addOrderBy("cost.id", "ASC")
      .getMany();

    for (let index = 0; index < versions.length; index += 1) {
      const current = versions[index];
      const next = versions[index + 1];
      const nextEffectiveTo = next ? this.dayBefore(next.effectiveFrom) : null;
      const nextActive = !next;

      if (
        current.effectiveTo !== nextEffectiveTo ||
        current.active !== nextActive
      ) {
        current.effectiveTo = nextEffectiveTo;
        current.active = nextActive;
        await this.supplierCostRepository.save(current);
      }
    }
  }

  private normalizeDateString(value?: string | Date | null): string {
    if (!value) return this.todayDateString();
    if (value instanceof Date) return this.formatDate(value);
    const trimmed = value.trim();
    return trimmed ? trimmed.split("T")[0] : this.todayDateString();
  }

  private todayDateString(): string {
    return this.formatDate(new Date());
  }

  private dayBefore(dateValue: string): string {
    const date = new Date(`${dateValue}T00:00:00`);
    date.setDate(date.getDate() - 1);
    return this.formatDate(date);
  }

  private formatDate(value: Date): string {
    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, "0");
    const day = String(value.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  private async recalculateAffectedOrders(supplierSku: string): Promise<void> {
    const orderIds =
      await this.ordersService.findOrderIdsBySupplierSku(supplierSku);
    await this.pnlService.recalculateOrders(orderIds);
  }

  private chunkArray<T>(items: T[], size: number): T[][] {
    const chunks: T[][] = [];
    for (let index = 0; index < items.length; index += size) {
      chunks.push(items.slice(index, index + size));
    }
    return chunks;
  }
}
