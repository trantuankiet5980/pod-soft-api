import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { SystemConfig } from "../entities/system-config.entity";

@Injectable()
export class SystemConfigService {
  private readonly cache = new Map<string, { value: string; expiresAt: number }>();

  constructor(
    @InjectRepository(SystemConfig)
    private readonly systemConfigRepository: Repository<SystemConfig>,
  ) {}

  async get(key: string, fallback: string): Promise<string> {
    const cached = this.cache.get(key);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.value;
    }

    const config = await this.systemConfigRepository.findOne({ where: { key } });
    const value = config?.value ?? fallback;
    this.cache.set(key, { value, expiresAt: Date.now() + 30_000 });
    return value;
  }

  async set(key: string, value: string, description?: string): Promise<SystemConfig> {
    let config = await this.systemConfigRepository.findOne({ where: { key } });
    if (!config) {
      config = this.systemConfigRepository.create({
        key,
        value,
        description: description ?? null,
      });
    } else {
      config.value = value;
      if (description !== undefined) {
        config.description = description;
      }
    }

    const saved = await this.systemConfigRepository.save(config);
    this.cache.delete(key);
    return saved;
  }

  invalidate(key?: string) {
    if (key) {
      this.cache.delete(key);
      return;
    }
    this.cache.clear();
  }
}
