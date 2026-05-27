import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Department } from "./entities/department.entity";
import { User } from "./entities/user.entity";

@Injectable()
export class DepartmentsService {
  constructor(
    @InjectRepository(Department)
    private readonly departmentRepository: Repository<Department>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async findAll(): Promise<Department[]> {
    return this.departmentRepository.find({
      where: { isDeleted: false },
      order: { name: "ASC" },
    });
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
