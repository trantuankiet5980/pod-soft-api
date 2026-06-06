import { Injectable, Logger, NotFoundException, BadRequestException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository, DataSource, IsNull } from "typeorm";
import { Asset } from "./entities/asset.entity";
import { AssetItem } from "./entities/asset-item.entity";
import { AssetHistory } from "./entities/asset-history.entity";
import { AssetStatus, AssetAction, AssetPriority } from "./enums/asset.enum";
import { AssetAssignment } from "./entities/asset-assignment.entity";
import { CreateAssetDto } from "./dto/create-asset.dto";
import { AssignAssetDto, RevokeAssetDto, UpdateAssetStatusDto } from "./dto/asset-actions.dto";
import { UpdateAssetDto } from "./dto/update-asset.dto";

@Injectable()
export class AssetsService {
  private readonly logger = new Logger(AssetsService.name);

  constructor(
    @InjectRepository(Asset)
    private readonly assetRepo: Repository<Asset>,
    @InjectRepository(AssetHistory)
    private readonly historyRepo: Repository<AssetHistory>,
    @InjectRepository(AssetAssignment)
    private readonly assignmentRepo: Repository<AssetAssignment>,
    @InjectRepository(AssetItem)
    private readonly assetItemRepo: Repository<AssetItem>,
    private readonly dataSource: DataSource,
  ) {}

  async createAsset(dto: CreateAssetDto, performedByUserId: number): Promise<Asset> {
    const prefix = dto.type === "SOFTWARE" ? "SFW" : "HDW";
    const code = dto.code || await this.generateNextAssetCode(prefix);

    const asset = this.assetRepo.create({
      name: dto.name,
      type: dto.type,
      code,
      quantity: dto.quantity || 1,
      subcategoryId: dto.subcategoryId,
      priority: (dto.priority as AssetPriority) || AssetPriority.MEDIUM,
      description: dto.description,
      purchaseDate: dto.purchaseDate ? new Date(dto.purchaseDate) : null,
      purchasePrice: dto.purchasePrice,
      supplierId: dto.supplierId,
      warrantyExpiryDate: dto.warrantyExpiryDate ? new Date(dto.warrantyExpiryDate) : null,
      usefulLifeMonths: dto.usefulLifeMonths,
    });

    const savedAsset = await this.assetRepo.save(asset);

    const qty = dto.quantity || 1;
    const items: AssetItem[] = [];
    
    for (let i = 0; i < qty; i++) {
      const itemCode = `${savedAsset.code}-${(i + 1).toString().padStart(3, '0')}`;
      const item = this.assetItemRepo.create({
        assetId: savedAsset.id,
        code: itemCode,
        name: `${savedAsset.name} - ${(i + 1).toString().padStart(3, '0')}`,
        status: AssetStatus.AVAILABLE,
        assignedUserId: dto.employeeId || null,
        assignedDepartmentId: dto.departmentId || null,
      });
      items.push(item);
    }
    
    const savedItems = await this.assetItemRepo.save(items);

    const histories = savedItems.map(item => this.historyRepo.create({
      itemId: item.id,
      action: AssetAction.CREATED,
      performedBy: performedByUserId,
      notes: `Asset item generated`,
    }));
    await this.historyRepo.save(histories);

    if (dto.departmentId || dto.employeeId) {
      const assignments = savedItems.map(item => this.assignmentRepo.create({
        itemId: item.id,
        userId: dto.employeeId,
        departmentId: dto.departmentId,
        status: AssetStatus.IN_USE,
        notes: "Assigned during creation"
      }));
      await this.assignmentRepo.save(assignments);
      
      await this.assetItemRepo.update(
        savedItems.map(i => i.id), 
        { status: AssetStatus.IN_USE }
      );
    }

    return savedAsset;
  }

