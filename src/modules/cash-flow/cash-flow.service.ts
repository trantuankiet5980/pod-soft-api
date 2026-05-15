import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { CashFlowTransaction } from "./entities/cash-flow-transaction.entity";
import { CreateCashFlowTransactionDto } from "./dto/request/create-cash-flow-transaction.dto";
import { UpdateCashFlowTransactionDto } from "./dto/request/update-cash-flow-transaction.dto";
import { CashFlowFilterDto } from "./dto/request/cash-flow-filter.dto";

@Injectable()
export class CashFlowService {
  constructor(
    @InjectRepository(CashFlowTransaction)
    private readonly cashFlowRepository: Repository<CashFlowTransaction>,
  ) {}

  async create(
    createCashFlowDto: CreateCashFlowTransactionDto,
  ): Promise<CashFlowTransaction> {
    const cashFlow = this.cashFlowRepository.create(createCashFlowDto);
    return this.cashFlowRepository.save(cashFlow);
  }

  async findAll(filterDto: CashFlowFilterDto) {
    const {
      page = 1,
      limit = 20,
      status,
      platformId,
      accountId,
      dateFrom,
      dateTo,
      holdType,
      search,
    } = filterDto;

    const query = this.cashFlowRepository
      .createQueryBuilder("cf")
      .leftJoinAndSelect("cf.platform", "platform")
      .leftJoinAndSelect("cf.destinationAccount", "account")
      .where("cf.isDeleted = :isDeleted", { isDeleted: false });

    if (status) query.andWhere("cf.currentStatus = :status", { status });
    if (platformId)
      query.andWhere("cf.platformId = :platformId", { platformId });
    if (accountId)
      query.andWhere("cf.destinationAccountId = :accountId", { accountId });
    if (holdType) query.andWhere("cf.holdType = :holdType", { holdType });
    if (search)
      query.andWhere("cf.txnCode ILIKE :search", { search: `%${search}%` });
    if (dateFrom) query.andWhere("cf.createdAt >= :dateFrom", { dateFrom });
    if (dateTo) query.andWhere("cf.createdAt <= :dateTo", { dateTo });

    const [cashFlows, total] = await query
      .skip((page - 1) * limit)
      .take(limit)
      .orderBy("cf.createdAt", "DESC")
      .getManyAndCount();

    return {
      data: cashFlows,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOneOrFail(id: number): Promise<CashFlowTransaction> {
    const cashFlow = await this.cashFlowRepository.findOne({
      where: { id, isDeleted: false },
      relations: ["platform", "destinationAccount"],
    });
    if (!cashFlow) {
      throw new NotFoundException(`CashFlow with ID ${id} not found`);
    }
    return cashFlow;
  }

  async update(
    id: number,
    updateCashFlowDto: UpdateCashFlowTransactionDto,
  ): Promise<CashFlowTransaction> {
    const cashFlow = await this.findOneOrFail(id);
    Object.assign(cashFlow, updateCashFlowDto);
    return this.cashFlowRepository.save(cashFlow);
  }

  async updateStatus(id: number, status: string): Promise<CashFlowTransaction> {
    const cashFlow = await this.findOneOrFail(id);
    cashFlow.currentStatus = status;
    // Auto update arrivedAt if status is arrived
    if (status === "arrived" && !cashFlow.arrivedAt) {
      cashFlow.arrivedAt = new Date();
    }
    // Auto update releasedAt if status is released
    if (status === "released" && !cashFlow.releasedAt) {
      cashFlow.releasedAt = new Date();
    }
    return this.cashFlowRepository.save(cashFlow);
  }

  async remove(id: number): Promise<void> {
    const cashFlow = await this.findOneOrFail(id);
    cashFlow.isDeleted = true;
    cashFlow.deletedAt = new Date();
    await this.cashFlowRepository.save(cashFlow);
  }
}
