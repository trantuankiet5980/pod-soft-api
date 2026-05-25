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
    const { page = 1, limit = 20 } = paginationDto;
    const [logs, total] = await this.systemLogRepository.findAndCount({
      relations: ["user"],
      order: {
        createdAt: "DESC",
      },
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      data: logs,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async createLog(userId: number, module: string, feature: string, action: string) {
    const log = this.systemLogRepository.create({
      userId,
      module,
      feature,
      action,
    });
    return this.systemLogRepository.save(log);
  }
}
