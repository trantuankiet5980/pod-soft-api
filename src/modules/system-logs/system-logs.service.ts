import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { SystemLog } from "./entities/system-log.entity";

@Injectable()
export class SystemLogsService {
  constructor(
    @InjectRepository(SystemLog)
    private readonly systemLogRepository: Repository<SystemLog>,
  ) {}

  async findAll() {
    return this.systemLogRepository.find({
      relations: ["user"],
      order: {
        createdAt: "DESC",
      },
      take: 1000,
    });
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
