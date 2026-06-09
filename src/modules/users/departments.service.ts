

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
  ) { }

  async findAll(options: PaginationDto = {}, user?: any): Promise<{ data: Department[]; total: number; page: number; limit: number; totalPages: number }> {
    const { page = 1, limit = 1000, search } = options;
    const skip = (page - 1) * limit;

    const qb = this.departmentRepository.createQueryBuilder("department")
      .where("department.isDeleted = :isDeleted", { isDeleted: false })
      .orderBy("department.name", "ASC");

    if (user && user.role === 'Employee') {
      const employeeRow = await this.departmentRepository.manager
        .createQueryBuilder()
        .select('department_id', 'departmentId')
        .from('employees', 'employees')
        .where('user_id = :userId', { userId: user.id })
        .andWhere('is_deleted = false')
        .limit(1)
        .getRawOne();
      const dbUser = await this.userRepository.findOne({ where: { id: user.id } });
      if (!dbUser) throw new NotFoundException(`User #${user.id} not found`);
      const departmentId = employeeRow?.departmentId || dbUser?.departmentId;

      if (departmentId) {
        qb.andWhere("department.id = :departmentId", { departmentId });
      } else {
        // Employee with no department cannot see any department
        qb.andWhere("1=0");
      }
    }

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

  async create(createDepartmentDto: import('./dto/create-department.dto').CreateDepartmentDto): Promise<Department> {
    const newDept = this.departmentRepository.create(createDepartmentDto);
    return this.departmentRepository.save(newDept);
  }

  async findOne(id: number): Promise<Department> {
    const department = await this.departmentRepository.findOne({
      where: { id, isDeleted: false },
    });
    if (!department) {
      throw new NotFoundException(`Department with ID ${id} not found`);
    }
    return department;
  }

  async update(id: number, updateDepartmentDto: import('./dto/update-department.dto').UpdateDepartmentDto): Promise<Department> {
    const department = await this.findOne(id);
    Object.assign(department, updateDepartmentDto);
    return this.departmentRepository.save(department);
  }

  async remove(id: number): Promise<void> {
    const department = await this.findOne(id);
    department.isDeleted = true;
    await this.departmentRepository.save(department);
    await this.departmentRepository.softDelete(id);
  }

  async findEmployeesByDepartment(departmentId: number): Promise<User[]> {
    const department = await this.departmentRepository.findOne({
      where: { id: departmentId, isDeleted: false },
    });
    if (!department) {
      throw new NotFoundException(`Department with ID ${departmentId} not found`);
    }

    return this.userRepository.find({
      where: { departmentId: departmentId, isDeleted: false },
      select: ["id", "username", "fullName", "email", "avatarUrl", "position"],
      order: { fullName: "ASC" },
    });
  }
}
