import {
  Injectable,
  NotFoundException,
  ConflictException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Platform } from "./entities/platform.entity";
import { CreatePlatformDto } from "./dto/create-platform.dto";
import { UpdatePlatformDto } from "./dto/update-platform.dto";
import { PaginationDto } from "../../common/dto/pagination.dto";

@Injectable()
export class PlatformsService {
  constructor(
    @InjectRepository(Platform)
    private readonly platformRepository: Repository<Platform>,
  ) {}

  async create(createPlatformDto: CreatePlatformDto): Promise<Platform> {
    const existing = await this.platformRepository.findOne({
      where: { platformName: createPlatformDto.platformName },
    });
    if (existing) {
      throw new ConflictException("Platform already exists");
    }
    const platform = this.platformRepository.create(createPlatformDto);
    return this.platformRepository.save(platform);
  }

  async findAll(paginationDto: PaginationDto) {
    const { page = 1, limit = 20, search } = paginationDto;

    const query = this.platformRepository
      .createQueryBuilder("platform")
      .where("platform.isDeleted = :isDeleted", { isDeleted: false });

    if (search) {
      query.andWhere("platform.platformName ILIKE :search", {
        search: `%${search}%`,
      });
    }

    const [platforms, total] = await query
      .skip((page - 1) * limit)
      .take(limit)
      .orderBy("platform.id", "ASC")
      .getManyAndCount();

    return {
      data: platforms,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOneOrFail(id: number): Promise<Platform> {
    const platform = await this.platformRepository.findOne({
      where: { id, isDeleted: false },
    });
    if (!platform) {
      throw new NotFoundException(`Platform with ID ${id} not found`);
    }
    return platform;
  }

  async update(
    id: number,
    updatePlatformDto: UpdatePlatformDto,
  ): Promise<Platform> {
    const platform = await this.findOneOrFail(id);
    Object.assign(platform, updatePlatformDto);
    return this.platformRepository.save(platform);
  }

  async remove(id: number): Promise<void> {
    const platform = await this.findOneOrFail(id);
    platform.isDeleted = true;
    platform.deletedAt = new Date();
    await this.platformRepository.save(platform);
  }
}
