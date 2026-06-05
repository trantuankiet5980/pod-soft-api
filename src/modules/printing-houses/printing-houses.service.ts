import { Injectable, NotFoundException, BadRequestException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository, DataSource, Brackets } from "typeorm";
import { PrintingHouse } from "./entities/printing-house.entity";
import { ContactEntry } from "./entities/contact-entry.entity";
import { ContactPerson } from "./entities/contact-person.entity";
import { DocumentLink } from "./entities/document-link.entity";
import { WalletDeposit } from "./entities/wallet-deposit.entity";
import { CreatePrintingHouseDto } from "./dto/create-printing-house.dto";
import { UpdatePrintingHouseDto } from "./dto/update-printing-house.dto";
import { FilterPrintingHouseDto } from "./dto/filter-printing-house.dto";
import { CreateDocumentLinkDto } from "./dto/create-document-link.dto";
import { UpdateWalletDepositDto } from "./dto/update-wallet-deposit.dto";

@Injectable()
export class PrintingHousesService {
  constructor(
    @InjectRepository(PrintingHouse)
    private printingHouseRepo: Repository<PrintingHouse>,
    @InjectRepository(ContactEntry)
    private contactEntryRepo: Repository<ContactEntry>,
    @InjectRepository(ContactPerson)
    private contactPersonRepo: Repository<ContactPerson>,
    @InjectRepository(DocumentLink)
    private documentLinkRepo: Repository<DocumentLink>,
    @InjectRepository(WalletDeposit)
    private walletDepositRepo: Repository<WalletDeposit>,
    private dataSource: DataSource
  ) {}

  async create(dto: CreatePrintingHouseDto, userId: number) {
    const existing = await this.printingHouseRepo.findOne({ where: { code: dto.code } });
    if (existing) throw new BadRequestException(`Printing house with code ${dto.code} already exists.`);

    const entity = this.printingHouseRepo.create({
      ...dto,
      updatedById: userId,
    });

    return this.printingHouseRepo.save(entity);
  }

  async findAll(query: FilterPrintingHouseDto) {
    const { search, status, verification, priority, pricing, sort, page = 1, limit = 20 } = query;
    const qb = this.printingHouseRepo.createQueryBuilder("ph")
      .leftJoinAndSelect("ph.contacts", "contacts", "contacts.isPrimary = true")
      .where("ph.isDeleted = false");

    if (search) {
      qb.andWhere(new Brackets((qb) => {
        qb.where("ph.companyName ILIKE :search", { search: `%${search}%` })
          .orWhere("ph.code ILIKE :search", { search: `%${search}%` });
      }));
    }
    if (status) qb.andWhere("ph.operationalStatus = :status", { status });
    if (verification) qb.andWhere("ph.verificationStatus = :verification", { verification });
    if (priority) qb.andWhere("ph.priorityLevel = :priority", { priority });
    if (pricing) qb.andWhere("ph.pricingLevel = :pricing", { pricing });
    
    // Add subquery for average rating if needed to sort or filter


    if (sort === "priority") {
      qb.orderBy(
        "CASE WHEN ph.priorityLevel = 'high' THEN 1 WHEN ph.priorityLevel = 'normal' THEN 2 ELSE 3 END",
        "ASC"
      );
    }
    else if (sort === "last_updated") qb.orderBy("ph.updatedAt", "DESC");
    else qb.orderBy("ph.id", "DESC"); // total_orders sorting is skipped for list to keep it fast, or could be added similarly

    const [items, total] = await qb
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    if (items.length > 0) {
      const companyNames = items.map(i => i.companyName);
      
      const statsResult = await this.dataSource.createQueryBuilder()
        .select('sc.supplier_name', 'companyName')
        .addSelect('COUNT(DISTINCT o.id)', 'totalOrders')
        .addSelect("COUNT(DISTINCT CASE WHEN o.fulfillment_status = 'fulfilled' AND o.financial_status = 'paid' AND o.shipment_status = 'delivered' THEN o.id END)", 'done')
        .addSelect("COUNT(DISTINCT CASE WHEN NOT (o.fulfillment_status = 'fulfilled' AND o.financial_status = 'paid' AND o.shipment_status = 'delivered') AND o.status != 'Cancelled' THEN o.id END)", 'pending')
        .addSelect("COALESCE(SUM(CASE WHEN o.fulfillment_status = 'fulfilled' AND o.financial_status = 'paid' AND o.shipment_status = 'delivered' THEN oi.quantity * (sc.base_cost + sc.shipping_cost) ELSE 0 END), 0)", 'totalSpend')
        .from('orders', 'o')
        .innerJoin('order_items', 'oi', 'o.id = oi.order_id')
        .innerJoin(
          subQuery => subQuery
            .select('DISTINCT ON (supplier_sku) supplier_sku, supplier_name, base_cost, shipping_cost')
            .from('supplier_sku_costs', 'ssc')
            .orderBy('supplier_sku')
            .addOrderBy('effective_from', 'DESC'),
          'sc',
          'oi.supplier_sku = sc.supplier_sku'
        )
        .where('sc.supplier_name IN (:...companyNames)', { companyNames })
        .andWhere('o.is_deleted = false')
        .andWhere('oi.is_deleted = false')
        .groupBy('sc.supplier_name')
        .getRawMany();

      const statsMap = new Map();
      statsResult.forEach(row => {
        statsMap.set(row.companyName, {
          totalOrders: Number(row.totalOrders || 0),
          done: Number(row.done || 0),
          pending: Number(row.pending || 0),
          totalSpend: Number(row.totalSpend || 0)
        });
      });

      items.forEach(item => {
        (item as any).orderStats = statsMap.get(item.companyName) || { totalOrders: 0, done: 0, pending: 0, totalSpend: 0 };
      });
    }

    return { data: items, total, page, limit };
  }

