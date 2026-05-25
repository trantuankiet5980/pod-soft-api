import { Injectable, Logger, NotFoundException, BadRequestException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository, DataSource } from "typeorm";
import { Asset, AssetStatus } from "./entities/asset.entity";
import { AssetCategory } from "./entities/asset-category.entity";
import { AssetHistory, AssetAction } from "./entities/asset-history.entity";
import { CreateAssetDto } from "./dto/create-asset.dto";
import { AssignAssetDto, RevokeAssetDto, UpdateAssetStatusDto } from "./dto/asset-actions.dto";
import { CreateAssetCategoryDto } from "./dto/create-category.dto";

@Injectable()
export class AssetsService {
  private readonly logger = new Logger(AssetsService.name);

  constructor(
    @InjectRepository(Asset)
    private readonly assetRepo: Repository<Asset>,
    @InjectRepository(AssetCategory)
    private readonly categoryRepo: Repository<AssetCategory>,
    @InjectRepository(AssetHistory)
    private readonly historyRepo: Repository<AssetHistory>,
    private readonly dataSource: DataSource,
  ) {}

  async createCategory(dto: CreateAssetCategoryDto): Promise<AssetCategory> {
    const category = this.categoryRepo.create(dto);
    return this.categoryRepo.save(category);
  }

  async findAllCategories(): Promise<AssetCategory[]> {
    return this.categoryRepo.find();
  }


  async createAsset(dto: CreateAssetDto, performedByUserId: number): Promise<Asset> {
    const category = await this.categoryRepo.findOne({ where: { id: dto.categoryId } });
    if (!category) {
      throw new NotFoundException("Category not found");
    }

    const prefix = category.codePrefix || "ASSET";
    const code = await this.generateNextAssetCode(prefix);

    const asset = this.assetRepo.create({
      ...dto,
      code,
      status: AssetStatus.AVAILABLE,
    });

    const savedAsset = await this.assetRepo.save(asset);

    await this.historyRepo.save(
      this.historyRepo.create({
        assetId: savedAsset.id,
        action: AssetAction.CREATED,
        performedBy: performedByUserId,
        notes: "Initial creation",
      })
    );

    return savedAsset;
  }

  async assignAsset(id: number, dto: AssignAssetDto, performedByUserId: number): Promise<Asset> {
    const asset = await this.assetRepo.findOne({ where: { id } });
    if (!asset) throw new NotFoundException("Asset not found");
    if (asset.status === AssetStatus.BROKEN || asset.status === AssetStatus.DISPOSED) {
      throw new BadRequestException(`Cannot assign asset in ${asset.status} status`);
    }

    asset.assignedTo = dto.userId;
    asset.status = AssetStatus.IN_USE;
    const savedAsset = await this.assetRepo.save(asset);

    await this.historyRepo.save(
      this.historyRepo.create({
        assetId: savedAsset.id,
        action: AssetAction.ASSIGNED,
        userId: dto.userId,
        performedBy: performedByUserId,
        notes: dto.notes || "Assigned to user",
      })
    );

    return savedAsset;
  }

  async revokeAsset(id: number, dto: RevokeAssetDto, performedByUserId: number): Promise<Asset> {
    const asset = await this.assetRepo.findOne({ where: { id } });
    if (!asset) throw new NotFoundException("Asset not found");
    if (!asset.assignedTo) throw new BadRequestException("Asset is not assigned to anyone");

    const previousUser = asset.assignedTo;
    asset.assignedTo = null;
    asset.status = AssetStatus.AVAILABLE;
    const savedAsset = await this.assetRepo.save(asset);

    await this.historyRepo.save(
      this.historyRepo.create({
        assetId: savedAsset.id,
        action: AssetAction.REVOKED,
        userId: previousUser,
        performedBy: performedByUserId,
        notes: dto.notes || "Revoked from user",
      })
    );

    return savedAsset;
  }

  async updateStatus(id: number, dto: UpdateAssetStatusDto, performedByUserId: number): Promise<Asset> {
    const asset = await this.assetRepo.findOne({ where: { id } });
    if (!asset) throw new NotFoundException("Asset not found");

    asset.status = dto.status;
    const savedAsset = await this.assetRepo.save(asset);

    let action = AssetAction.UPDATED;
    if (dto.status === AssetStatus.MAINTENANCE) action = AssetAction.MAINTENANCE_STARTED;
    if (dto.status === AssetStatus.DISPOSED) action = AssetAction.DISPOSED;

    await this.historyRepo.save(
      this.historyRepo.create({
        assetId: savedAsset.id,
        action,
        performedBy: performedByUserId,
        notes: dto.notes || `Status changed to ${dto.status}`,
      })
    );

    return savedAsset;
  }

  async findAllAssets(): Promise<Asset[]> {
    return this.assetRepo.find({ relations: ["category", "assignedUser"] });
  }

  async getAssetHistory(id: number): Promise<AssetHistory[]> {
    return this.historyRepo.find({
      where: { assetId: id },
      order: { createdAt: "DESC" },
      relations: ["user"],
    });
  }

  private async generateNextAssetCode(prefix: string): Promise<string> {
    // Basic implementation: find the latest code with the prefix
    const latestAsset = await this.assetRepo
      .createQueryBuilder("asset")
      .where("asset.code LIKE :pattern", { pattern: `${prefix}-%` })
      .orderBy("asset.code", "DESC")
      .getOne();

    if (!latestAsset) {
      return `${prefix}-0001`;
    }

    const currentNumber = parseInt(latestAsset.code.split("-")[1] || "0", 10);
    const nextNumber = currentNumber + 1;
    return `${prefix}-${nextNumber.toString().padStart(4, "0")}`;
  }
}
