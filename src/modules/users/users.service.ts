import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { User } from "./entities/user.entity";
import { UserRole as UserRoleEntity } from "../authorization/entities/user-role.entity";
import { ActivityLog } from "./entities/activity-log.entity";
import { Permission } from "../authorization/entities/permission.entity";
import { UserNavPreference } from "./entities/user-nav-preference.entity";
import { STAFF_ROLE_ID } from "../../common/constants/roles.constant";
import { CreateUserDto } from "./dto/create-user.dto";
import { UpdateUserDto } from "./dto/update-user.dto";
import { PaginationDto } from "../../common/dto/pagination.dto";
import { ChangePasswordDto } from "./dto/change-password.dto";
import * as bcrypt from "bcrypt";

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(ActivityLog)
    private readonly activityLogRepository: Repository<ActivityLog>,
    @InjectRepository(UserNavPreference)
    private readonly navPreferenceRepository: Repository<UserNavPreference>,
  ) {}

  async create(createUserDto: CreateUserDto): Promise<User> {
    const existing = await this.userRepository.findOne({
      where: { username: createUserDto.username },
    });
    if (existing) {
      throw new ConflictException("Username already exists");
    }

    if (createUserDto.email) {
      const emailTaken = await this.userRepository.findOne({
        where: { email: createUserDto.email },
      });
      if (emailTaken) {
        throw new ConflictException("Email already exists");
      }
    }

    const hashedPassword = await bcrypt.hash(createUserDto.passwordHash, 12);
    const user = this.userRepository.create({
      ...createUserDto,
      passwordHash: hashedPassword,
    });
    const savedUser = await this.userRepository.save(user);
    await this.userRepository.manager.insert(UserRoleEntity, { userId: savedUser.id, roleId: STAFF_ROLE_ID });
    return savedUser;
  }

  async findAll(paginationDto: PaginationDto) {
    const { page = 1, limit = 20, search } = paginationDto;
    const query = this.userRepository
      .createQueryBuilder("user")
      .where("user.isDeleted = :isDeleted", { isDeleted: false });

    if (search) {
      query.andWhere(
        "(user.username ILIKE :search OR user.fullName ILIKE :search OR user.email ILIKE :search)",
        { search: `%${search}%` },
      );
    }

    const [users, total] = await query
      .leftJoinAndSelect("user.userRoles", "userRoles")
      .leftJoinAndSelect("userRoles.role", "role")
      .leftJoinAndSelect("user.groups", "groups")
      .leftJoinAndSelect("groups.groupRoles", "groupRoles")
      .leftJoinAndSelect("groupRoles.role", "groupRole")
      .leftJoinAndSelect("user.departmentObj", "departmentObj")
      .skip((page - 1) * limit)
      .take(limit)
      .orderBy("user.createdAt", "DESC")
      .getManyAndCount();

    return {
      data: users,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOneOrFail(id: number): Promise<User> {
    const user = await this.userRepository.findOne({
      where: { id, isDeleted: false },
      relations: ['userRoles', 'userRoles.role', 'groups', 'groups.groupRoles', 'groups.groupRoles.role', 'departmentObj'],
    });
    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }
    return user;
  }

  async findByUsername(username: string): Promise<User | null> {
    return this.userRepository.findOne({
      where: { username, isDeleted: false },
      select: [
        "id",
        "username",
        "passwordHash",
        "fullName",
        "email",
        "avatarUrl",
        "isSuperAdmin",
        "isActive",
      ],
    });
  }

  async update(id: number, updateUserDto: UpdateUserDto): Promise<User> {
    const user = await this.findOneOrFail(id);
    if (updateUserDto.passwordHash) {
      updateUserDto.passwordHash = await bcrypt.hash(
        updateUserDto.passwordHash,
        12,
      );
    }
    Object.assign(user, updateUserDto);
    return this.userRepository.save(user);
  }

  async remove(id: number): Promise<void> {
    const user = await this.findOneOrFail(id);
    user.isDeleted = true;
    user.deletedAt = new Date();
    await this.userRepository.save(user);
  }

  async changePassword(userId: number, dto: ChangePasswordDto): Promise<void> {
    const user = await this.userRepository.findOne({
      where: { id: userId, isDeleted: false },
      select: ["id", "passwordHash", "username"],
    });
    if (!user) throw new NotFoundException("User not found");

    const isMatch = await bcrypt.compare(dto.currentPassword, user.passwordHash);
    if (!isMatch) {
      throw new BadRequestException("Incorrect current password");
    }

    const newHash = await bcrypt.hash(dto.newPassword, 12);
    await this.userRepository.update(userId, { passwordHash: newHash });
    await this.createActivityLog(userId, `Changed password`);
  }

  async getActivityLogs(id: number) {
    await this.findOneOrFail(id);
    return this.activityLogRepository.find({
      where: { userId: id },
      order: { createdAt: "DESC" },
    });
  }

  async createActivityLog(
    userId: number,
    actionText: string,
  ): Promise<ActivityLog> {
    const log = this.activityLogRepository.create({ userId, actionText });
    return this.activityLogRepository.save(log);
  }

  async getUserPermissions(userId: number): Promise<Permission[]> {
    return this.userRepository.manager
      .createQueryBuilder(Permission, "p")
      .innerJoin("role_permissions", "rp", "rp.permission_id = p.id")
      .innerJoin("roles", "r", "r.id = rp.role_id")
      .leftJoin("user_roles", "ur", "ur.role_id = r.id AND ur.user_id = :userId", { userId })
      .leftJoin("group_roles", "gr", "gr.role_id = r.id")
      .leftJoin("user_groups", "ug", "ug.group_id = gr.group_id AND ug.user_id = :userId", { userId })
      .where("ur.user_id IS NOT NULL OR ug.user_id IS NOT NULL")
      .getMany();
  }
  
  async getNavPreference(userId: number): Promise<{ manager: string[]; employee: string[]; subItems?: Record<string, string[]> }> {
    await this.findOneOrFail(userId);
    const pref = await this.navPreferenceRepository.findOne({
      where: { userId },
    });
    return pref ? pref.navOrder : { manager: [], employee: [] };
  }

  async updateNavPreference(userId: number, navOrder: { manager: string[]; employee: string[]; subItems?: Record<string, string[]> }): Promise<void> {
    await this.findOneOrFail(userId);
    let pref = await this.navPreferenceRepository.findOne({
      where: { userId },
    });

    if (pref) {
      pref.navOrder = navOrder;
    } else {
      pref = this.navPreferenceRepository.create({ userId, navOrder });
    }

    await this.navPreferenceRepository.save(pref);
  }
}
