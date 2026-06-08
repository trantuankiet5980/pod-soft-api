import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Position } from "./entities/position.entity";
import { CreatePositionDto } from "./dto/create-position.dto";
import { UpdatePositionDto } from "./dto/update-position.dto";
import { PaginationDto } from "../../common/dto/pagination.dto";

@Injectable()
export class PositionsService {
  constructor(
    @InjectRepository(Position)
    private readonly positionRepository: Repository<Position>,
  ) {}

  async findAll(
    query: PaginationDto & { departmentId?: number } = {}
  ): Promise<{ data: Position[]; total: number; page: number; limit: number; totalPages: number }> {
    const { page = 1, limit = 1000, search, departmentId } = query;
    const skip = (page - 1) * limit;

    const qb = this.positionRepository.createQueryBuilder("position")
      .leftJoinAndSelect("position.department", "department")
      .where("position.isDeleted = :isDeleted", { isDeleted: false })
      .orderBy("position.createdAt", "DESC");

    if (search) {
      qb.andWhere("position.name ILIKE :search OR position.code ILIKE :search", { search: `%${search}%` });
    }

    if (departmentId) {
      qb.andWhere("position.departmentId = :departmentId", { departmentId });
    }

    const [data, total] = await qb.skip(skip).take(limit).getManyAndCount();

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    };
  }

  async create(createPositionDto: CreatePositionDto): Promise<Position> {
    const newPosition = this.positionRepository.create(createPositionDto);
    return this.positionRepository.save(newPosition);
  }

  async findOne(id: number): Promise<Position> {
    const position = await this.positionRepository.findOne({
      where: { id, isDeleted: false },
      relations: ["department"]
    });
    if (!position) {
      throw new NotFoundException(`Position with ID ${id} not found`);
    }
    return position;
  }

  async update(id: number, updatePositionDto: UpdatePositionDto): Promise<Position> {
    const position = await this.findOne(id);
    Object.assign(position, updatePositionDto);
    return this.positionRepository.save(position);
  }

  async remove(id: number): Promise<void> {
    const position = await this.findOne(id);
    position.isDeleted = true;
    await this.positionRepository.save(position);
    await this.positionRepository.softDelete(id);
  }
}
