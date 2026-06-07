import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { SystemLog } from "./entities/system-log.entity";
import { PaginationDto } from "../../common/dto/pagination.dto";

export interface SystemLogDetails {
  ipAddress?: string | null;
  userAgent?: string | null;
  entity?: string | null;
  entityId?: string | number | null;
  oldData?: Record<string, unknown> | null;
  newData?: Record<string, unknown> | null;
  metadata?: Record<string, unknown> | null;
}

@Injectable()
export class SystemLogsService {
  constructor(
    @InjectRepository(SystemLog)
    private readonly systemLogRepository: Repository<SystemLog>,
  ) {}

  async findAll(paginationDto: PaginationDto) {
    const { page = 1, limit = 20, search, module, feature } = paginationDto;
    const query = this.systemLogRepository
      .createQueryBuilder("log")
      .leftJoinAndSelect("log.user", "user");

    if (module) {
      query.andWhere("log.module = :module", { module });
    }

    if (feature) {
      query.andWhere("log.feature = :feature", { feature });
    }

    if (search) {
      query.andWhere(
        "(log.module ILIKE :search OR log.feature ILIKE :search OR log.action ILIKE :search OR log.entity ILIKE :search OR log.entityId ILIKE :search OR user.fullName ILIKE :search OR user.username ILIKE :search)",
        { search: `%${search}%` },
      );
    }

    const [logs, total] = await query
      .orderBy("log.createdAt", "DESC")
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      data: logs,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async createLog(
    userId: number | null,
    module: string,
    feature: string,
    action: string,
    details?: SystemLogDetails,
  ) {
    const log = this.systemLogRepository.create({
      userId,
      module,
      feature,
      action,
      entity: details?.entity ?? null,
      entityId: details?.entityId == null ? null : String(details.entityId),
      oldData: details?.oldData ?? null,
      newData: details?.newData ?? null,
      metadata: details?.metadata ?? null,
      ipAddress: details?.ipAddress ?? null,
      userAgent: details?.userAgent ?? null,
    });
    return this.systemLogRepository.save(log);
  }

  async findLatestByFeature(feature: string, limit = 100) {
    return this.systemLogRepository.find({
      where: { feature },
      order: { createdAt: "DESC" },
      take: Math.min(Math.max(limit, 1), 500),
      relations: ["user"],
    });
  }

  async findByUserId(userId: number, limit = 100) {
    return this.systemLogRepository.find({
      where: { userId },
      order: { createdAt: "DESC" },
      take: Math.min(Math.max(limit, 1), 500),
      relations: ["user"],
    });
  }
}