  async findOne(id: number) {
    const item = await this.printingHouseRepo.findOne({
      where: { id, isDeleted: false },
      relations: ["contacts", "contactPersons", "documents"],
      order: {
        documents: { createdAt: "DESC" }
      }
    });
    if (!item) throw new NotFoundException("Printing house not found");

    // Compute stats
    const orderStats = await this.getOrderStats(item.companyName);
    

    return { ...item, orderStats };
  }

  async getOrderStats(companyName: string) {
    // Uses SupplierSkuCost to map companyName -> supplierName -> supplierSku -> OrderItem -> Order
    const result = await this.dataSource.createQueryBuilder()
      .select('COUNT(DISTINCT o.id)', 'totalOrders')
      .addSelect("COUNT(DISTINCT CASE WHEN o.fulfillment_status = 'fulfilled' AND o.financial_status = 'paid' AND o.shipment_status = 'delivered' THEN o.id END)", 'done')
      .addSelect("COUNT(DISTINCT CASE WHEN NOT (o.fulfillment_status = 'fulfilled' AND o.financial_status = 'paid' AND o.shipment_status = 'delivered') AND o.status != 'Cancelled' THEN o.id END)", 'pending')
      .addSelect("COALESCE(SUM(CASE WHEN o.fulfillment_status = 'fulfilled' AND o.financial_status = 'paid' AND o.shipment_status = 'delivered' THEN oi.quantity * (sc.base_cost + sc.shipping_cost) ELSE 0 END), 0)", 'totalSpend')
      .from('orders', 'o')
      .innerJoin('order_items', 'oi', 'o.id = oi.order_id')
      .innerJoin(
        subQuery => subQuery
          .select('DISTINCT ON (supplier_sku) supplier_sku, supplier_name, base_cost, shipping_cost')
          .from('supplier_sku_costs', 'ssc')
          .orderBy('supplier_sku')
          .addOrderBy('effective_from', 'DESC'),
        'sc',
        'oi.supplier_sku = sc.supplier_sku'
      )
      .where('sc.supplier_name = :companyName', { companyName })
      .andWhere('o.is_deleted = false')
      .andWhere('oi.is_deleted = false')
      .getRawOne();

    return {
      totalOrders: Number(result?.totalOrders || 0),
      done: Number(result?.done || 0),
      pending: Number(result?.pending || 0),
      totalSpend: Number(result?.totalSpend || 0)
    };
  }

  async update(id: number, dto: UpdatePrintingHouseDto, userId: number) {
    try {
      const item = await this.printingHouseRepo.findOne({ where: { id, isDeleted: false } });
    if (!item) throw new NotFoundException("Printing house not found");

    if (dto.contacts) {
      await this.contactEntryRepo.delete({ printingHouseId: id });
    }
    if (dto.contactPersons) {
      await this.contactPersonRepo.delete({ printingHouseId: id });
    }
    if (dto.documents) {
      await this.documentLinkRepo.delete({ printingHouseId: id });
    }

      const merged = this.printingHouseRepo.merge(item, { ...dto, updatedById: userId });
      return await this.printingHouseRepo.save(merged);
    } catch (error) {
      throw error;
    }
  }

  async remove(id: number) {
    const item = await this.printingHouseRepo.findOne({ where: { id, isDeleted: false } });
    if (!item) throw new NotFoundException("Printing house not found");
    
    item.isDeleted = true;
    item.operationalStatus = "inactive";
    item.deletedAt = new Date();
    await this.printingHouseRepo.save(item);
    return { success: true };
  }

  // Document Links
  async addDocument(printingHouseId: number, dto: CreateDocumentLinkDto) {
    const doc = this.documentLinkRepo.create({ ...dto, printingHouseId });
    return this.documentLinkRepo.save(doc);
  }

  async removeDocument(docId: number) {
    await this.documentLinkRepo.delete(docId);
    return { success: true };
  }


