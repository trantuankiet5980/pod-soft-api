import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { SystemLog } from "./entities/system-log.entity";
import { PaginationDto } from "../../common/dto/pagination.dto";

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
        "(log.module ILIKE :search OR log.feature ILIKE :search OR log.action ILIKE :search OR user.fullName ILIKE :search OR user.username ILIKE :search)",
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
    userId: number,
    module: string,
    feature: string,
    action: string,
    requestMeta?: { ipAddress?: string | null; userAgent?: string | null },
  ) {
    const log = this.systemLogRepository.create({
      userId,
      module,
      feature,
      action,
      ipAddress: requestMeta?.ipAddress ?? null,
      userAgent: requestMeta?.userAgent ?? null,
    });
    return this.systemLogRepository.save(log);
  }
}
