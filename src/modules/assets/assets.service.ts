import { Injectable, Logger, NotFoundException, BadRequestException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository, DataSource, IsNull } from "typeorm";
import { Asset } from "./entities/asset.entity";
import { AssetCategory } from "./entities/asset-category.entity";
import { AssetHistory } from "./entities/asset-history.entity";
import { AssetStatus, AssetAction } from "./enums/asset.enum";
import { AssetAssignment } from "./entities/asset-assignment.entity";
import { CreateAssetDto } from "./dto/create-asset.dto";
import { AssignAssetDto, RevokeAssetDto, UpdateAssetStatusDto } from "./dto/asset-actions.dto";
import { CreateAssetCategoryDto } from "./dto/create-category.dto";
import { UpdateAssetDto } from "./dto/update-asset.dto";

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
    @InjectRepository(AssetAssignment)
    private readonly assignmentRepo: Repository<AssetAssignment>,
    private readonly dataSource: DataSource,
  ) {}

  async createCategory(dto: CreateAssetCategoryDto): Promise<AssetCategory> {
    const category = this.categoryRepo.create(dto);
    return this.categoryRepo.save(category);
  }

  async findAllCategories(): Promise<any[]> {
    const categories = await this.categoryRepo.createQueryBuilder("category")
      .loadRelationCountAndMap("category.assetCount", "category.assets")
      .getMany();
    return categories;
  }

  async createAsset(dto: CreateAssetDto, performedByUserId: number): Promise<Asset> {
    const category = await this.categoryRepo.findOne({ where: { id: dto.categoryId } });
    if (!category) throw new NotFoundException("Category not found");

    const prefix = category.codePrefix || "ASSET";
    const code = await this.generateNextAssetCode(prefix);

    const asset = this.assetRepo.create({
      ...dto,
      code,
      quantity: dto.quantity || 1,
    });

    const savedAsset = await this.assetRepo.save(asset);

    await this.historyRepo.save(
      this.historyRepo.create({
        assetId: savedAsset.id,
        action: AssetAction.CREATED,
        performedBy: performedByUserId,
        notes: `Imported batch of ${savedAsset.quantity}`,
      })
    );

    if (dto.departmentId || dto.employeeId) {
      await this.assignAsset(savedAsset.id, {
        departmentId: dto.departmentId,
        employeeId: dto.employeeId,
        quantity: dto.quantity || 1,
        notes: "Assigned during creation"
      }, performedByUserId);
    }

    return savedAsset;
  }

  async updateAsset(id: number, dto: UpdateAssetDto, performedByUserId: number): Promise<Asset> {
    const asset = await this.assetRepo.findOne({ where: { id } });
    if (!asset) throw new NotFoundException("Asset not found");

    if (dto.quantity !== undefined && dto.quantity !== asset.quantity) {
      const minRequired = asset.inUseQuantity + asset.damagedQuantity + asset.repairingQuantity + asset.disposedQuantity;
      if (dto.quantity < minRequired) {
        throw new BadRequestException(`Cannot decrease total quantity below currently allocated/used quantity (${minRequired})`);
      }
      
      const oldQty = asset.quantity;
      await this.historyRepo.save(
        this.historyRepo.create({
          assetId: asset.id,
          action: AssetAction.UPDATED,
          performedBy: performedByUserId,
          notes: `Quantity updated from ${oldQty} to ${dto.quantity}`,
        })
      );
    } else {
      // Just log a generic update if quantity didn't change
      await this.historyRepo.save(
        this.historyRepo.create({
          assetId: asset.id,
          action: AssetAction.UPDATED,
          performedBy: performedByUserId,
          notes: `Asset details updated`,
        })
      );
    }

    Object.assign(asset, dto);
    return this.assetRepo.save(asset);
  }

  async assignAsset(id: number, dto: AssignAssetDto, performedByUserId: number): Promise<Asset> {
    const asset = await this.assetRepo.findOne({ where: { id } });
    if (!asset) throw new NotFoundException("Asset not found");

    const assignQty = dto.quantity || 1;
    const available = asset.quantity - asset.inUseQuantity - asset.damagedQuantity - asset.repairingQuantity - asset.disposedQuantity;
    if (available < assignQty) {
      throw new BadRequestException(`Not enough available quantity (Available: ${available})`);
    }

    if (!dto.employeeId && !dto.departmentId) {
      throw new BadRequestException("Must provide employeeId or departmentId");
    }

    const assignment = this.assignmentRepo.create({
      assetId: asset.id,
      userId: dto.employeeId,
      departmentId: dto.departmentId,
      quantity: assignQty,
      status: AssetStatus.IN_USE,
      notes: dto.notes,
    });
    await this.assignmentRepo.save(assignment);

    asset.inUseQuantity += assignQty;
    const savedAsset = await this.assetRepo.save(asset);

    await this.historyRepo.save(
      this.historyRepo.create({
        assetId: savedAsset.id,
        action: AssetAction.ASSIGNED,
        userId: dto.employeeId,
        performedBy: performedByUserId,
        notes: `Assigned qty ${assignQty}`,
      })
    );

    return savedAsset;
  }

  async revokeAsset(id: number, dto: RevokeAssetDto, performedByUserId: number): Promise<Asset> {
    const asset = await this.assetRepo.findOne({ where: { id } });
    if (!asset) throw new NotFoundException("Asset not found");

    if (!dto.userId) throw new BadRequestException("User ID is required to revoke");

    const assignments = await this.assignmentRepo.find({
      where: { assetId: id, userId: dto.userId, returnedAt: IsNull() },
    });

    if (!assignments.length) throw new NotFoundException("Active assignment not found for this user");

    let remainingToRevoke = dto.quantity || assignments.reduce((sum, a) => sum + a.quantity, 0);
    const totalRevoked = remainingToRevoke;

    for (const assignment of assignments) {
      if (remainingToRevoke <= 0) break;
      
      if (assignment.quantity <= remainingToRevoke) {
        remainingToRevoke -= assignment.quantity;
        assignment.returnedAt = new Date();
        await this.assignmentRepo.save(assignment);
      } else {
        assignment.quantity -= remainingToRevoke;
        await this.assignmentRepo.save(assignment);
        
        // create a returned assignment record
        const returnedAssignment = this.assignmentRepo.create({
          ...assignment,
          id: undefined,
          quantity: remainingToRevoke,
          returnedAt: new Date()
        });
        await this.assignmentRepo.save(returnedAssignment);
        remainingToRevoke = 0;
      }
    }

    asset.inUseQuantity = Math.max(0, asset.inUseQuantity - totalRevoked);
    const savedAsset = await this.assetRepo.save(asset);

    await this.historyRepo.save(
      this.historyRepo.create({
        assetId: savedAsset.id,
        action: AssetAction.REVOKED,
        userId: dto.userId,
        performedBy: performedByUserId,
        notes: dto.notes || `Revoked qty ${totalRevoked}`,
      })
    );

    return savedAsset;
  }

  async updateStatus(id: number, dto: UpdateAssetStatusDto, performedByUserId: number): Promise<Asset> {
    const asset = await this.assetRepo.findOne({ where: { id } });
    if (!asset) throw new NotFoundException("Asset not found");

    const qty = dto.quantity || 1;
    // We allow updating status regardless of available quantity for simplicity
    
    if (dto.status === AssetStatus.BROKEN) asset.damagedQuantity += qty;
    if (dto.status === AssetStatus.MAINTENANCE) asset.repairingQuantity += qty;
    if (dto.status === AssetStatus.DISPOSED) asset.disposedQuantity += qty;

    const savedAsset = await this.assetRepo.save(asset);

    let action = AssetAction.UPDATED;
    if (dto.status === AssetStatus.MAINTENANCE) action = AssetAction.MAINTENANCE_STARTED;
    if (dto.status === AssetStatus.DISPOSED) action = AssetAction.DISPOSED;

    await this.historyRepo.save(
      this.historyRepo.create({
        assetId: savedAsset.id,
        action,
        performedBy: performedByUserId,
        notes: dto.notes || `Marked qty ${qty} as ${dto.status}`,
      })
    );

    return savedAsset;
  }

  async findAllAssets(query: any): Promise<any> {
    const qb = this.assetRepo.createQueryBuilder("asset")
      .leftJoinAndSelect("asset.category", "category")
      .leftJoinAndSelect("asset.assignments", "assignments", "assignments.returnedAt IS NULL")
      .leftJoinAndSelect("assignments.department", "department");

    if (query.search) {
      qb.andWhere("(asset.name LIKE :search OR asset.code LIKE :search)", { search: `%${query.search}%` });
    }
    
    if (query.categoryId || query.asset_type_id) {
      qb.andWhere("asset.categoryId = :categoryId", { categoryId: query.categoryId || query.asset_type_id });
    }

    // Add pagination, etc. later if needed.
    const assets = await qb.getMany();

    return assets.map(a => {
      let statusStr = "Normal";
      if (a.damagedQuantity > 0) statusStr = `${a.damagedQuantity} Damaged`;
      else if (a.repairingQuantity > 0) statusStr = `${a.repairingQuantity} Repairing`;
      
      const depts = new Set<string>();
      a.assignments?.forEach(assign => {
          if (assign.department) depts.add(assign.department.name);
      });
      const deptName = depts.size > 1 ? "Multiple Depts" : (depts.size === 1 ? Array.from(depts)[0] : "Unassigned");
      return {
        ...a, // Include all original fields so the frontend has access to purchaseDate, etc.
        category: a.category?.name || "",
        total_qty: a.quantity,
        used_qty: a.inUseQuantity,
        status: statusStr,
        department_name: deptName,
        created_at: a.createdAt
      };
    });
  }

  async getAssetById(id: number): Promise<any> {
    const asset = await this.assetRepo.findOne({
      where: { id },
      relations: ["category", "assignments", "assignments.user", "assignments.department"]
    });
    if (!asset) throw new NotFoundException("Asset not found");

    const history = await this.historyRepo.find({
      where: { assetId: id },
      order: { createdAt: "DESC" },
      take: 5,
      relations: ["user"]
    });

    return {
      ...asset,
      activeAssignments: asset.assignments.filter(a => !a.returnedAt),
      recentHistory: history
    };
  }

  async getAssetHistory(id: number): Promise<AssetHistory[]> {
    return this.historyRepo.find({
      where: { assetId: id },
      order: { createdAt: "DESC" },
      relations: ["user"],
    });
  }

  async getDashboardSummary() {
    const assets = await this.assetRepo.find();
    
    let total = 0;
    let in_use = 0;
    let damaged = 0;
    let unassigned = 0;

    assets.forEach(a => {
        total += a.quantity;
        in_use += a.inUseQuantity;
        damaged += a.damagedQuantity;
        unassigned += (a.quantity - a.inUseQuantity - a.damagedQuantity - a.repairingQuantity - a.disposedQuantity);
    });

    const assignmentsWithUsers = await this.assignmentRepo.find({
      where: { returnedAt: IsNull() },
      relations: ["user"],
      withDeleted: true
    });
    
    let unrevokedCount = 0;
    const unrevokedAssetIds: number[] = [];
    assignmentsWithUsers.forEach(a => {
      if (a.user && (a.user.isDeleted || a.user.deletedAt)) {
        unrevokedCount += a.quantity;
        unrevokedAssetIds.push(a.assetId);
      }
    });

    const alerts = [];
    if (unrevokedCount > 0) {
      alerts.push({ type: "unrevoked", message: "Unreturned assets from inactive users", count: unrevokedCount, asset_ids: unrevokedAssetIds });
    }
    if (damaged > 0) {
      alerts.push({ type: "damaged", message: "Unresolved damaged equipment", count: damaged, asset_ids: [] });
    }

    return { total, in_use, damaged, unassigned, alerts };
  }

  async getDashboardByDepartment() {
    // A simplified aggregation
    const assignments = await this.assignmentRepo.find({
      where: { returnedAt: IsNull() },
      relations: ["department"]
    });

    const deptMap = new Map<number, any>();
    
    assignments.forEach(a => {
        if (!a.departmentId) return;
        if (!deptMap.has(a.departmentId)) {
            deptMap.set(a.departmentId, {
                department_id: a.departmentId,
                department_name: a.department?.name || "Unknown",
                total: 0,
                in_use: 0,
                damaged: 0
            });
        }
        const stats = deptMap.get(a.departmentId);
        stats.total += a.quantity;
        stats.in_use += a.quantity; // Assuming all active assignments are in use
    });

    return Array.from(deptMap.values());
  }

  private async generateNextAssetCode(prefix: string): Promise<string> {
    const latestAsset = await this.assetRepo
      .createQueryBuilder("asset")
      .where("asset.code LIKE :pattern", { pattern: `${prefix}-%` })
      .orderBy("asset.code", "DESC")
      .getOne();

    if (!latestAsset) return `${prefix}-0001`;

    const currentNumber = parseInt(latestAsset.code.split("-")[1] || "0", 10);
    return `${prefix}-${(currentNumber + 1).toString().padStart(4, "0")}`;
  }
}
