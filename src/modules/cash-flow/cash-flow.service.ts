import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { CashFlowStatus } from "./entities/cash-flow-status.entity";
import { CreateCashFlowDto } from "./dto/create-cash-flow.dto";
import { UpdateCashFlowDto } from "./dto/update-cash-flow.dto";
import { CashFlowFilterDto } from "./dto/cash-flow-filter.dto";

@Injectable()
export class CashFlowService {
  constructor(
    @InjectRepository(CashFlowStatus)
    private readonly cashFlowRepository: Repository<CashFlowStatus>,
  ) {}

  async create(createCashFlowDto: CreateCashFlowDto): Promise<CashFlowStatus> {
    const cashFlow = this.cashFlowRepository.create(createCashFlowDto);
    return this.cashFlowRepository.save(cashFlow);
  }

  async findAll(filterDto: CashFlowFilterDto) {
    const { page = 1, limit = 20, status, platformId, accountId } = filterDto;

    const query = this.cashFlowRepository
      .createQueryBuilder("cf")
      .where("cf.isDeleted = :isDeleted", { isDeleted: false });

    if (status) query.andWhere("cf.currentStatus = :status", { status });
    if (platformId)
      query.andWhere("cf.platformId = :platformId", { platformId });
    if (accountId)
      query.andWhere("cf.destinationAccountId = :accountId", { accountId });

    const [cashFlows, total] = await query
      .skip((page - 1) * limit)
      .take(limit)
      .orderBy("cf.updatedAt", "DESC")
      .getManyAndCount();

    return {
      data: cashFlows,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOneOrFail(id: number): Promise<CashFlowStatus> {
    const cashFlow = await this.cashFlowRepository.findOne({
      where: { id, isDeleted: false },
    });
    if (!cashFlow) {
      throw new NotFoundException(`CashFlow with ID ${id} not found`);
    }
    return cashFlow;
  }

  async update(
    id: number,
    updateCashFlowDto: UpdateCashFlowDto,
  ): Promise<CashFlowStatus> {
    const cashFlow = await this.findOneOrFail(id);
    Object.assign(cashFlow, updateCashFlowDto);
    return this.cashFlowRepository.save(cashFlow);
  }

  async updateStatus(id: number, status: string): Promise<CashFlowStatus> {
    const cashFlow = await this.findOneOrFail(id);
    cashFlow.currentStatus = status;
    return this.cashFlowRepository.save(cashFlow);
  }

  async remove(id: number): Promise<void> {
    const cashFlow = await this.findOneOrFail(id);
    cashFlow.isDeleted = true;
    cashFlow.deletedAt = new Date();
    await this.cashFlowRepository.save(cashFlow);
  }
}
