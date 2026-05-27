import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Department } from "./entities/department.entity";
import { User } from "./entities/user.entity";
import { PaginationDto } from "../../common/dto/pagination.dto";

@Injectable()
export class DepartmentsService {
  constructor(
    @InjectRepository(Department)
    private readonly departmentRepository: Repository<Department>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async findAll(query: PaginationDto = {}): Promise<{ data: Department[]; total: number; page: number; limit: number; totalPages: number }> {
    const { page = 1, limit = 1000, search } = query;
    const skip = (page - 1) * limit;

    const qb = this.departmentRepository.createQueryBuilder("department")
      .where("department.isDeleted = :isDeleted", { isDeleted: false })
      .orderBy("department.name", "ASC");

    if (search) {
      qb.andWhere("department.name ILIKE :search", { search: `%${search}%` });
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

  async findEmployeesByDepartment(departmentId: number): Promise<User[]> {
    const department = await this.departmentRepository.findOne({
      where: { id: departmentId, isDeleted: false },
    });
    if (!department) {
      throw new NotFoundException(`Department with ID ${departmentId} not found`);
    }

    return this.userRepository.find({
      where: { department: department.name, isDeleted: false },
      select: ["id", "username", "fullName", "email", "avatarUrl", "position", "role"],
      order: { fullName: "ASC" },
    });
  }
}
