import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { AssetSubcategory } from "./entities/asset-subcategory.entity";
import { CreateSubcategoryDto } from "./dto/create-subcategory.dto";
import { UpdateSubcategoryDto } from "./dto/update-subcategory.dto";

@Injectable()
export class SubcategoriesService {
  constructor(
    @InjectRepository(AssetSubcategory)
    private readonly repo: Repository<AssetSubcategory>,
  ) {}

  async findAll(type?: string): Promise<AssetSubcategory[]> {
    const qb = this.repo.createQueryBuilder("sub")
      .where("sub.isDeleted = :isDeleted", { isDeleted: false })
      .orderBy("sub.type", "ASC")
      .addOrderBy("sub.name", "ASC");

    if (type) {
      qb.andWhere("sub.type = :type", { type });
    }

    return qb.getMany();
  }

  async findOne(id: number): Promise<AssetSubcategory> {
    const sub = await this.repo.findOne({ where: { id, isDeleted: false } });
    if (!sub) throw new NotFoundException(`Subcategory #${id} not found`);
    return sub;
  }

  async create(dto: CreateSubcategoryDto): Promise<AssetSubcategory> {
    const sub = this.repo.create(dto);
    return this.repo.save(sub);
  }

  async update(id: number, dto: UpdateSubcategoryDto): Promise<AssetSubcategory> {
    const sub = await this.findOne(id);
    Object.assign(sub, dto);
    return this.repo.save(sub);
  }

  async remove(id: number): Promise<void> {
    const sub = await this.findOne(id);
    sub.isDeleted = true;
    await this.repo.save(sub);
    await this.repo.softDelete(id);
  }
}
