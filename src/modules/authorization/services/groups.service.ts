import {
  Injectable,
  NotFoundException,
  ConflictException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { In, Repository } from "typeorm";
import { Group } from "../entities/group.entity";
import { GroupRole } from "../entities/group-role.entity";
import { Role } from "../entities/role.entity";
import { User } from "../../users/entities/user.entity";
import { CreateGroupDto } from "../dto/create-group.dto";
import { UpdateGroupDto } from "../dto/update-group.dto";
import { PaginationDto } from "../../../common/dto/pagination.dto";

@Injectable()
export class GroupsService {
  constructor(
    @InjectRepository(Group)
    private readonly groupRepository: Repository<Group>,
    @InjectRepository(Role)
    private readonly roleRepository: Repository<Role>,
    @InjectRepository(GroupRole)
    private readonly groupRoleRepository: Repository<GroupRole>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) { }

  async create(dto: CreateGroupDto): Promise<Group> {
    const existing = await this.groupRepository.findOne({ where: { name: dto.name } });
    if (existing) {
      throw new ConflictException(`Group with name "${dto.name}" already exists`);
    }

    const group = this.groupRepository.create({
      name: dto.name,
      description: dto.description ?? null,
    });

    if (dto.userIds && dto.userIds.length > 0) {
      const users = await this.userRepository.findBy({ id: In(dto.userIds) });
      group.users = users;
    }

    return this.groupRepository.save(group);
  }

  async findAll(paginationDto: PaginationDto, user?: any) {
    const { page = 1, limit = 20, search } = paginationDto;

    const qb = this.groupRepository
      .createQueryBuilder("group")
      .leftJoinAndSelect("group.groupRoles", "groupRoles")
      .leftJoinAndSelect("groupRoles.role", "role")
      .leftJoinAndSelect("group.users", "users")
      .leftJoinAndSelect("users.supervisor", "user_supervisor")
      .orderBy("group.createdAt", "DESC");

    if (user && user.role === 'Employee') {
      qb.innerJoin("group.users", "filterUser", "filterUser.id = :userId", { userId: user.id });
    }

    if (search) {
      qb.andWhere("(group.name ILIKE :search OR group.description ILIKE :search)", {
        search: `%${search}%`,
      });
    }

    const [data, total] = await qb
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async findOne(id: number): Promise<Group> {
    const group = await this.groupRepository.findOne({
      where: { id },
      relations: ["groupRoles", "groupRoles.role", "groupRoles.role.permissions", "users", "users.supervisor"],
    });
    if (!group) {
      throw new NotFoundException(`Group #${id} not found`);
    }
    return group;
  }

  async update(id: number, dto: UpdateGroupDto): Promise<Group> {
    const group = await this.findOne(id);

    if (dto.name && dto.name !== group.name) {
      const conflict = await this.groupRepository.findOne({ where: { name: dto.name } });
      if (conflict) {
        throw new ConflictException(`Group with name "${dto.name}" already exists`);
      }
    }

    if (dto.name !== undefined) group.name = dto.name;
    if (dto.description !== undefined) group.description = dto.description ?? null;

    if (dto.userIds !== undefined) {
      if (dto.userIds.length > 0) {
        group.users = await this.userRepository.findBy({ id: In(dto.userIds) });
      } else {
        group.users = [];
      }
    }

    await this.groupRepository.save(group);
    return this.findOne(id); // NotFoundException is handled inside findOne
  }

  async remove(id: number): Promise<void> {
    const group = await this.findOne(id);
    await this.groupRepository.remove(group);
  }

  async updateRolesForGroup(groupId: number, roleIds: number[], assignedById: number | null): Promise<Group> {
    await this.findOne(groupId);

    const uniqueRoleIds = Array.from(new Set(roleIds ?? []));
    if (uniqueRoleIds.length > 0) {
      const existingRoles = await this.roleRepository.findBy({ id: In(uniqueRoleIds) });
      if (existingRoles.length !== uniqueRoleIds.length) {
        throw new NotFoundException("One or more roles were not found");
      }
    }

    const currentGroupRoles = await this.groupRoleRepository.find({
      where: { groupId },
      select: ["roleId"],
    });
    const currentRoleIds = currentGroupRoles.map((groupRole) => groupRole.roleId);
    const roleIdsToRemove = currentRoleIds.filter((roleId) => !uniqueRoleIds.includes(roleId));
    const roleIdsToAdd = uniqueRoleIds.filter((roleId) => !currentRoleIds.includes(roleId));

    for (const roleId of roleIdsToRemove) {
      await this.groupRoleRepository.delete({ groupId, roleId });
    }

    for (const roleId of roleIdsToAdd) {
      await this.groupRoleRepository.save(
        this.groupRoleRepository.create({
          groupId,
          roleId,
          assignedById,
        }),
      );
    }

    return this.findOne(groupId);
  }

}
