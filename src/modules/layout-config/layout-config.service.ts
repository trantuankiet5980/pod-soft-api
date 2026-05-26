import { BadRequestException, Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { SaveLayoutDto } from "./dto/save-layout.dto";
import {
  LayoutComponentConfig,
  UserLayoutConfig,
} from "./entities/user-layout-config.entity";
import { UserLayoutHistory } from "./entities/user-layout-history.entity";

@Injectable()
export class LayoutConfigService {
  constructor(
    @InjectRepository(UserLayoutConfig)
    private readonly layoutConfigRepository: Repository<UserLayoutConfig>,
    @InjectRepository(UserLayoutHistory)
    private readonly layoutHistoryRepository: Repository<UserLayoutHistory>,
  ) {}

  async getConfig(
    userId: number,
    screenKey: string,
    scopeKey = "default",
  ): Promise<LayoutComponentConfig[]> {
    const normalized = this.normalizeKeys(screenKey, scopeKey);
    const saved = await this.layoutConfigRepository.findOne({
      where: {
        userId,
        screenKey: normalized.screenKey,
        scopeKey: normalized.scopeKey,
        isDeleted: false,
      },
    });

    return saved?.layout ?? [];
  }

  async save(
    userId: number,
    dto: SaveLayoutDto,
  ): Promise<LayoutComponentConfig[]> {
    const normalized = this.normalizeKeys(dto.screenKey, dto.scopeKey);
    const layout = dto.layout.map((item, index) => ({
      id: item.id,
      visible: item.visible,
      order: item.order ?? index,
      ...(item.config ? { config: item.config } : {}),
    }));

    let saved = await this.layoutConfigRepository.findOne({
      where: {
        userId,
        screenKey: normalized.screenKey,
        scopeKey: normalized.scopeKey,
        isDeleted: false,
      },
    });

    await this.layoutHistoryRepository.save(
      this.layoutHistoryRepository.create({
        userId,
        screenKey: normalized.screenKey,
        scopeKey: normalized.scopeKey,
        layoutSnapshot: layout,
        changedBy: "user",
      }),
    );

    if (!saved) {
      saved = this.layoutConfigRepository.create({
        userId,
        screenKey: normalized.screenKey,
        scopeKey: normalized.scopeKey,
        layout,
        meta: dto.meta ?? null,
      });
    } else {
      saved.layout = layout;
      saved.version += 1;
      if (dto.meta !== undefined) {
        saved.meta = dto.meta;
      }
    }

    const result = await this.layoutConfigRepository.save(saved);
    return result.layout;
  }

  async reset(
    userId: number,
    screenKey: string,
    scopeKey = "default",
  ): Promise<LayoutComponentConfig[]> {
    const normalized = this.normalizeKeys(screenKey, scopeKey);
    const saved = await this.layoutConfigRepository.findOne({
      where: {
        userId,
        screenKey: normalized.screenKey,
        scopeKey: normalized.scopeKey,
        isDeleted: false,
      },
    });

    if (!saved) return [];

    await this.layoutHistoryRepository.save(
      this.layoutHistoryRepository.create({
        userId,
        screenKey: normalized.screenKey,
        scopeKey: normalized.scopeKey,
        layoutSnapshot: saved.layout,
        changedBy: "reset",
      }),
    );
    saved.isDeleted = true;
    saved.deletedAt = new Date();
    await this.layoutConfigRepository.save(saved);

    return [];
  }

  private normalizeKeys(screenKey: string, scopeKey = "default") {
    const normalizedScreen = screenKey?.trim();
    const normalizedScope = scopeKey?.trim() || "default";

    if (!normalizedScreen) {
      throw new BadRequestException("screenKey is required");
    }

    return {
      screenKey: normalizedScreen,
      scopeKey: normalizedScope,
    };
  }
}