  async updateAsset(id: number, dto: UpdateAssetDto, performedByUserId: number): Promise<Asset> {
    const asset = await this.assetRepo.findOne({ where: { id }, relations: ["items"] });
    if (!asset) throw new NotFoundException("Asset not found");

    if (dto.quantity !== undefined) {
      const items = asset.items || [];
      const currentQty = items.length;
      
      if (dto.quantity > currentQty) {
        // Add new items
        const qtyToAdd = dto.quantity - currentQty;
        const newItems: AssetItem[] = [];
        
        // Find highest existing code suffix to avoid duplicates
        let maxSuffix = 0;
        items.forEach(item => {
           const parts = item.code.split('-');
           const suffix = parseInt(parts[parts.length - 1], 10);
           if (!isNaN(suffix) && suffix > maxSuffix) {
             maxSuffix = suffix;
           }
        });
        
        for (let i = 0; i < qtyToAdd; i++) {
          const itemCode = `${asset.code}-${(maxSuffix + i + 1).toString().padStart(3, '0')}`;
          const item = this.assetItemRepo.create({
            assetId: asset.id,
            code: itemCode,
            name: `${asset.name} - ${(maxSuffix + i + 1).toString().padStart(3, '0')}`,
            status: AssetStatus.AVAILABLE,
          });
          newItems.push(item);
        }
        
        await this.assetItemRepo.save(newItems);
        
        const histories = newItems.map(item => this.historyRepo.create({
          itemId: item.id,
          action: AssetAction.CREATED,
          performedBy: performedByUserId,
          notes: `Asset item generated via quantity increase`,
        }));
        await this.historyRepo.save(histories);
        
      } else if (dto.quantity < currentQty) {
        // Remove available items
        const qtyToRemove = currentQty - dto.quantity;
        const availableItems = items.filter(i => i.status === AssetStatus.AVAILABLE);
        
        if (availableItems.length < qtyToRemove) {
          throw new BadRequestException(`Cannot decrease quantity by ${qtyToRemove}. Only ${availableItems.length} items are currently AVAILABLE. Please revoke items first.`);
        }
        
        // Delete the most recently created available items first
        const itemsToDelete = availableItems
          .sort((a, b) => b.id - a.id)
          .slice(0, qtyToRemove);
          
        await this.assetItemRepo.remove(itemsToDelete);
      }
    }

    delete dto.quantity; // Prevent direct quantity updates on the Asset entity itself
    Object.assign(asset, dto);
    return this.assetRepo.save(asset);
  }

  async assignAsset(id: number, dto: AssignAssetDto, performedByUserId: number): Promise<Asset> {
    const asset = await this.assetRepo.findOne({ where: { id } });
    if (!asset) throw new NotFoundException("Asset not found");

    const assignQty = dto.quantity || 1;
    const availableItems = await this.assetItemRepo.find({
       where: { assetId: id, status: AssetStatus.AVAILABLE },
       take: assignQty
    });

    if (availableItems.length < assignQty) {
      throw new BadRequestException(`Not enough available quantity (Available: ${availableItems.length})`);
    }

    if (!dto.employeeId && !dto.departmentId) {
      throw new BadRequestException("Must provide employeeId or departmentId");
    }

    const assignments = availableItems.map(item => this.assignmentRepo.create({
      itemId: item.id,
      userId: dto.employeeId,
      departmentId: dto.departmentId,
      status: AssetStatus.IN_USE,
      notes: dto.notes,
    }));
    await this.assignmentRepo.save(assignments);

    await this.assetItemRepo.update(
       availableItems.map(i => i.id),
       { 
         status: AssetStatus.IN_USE, 
         assignedUserId: dto.employeeId || null, 
         assignedDepartmentId: dto.departmentId || null 
       }
    );

    const histories = availableItems.map(item => this.historyRepo.create({
        itemId: item.id,
        action: AssetAction.ASSIGNED,
        userId: dto.employeeId,
        performedBy: performedByUserId,
        notes: `Assigned qty 1 (auto-selected)`,
    }));
    await this.historyRepo.save(histories);

    return asset;
  }

  async revokeAsset(id: number, dto: RevokeAssetDto, performedByUserId: number): Promise<Asset> {
    const asset = await this.assetRepo.findOne({ where: { id } });
    if (!asset) throw new NotFoundException("Asset not found");

    if (!dto.userId && !dto.assignmentId) throw new BadRequestException("User ID or Assignment ID is required to revoke");

    const whereClause: any = { item: { assetId: id }, returnedAt: IsNull() };
    if (dto.assignmentId) {
      whereClause.id = dto.assignmentId;
    } else if (dto.userId) {
      whereClause.userId = dto.userId;
    }

    const assignments = await this.assignmentRepo.find({
      where: whereClause,
      relations: ['item'],
      take: dto.quantity || 9999
    });

    const totalRevoked = assignments.length;
    if (totalRevoked === 0) throw new BadRequestException("No active assignments found for this user");

    for (const a of assignments) {
       a.returnedAt = new Date();
       await this.assignmentRepo.save(a);

       await this.assetItemRepo.update(a.itemId, {
          status: AssetStatus.AVAILABLE,
          assignedUserId: null,
          assignedDepartmentId: null
       });

       await this.historyRepo.save(this.historyRepo.create({
         itemId: a.itemId,
         action: AssetAction.REVOKED,
         userId: dto.userId,
         performedBy: performedByUserId,
         notes: dto.notes || 'Revoked'
       }));
    }

    return asset;
  }