  // Stats for Dashboard
  async getDashboardStats() {
    const qb = this.printingHouseRepo.createQueryBuilder("ph").where("ph.isDeleted = false");
    const total = await qb.getCount();
    const verified = await qb.clone().andWhere("ph.verificationStatus = 'verified'").getCount();
    const highPriority = await qb.clone().andWhere("ph.priorityLevel = 'high'").getCount();
    const pending = await qb.clone().andWhere("ph.verificationStatus = 'pending_audit'").getCount();
    const suspended = await qb.clone().andWhere("ph.operationalStatus = 'suspended'").getCount();

    return { total, verified, high_priority: highPriority, pending, suspended };
  }

  async getReportData() {
    const printingHouses = await this.printingHouseRepo.find({
      where: { isDeleted: false },
      relations: ["contacts", "contactPersons", "documents"]
    });

    const result = await this.dataSource.createQueryBuilder()
      .select('sc.supplier_name', 'companyName')
      .addSelect('COUNT(DISTINCT o.id)', 'totalOrders')
      .addSelect("COUNT(DISTINCT CASE WHEN o.fulfillment_status = 'fulfilled' AND o.financial_status = 'paid' AND o.shipment_status = 'delivered' THEN o.id END)", 'done')
      .addSelect("COUNT(DISTINCT CASE WHEN NOT (o.fulfillment_status = 'fulfilled' AND o.financial_status = 'paid' AND o.shipment_status = 'delivered') AND o.status != 'Cancelled' THEN o.id END)", 'pending')
      .addSelect("COALESCE(SUM(CASE WHEN o.fulfillment_status = 'fulfilled' AND o.financial_status = 'paid' AND o.shipment_status = 'delivered' THEN oi.quantity * (sc.base_cost + sc.shipping_cost) ELSE 0 END), 0)", 'totalSpend')
      .from('orders', 'o')
      .innerJoin('order_items', 'oi', 'o.id = oi.order_id')
      .innerJoin(
        subQuery => subQuery
          .select('DISTINCT ON (supplier_sku) supplier_sku, supplier_name, base_cost, shipping_cost')
          .from('supplier_sku_costs', 'ssc')
          .orderBy('supplier_sku')
          .addOrderBy('effective_from', 'DESC'),
        'sc',
        'oi.supplier_sku = sc.supplier_sku'
      )
      .where('o.is_deleted = false')
      .andWhere('oi.is_deleted = false')
      .groupBy('sc.supplier_name')
      .getRawMany();

    const statsMap = new Map();
    result.forEach(row => {
      statsMap.set(row.companyName, {
        totalOrders: Number(row.totalOrders || 0),
        done: Number(row.done || 0),
        pending: Number(row.pending || 0),
        totalSpend: Number(row.totalSpend || 0)
      });
    });

    return printingHouses.map(ph => ({
      ...ph,
      orderStats: statsMap.get(ph.companyName) || { totalOrders: 0, done: 0, pending: 0, totalSpend: 0 }
    }));
  }

  // Wallet Deposits
  async addWalletDeposit(printingHouseId: number, amount: number, notes: string | undefined, depositDate: string | undefined, userId: number) {
    const ph = await this.printingHouseRepo.findOne({ where: { id: printingHouseId } });
    if (!ph) throw new NotFoundException("Printing house not found");

    const deposit = this.walletDepositRepo.create({
      printingHouseId,
      amount,
      notes,
      depositDate: depositDate ? new Date(depositDate) : new Date(),
      createdById: userId
    });

    await this.walletDepositRepo.save(deposit);

    // Update wallet balance
    ph.walletBalance = Number(ph.walletBalance) + Number(amount);
    await this.printingHouseRepo.save(ph);

    return deposit;
  }

  async getWalletDeposits(printingHouseId: number) {
    return this.walletDepositRepo.find({
      where: { printingHouseId },
      relations: ["createdBy", "updatedBy"],
      order: { createdAt: "DESC" }
    });
  }

  async updateWalletDeposit(printingHouseId: number, depositId: number, dto: UpdateWalletDepositDto, userId: number) {
    const deposit = await this.walletDepositRepo.findOne({ where: { id: depositId, printingHouseId } });
    if (!deposit) throw new NotFoundException("Wallet deposit not found");

    const oldAmount = deposit.amount;

    if (dto.amount !== undefined) deposit.amount = dto.amount;
    if (dto.notes !== undefined) deposit.notes = dto.notes;
    if (dto.depositDate !== undefined) deposit.depositDate = new Date(dto.depositDate);
    
    deposit.editReason = dto.editReason;
    deposit.updatedById = userId;

    await this.walletDepositRepo.save(deposit);

    if (dto.amount !== undefined && Number(oldAmount) !== Number(dto.amount)) {
      const ph = await this.printingHouseRepo.findOne({ where: { id: printingHouseId } });
      if (ph) {
        ph.walletBalance = Number(ph.walletBalance) - Number(oldAmount) + Number(dto.amount);
        await this.printingHouseRepo.save(ph);
      }
    }

    return this.walletDepositRepo.findOne({
      where: { id: depositId },
      relations: ["createdBy", "updatedBy"]
    });
  }
}
