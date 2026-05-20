import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { ImportHistory } from "./entities/import-history.entity";
import { PaginationDto } from "../../common/dto/pagination.dto";

@Injectable()
export class ImportHistoryService {
  constructor(
    @InjectRepository(ImportHistory)
    private readonly importHistoryRepository: Repository<ImportHistory>,
  ) {}

  async findAll(paginationDto: PaginationDto) {
    const { page = 1, limit = 20, search } = paginationDto;

    const query = this.importHistoryRepository
      .createQueryBuilder("ih")
      .where("ih.isDeleted = :isDeleted", { isDeleted: false });

    if (search) {
      query.andWhere("ih.fileName ILIKE :search", { search: `%${search}%` });
    }

    const [history, total] = await query
      .skip((page - 1) * limit)
      .take(limit)
      .orderBy("ih.uploadDate", "DESC")
      .getManyAndCount();

    return {
      data: history,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }
}