  async updateAssetItem(itemId: number, body: { name?: string; code?: string; status?: AssetStatus }, performedByUserId: number) {
    const item = await this.assetItemRepo.findOne({ where: { id: itemId } });
    if (!item) throw new NotFoundException("Asset item not found");

    const statusFrom = item.status;
    const nameFrom = item.name;
    const codeFrom = item.code;

    if (body.name) item.name = body.name;
    if (body.code) item.code = body.code;
    if (body.status && body.status !== item.status) {
      item.status = body.status;
      
      // If status changed to something else, log it
      await this.historyRepo.save(this.historyRepo.create({
         itemId: item.id,
         action: AssetAction.UPDATED,
         performedBy: performedByUserId,
         notes: `Status updated from ${statusFrom} to ${body.status} via item edit`
      }));
    }

    await this.assetItemRepo.save(item);

    // If name/code changed, log it? Maybe optional, but good for audit
    if (nameFrom !== item.name || codeFrom !== item.code) {
       await this.historyRepo.save(this.historyRepo.create({
         itemId: item.id,
         action: AssetAction.UPDATED,
         performedBy: performedByUserId,
         notes: `Updated item properties (Name: ${item.name}, Code: ${item.code})`
      }));
    }

    return item;
  }

  async updateStatus(id: number, dto: UpdateAssetStatusDto, performedByUserId: number): Promise<Asset> {
    const asset = await this.assetRepo.findOne({ where: { id } });
    if (!asset) throw new NotFoundException("Asset not found");

    const qty = dto.quantity || 1;
    
    // For now, allow changing status of any available item
    const itemsToUpdate = await this.assetItemRepo.find({
       where: { assetId: id, status: AssetStatus.AVAILABLE },
       take: qty
    });

    if (itemsToUpdate.length < qty) {
      throw new BadRequestException(`Not enough available quantity to update status (Available: ${itemsToUpdate.length})`);
    }

    await this.assetItemRepo.update(
       itemsToUpdate.map(i => i.id),
       { status: dto.status }
    );

    let action = AssetAction.UPDATED;
    if (dto.status === AssetStatus.MAINTENANCE) action = AssetAction.MAINTENANCE_STARTED;
    if (dto.status === AssetStatus.DISPOSED) action = AssetAction.DISPOSED;

    const histories = itemsToUpdate.map(item => this.historyRepo.create({
        itemId: item.id,
        action,
        performedBy: performedByUserId,
        notes: dto.notes || `Status changed to ${dto.status}`,
    }));
    await this.historyRepo.save(histories);

    return asset;
  }

