import {
  Injectable,
  NotFoundException,
  ConflictException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { In, Repository } from "typeorm";
import { Group } from "../entities/group.entity";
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
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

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

  async findAll(paginationDto: PaginationDto) {
    const { page = 1, limit = 20, search } = paginationDto;

    const qb = this.groupRepository
      .createQueryBuilder("group")
      .leftJoinAndSelect("group.roles", "roles")
      .leftJoinAndSelect("group.users", "users")
      .leftJoinAndSelect("users.supervisor", "user_supervisor")
      .orderBy("group.createdAt", "DESC");

    if (search) {
      qb.where("group.name ILIKE :search OR group.description ILIKE :search", {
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
      relations: ["roles", "roles.permissions", "users", "users.supervisor"],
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

    return this.groupRepository.save(group);
  }

  async remove(id: number): Promise<void> {
    const group = await this.findOne(id);
    await this.groupRepository.remove(group);
  }

  // ─── Role Assignment ─────────────────────────────────────────────────────────

  async assignRoles(groupId: number, roleIds: number[]): Promise<Group> {
    const group = await this.findOne(groupId);

    const roles = roleIds.length
      ? await this.roleRepository.findBy({ id: In(roleIds) })
      : [];

    if (roles.length !== roleIds.length) {
      const foundIds = roles.map((r) => r.id);
      const missing = roleIds.filter((id) => !foundIds.includes(id));
      throw new NotFoundException(`Roles not found: [${missing.join(", ")}]`);
    }

    group.roles = roles;
    return this.groupRepository.save(group);
  }
}
