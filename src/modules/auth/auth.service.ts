import { Injectable, UnauthorizedException, NotFoundException } from "@nestjs/common";
import { UsersService } from "../users/users.service";
import { User } from "../users/entities/user.entity";
import * as bcrypt from "bcrypt";
import { DataSource } from "typeorm";
import { Employee, EmployeeStatus } from "../employees/entities/employee.entity";

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly dataSource: DataSource,
  ) {}

  async validateUser(username: string, pass: string): Promise<User | null> {
    const user = await this.usersService.findByUsername(username);
    if (!user) return null;

    if (!(await bcrypt.compare(pass, user.passwordHash))) {
      return null;
    }

    if (user.isActive === false) {
      throw new UnauthorizedException("Your account has been disabled.");
    }

    if (!user.isSuperAdmin) {
      const employee = await this.dataSource.getRepository(Employee).findOne({
        where: { userId: user.id }
      });
      if (!employee) throw new NotFoundException(`Employee #${user.id} not found`);

      if (employee.status !== EmployeeStatus.ACTIVE && employee.status !== EmployeeStatus.PROBATION) {
        throw new UnauthorizedException("Your account is currently suspended due to your employment status.");
      }
    }

    return user;
  }
}