  async findAllAssets(query: any): Promise<any> {
    const qb = this.assetRepo.createQueryBuilder("asset")
      .leftJoinAndSelect("asset.subcategory", "subcategory")
      .leftJoinAndSelect("asset.items", "items")
      .leftJoinAndSelect("items.assignments", "assignments", "assignments.returnedAt IS NULL")
      .leftJoinAndSelect("assignments.department", "department")
      .leftJoinAndSelect("assignments.user", "user");

    if (query.search) {
      qb.andWhere("(asset.name ILIKE :search OR asset.code ILIKE :search)", { search: `%${query.search}%` });
    }
    
    if (query.type) {
      qb.andWhere("asset.type = :type", { type: query.type });
    }

    if (query.subcategoryId) {
      qb.andWhere("asset.subcategoryId = :subcategoryId", { subcategoryId: parseInt(query.subcategoryId, 10) });
    }

    if (query.priority) {
      qb.andWhere("asset.priority = :priority", { priority: query.priority });
    }

    if (query.sort === 'createdAt,desc') {
      qb.orderBy("asset.createdAt", "DESC");
    } else {
      qb.orderBy("asset.createdAt", "DESC");
    }
    // Fix TypeORM `take` + `leftJoinAndSelect` ordering issue by including a unique column
    qb.addOrderBy("asset.id", "ASC");

    if (query.limit) {
      const limit = parseInt(query.limit, 10);
      qb.take(limit);
      
      if (query.page) {
        const page = parseInt(query.page, 10);
        qb.skip((page - 1) * limit);
      }
    }

    const assets = await qb.getMany();

    return assets.map(a => {
      const items = a.items || [];
      const quantity = items.length;
      const damagedQuantity = items.filter(i => i.status === AssetStatus.BROKEN).length;
      const repairingQuantity = items.filter(i => i.status === AssetStatus.MAINTENANCE).length;
      const disposedQuantity = items.filter(i => i.status === AssetStatus.DISPOSED).length;
      const inUseQuantity = items.filter(i => i.status === AssetStatus.IN_USE).length;

      let statusStr = "Normal";
      if (damagedQuantity > 0) statusStr = `${damagedQuantity} Damaged`;
      else if (repairingQuantity > 0) statusStr = `${repairingQuantity} Repairing`;
      
      const depts = new Set<string>();
      items.forEach(item => {
        item.assignments?.forEach(assign => {
            if (assign.department) depts.add(assign.department.name);
        });
      });
      const deptName = depts.size > 1 ? "Multiple Depts" : (depts.size === 1 ? Array.from(depts)[0] : "Unassigned");
      const activeAssignments = items.flatMap(i => i.assignments || []);
      
      return {
        ...a,
        quantity,
        inUseQuantity,
        damagedQuantity,
        repairingQuantity,
        disposedQuantity,
        type: a.type || "HARDWARE",
        subcategoryName: a.subcategory?.name || null,
        total_qty: quantity,
        used_qty: inUseQuantity,
        status: statusStr,
        department_name: deptName,
        created_at: a.createdAt,
        activeAssignments
      };
    });
  }

  async getAssetById(id: number): Promise<any> {
    const asset = await this.assetRepo.findOne({
      where: { id },
      relations: [
         "subcategory", 
         "items",
         "items.assignments", 
         "items.assignments.user", 
         "items.assignments.department",
         "items.histories",
         "items.histories.user"
      ]
    });
    if (!asset) throw new NotFoundException("Asset not found");

    const items = asset.items || [];
    const quantity = items.length;
    const damagedQuantity = items.filter(i => i.status === AssetStatus.BROKEN).length;
    const repairingQuantity = items.filter(i => i.status === AssetStatus.MAINTENANCE).length;
    const disposedQuantity = items.filter(i => i.status === AssetStatus.DISPOSED).length;
    const inUseQuantity = items.filter(i => i.status === AssetStatus.IN_USE).length;

    const allHistories = items.flatMap(i => i.histories || [])
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, 5);
      
    const allAssignments = items.flatMap(i => i.assignments || []);

    return {
      ...asset,
      quantity,
      inUseQuantity,
      damagedQuantity,
      repairingQuantity,
      disposedQuantity,
      subcategoryName: asset.subcategory?.name || null,
      history: allHistories,
      activeAssignments: allAssignments
    };
  }

  async getAssetHistory(id: number): Promise<AssetHistory[]> {
    return this.historyRepo.find({
      where: { item: { assetId: id } },
      order: { createdAt: "DESC" },
      relations: ["user", "item"],
    });
  }

  async getDashboardSummary(query?: any) {
    const qb = this.assetItemRepo.createQueryBuilder("item")
      .leftJoinAndSelect("item.asset", "asset")
      .leftJoinAndSelect("asset.subcategory", "subcategory");
      
    if (query?.type) {
      qb.where("asset.type = :type", { type: query.type });
    }

    const items = await qb.getMany();
    
    const total = items.length;
    const in_use = items.filter(i => i.status === AssetStatus.IN_USE).length;
    const damaged = items.filter(i => i.status === AssetStatus.BROKEN).length;
    const unassigned = items.filter(i => i.status === AssetStatus.AVAILABLE).length;

    const byCategory: Record<string, { type: string; count: number }> = {};
    const bySubcategory: Record<string, { id: number; name: string; icon: string; type: string; count: number }> = {};
    const byPriority: Record<string, number> = { HIGH: 0, MEDIUM: 0, LOW: 0 };

    items.forEach(item => {
        const a = item.asset;
        if (!a) return;

        // Category counts
        const catKey = a.type || "HARDWARE";
        if (!byCategory[catKey]) byCategory[catKey] = { type: catKey, count: 0 };
        byCategory[catKey].count += 1;

        // Subcategory counts
        if (a.subcategory) {
          const subKey = `${a.subcategory.id}`;
          if (!bySubcategory[subKey]) bySubcategory[subKey] = { id: a.subcategory.id, name: a.subcategory.name, icon: a.subcategory.icon, type: a.type, count: 0 };
          bySubcategory[subKey].count += 1;
        }

        // Priority summary
        const p = a.priority || "MEDIUM";
        byPriority[p] = (byPriority[p] || 0) + 1;
    });

    const assignmentsWithUsers = await this.assignmentRepo.find({
      where: { returnedAt: IsNull() },
      relations: ["user", "item"],
      withDeleted: true
    });
    
    let unrevokedCount = 0;
    const unrevokedItemIds: number[] = [];
    assignmentsWithUsers.forEach(a => {
      if (a.user && (a.user.isDeleted || a.user.deletedAt)) {
        unrevokedCount += 1;
        unrevokedItemIds.push(a.itemId);
      }
    });

    const alerts = [];
    if (unrevokedCount > 0) {
      alerts.push({ type: "unrevoked", message: "Unreturned assets from inactive users", count: unrevokedCount, item_ids: unrevokedItemIds });
    }
    if (damaged > 0) {
      alerts.push({ type: "damaged", message: "Unresolved damaged equipment", count: damaged, item_ids: [] });
    }

    return { 
      total, in_use, damaged, unassigned, alerts,
      byCategory: Object.values(byCategory),
      bySubcategory: Object.values(bySubcategory),
      byPriority,
    };
  }

  async getDashboardByDepartment() {
    const qb = this.assetItemRepo.createQueryBuilder("item")
      .leftJoinAndSelect("item.assignments", "assignments", "assignments.returnedAt IS NULL")
      .leftJoinAndSelect("assignments.department", "department");

    const items = await qb.getMany();
    const deptMap = new Map<number, any>();

    items.forEach(item => {
        const activeAssignment = item.assignments?.find(a => !a.returnedAt);
        if (!activeAssignment || !activeAssignment.departmentId) return;

        if (!deptMap.has(activeAssignment.departmentId)) {
            deptMap.set(activeAssignment.departmentId, {
                department_id: activeAssignment.departmentId,
                department_name: activeAssignment.department?.name || "Unknown",
                total: 0,
                in_use: 0,
                damaged: 0
            });
        }
        
        const data = deptMap.get(activeAssignment.departmentId);
        data.total += 1;
        data.in_use += 1;
        if (item.status === AssetStatus.BROKEN) data.damaged += 1;
    });

    return Array.from(deptMap.values());
  }

  async updateAssignment(assignmentId: number, dto: { employeeId?: number }, performedByUserId: number) {
    const assignment = await this.assignmentRepo.findOne({
      where: { id: assignmentId },
      relations: ["user"],
    });
    if (!assignment) throw new NotFoundException("Assignment not found");

    assignment.userId = dto.employeeId || null;
    const saved = await this.assignmentRepo.save(assignment);

    await this.historyRepo.save(
      this.historyRepo.create({
        itemId: assignment.itemId,
        action: AssetAction.UPDATED,
        userId: dto.employeeId,
        performedBy: performedByUserId,
        notes: dto.employeeId ? `Assignment #${assignmentId} assigned to user` : `Assignment #${assignmentId} unassigned from user`,
      })
    );

    return saved;
  }

  private async generateNextAssetCode(prefix: string): Promise<string> {
    const result = await this.assetRepo
      .createQueryBuilder("asset")
      .select("MAX(CAST(SUBSTRING(asset.code FROM '[0-9]+$') AS INTEGER))", "maxNum")
      .where("asset.code LIKE :pattern", { pattern: `${prefix}-%` })
      .getRawOne();

    const maxNum = result?.maxNum || 0;
    return `${prefix}-${(maxNum + 1).toString().padStart(4, "0")}`;
  }
}
