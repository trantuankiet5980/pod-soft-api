import {
  Injectable,
  NotFoundException,
  ConflictException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { In, Repository } from "typeorm";
import { Role } from "../entities/role.entity";
import { Permission } from "../entities/permission.entity";
import { RbacRolePermission } from "../entities/rbac-role-permission.entity";
import { CreateRoleDto } from "../dto/create-role.dto";
import { UpdateRoleDto } from "../dto/update-role.dto";
import { PaginationDto } from "../../../common/dto/pagination.dto";

@Injectable()
export class RolesService {
  constructor(
    @InjectRepository(Role)
    private readonly roleRepository: Repository<Role>,
    @InjectRepository(Permission)
    private readonly permissionRepository: Repository<Permission>,
    @InjectRepository(RbacRolePermission)
    private readonly rbacRolePermissionRepository: Repository<RbacRolePermission>,
  ) {}

  async create(dto: CreateRoleDto): Promise<Role> {
    const existing = await this.roleRepository.findOne({ where: { name: dto.name } });
    if (existing) {
      throw new ConflictException(`Role with name "${dto.name}" already exists`);
    }

    const permissions = dto.permissionIds.length
      ? await this.resolvePermissions(dto.permissionIds)
      : [];

    const role = this.roleRepository.create({
      name: dto.name,
      description: dto.description ?? null,
      type: dto.type,
      permissions,
    });

    const saved = await this.roleRepository.save(role);
    await this.syncDynamicRolePermissions(saved.id);
    return saved;
  }

  async findAll(paginationDto: PaginationDto) {
    const { page = 1, limit = 20, search } = paginationDto;

    const qb = this.roleRepository
      .createQueryBuilder("role")
      .leftJoinAndSelect("role.permissions", "permission")
      .orderBy("role.createdAt", "DESC");

    if (search) {
      qb.where("role.name ILIKE :search OR role.description ILIKE :search", {
        search: `%${search}%`,
      });
    }

    const [data, total] = await qb
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async findOne(id: number): Promise<Role> {
    const role = await this.roleRepository.findOne({
      where: { id },
      relations: ["permissions"],
    });
    if (!role) {
      throw new NotFoundException(`Role #${id} not found`);
    }
    return role;
  }

  async update(id: number, dto: UpdateRoleDto): Promise<Role> {
    const role = await this.findOne(id);

    if (dto.name && dto.name !== role.name) {
      const conflict = await this.roleRepository.findOne({ where: { name: dto.name } });
      if (conflict) {
        throw new ConflictException(`Role with name "${dto.name}" already exists`);
      }
    }

    if (dto.name !== undefined) role.name = dto.name;
    if (dto.description !== undefined) role.description = dto.description ?? null;
    if (dto.type !== undefined) role.type = dto.type;

    // Replace permission set when permissionIds is explicitly provided
    if (dto.permissionIds !== undefined) {
      role.permissions = dto.permissionIds.length
        ? await this.resolvePermissions(dto.permissionIds)
        : [];
    }

    const saved = await this.roleRepository.save(role);
    await this.syncDynamicRolePermissions(saved.id);
    return saved;
  }

  async remove(id: number): Promise<void> {
    const role = await this.findOne(id);
    await this.roleRepository.remove(role);
  }

  // ─── Helpers ────────────────────────────────────────────────────────────────

  private async resolvePermissions(ids: number[]): Promise<Permission[]> {
    const permissions = await this.permissionRepository.findBy({ id: In(ids) });
    if (permissions.length !== ids.length) {
      const foundIds = permissions.map((p) => p.id);
      const missing = ids.filter((id) => !foundIds.includes(id));
      throw new NotFoundException(`Permissions not found: [${missing.join(", ")}]`);
    }
    return permissions;
  }

  private async syncDynamicRolePermissions(roleId: number): Promise<void> {
    await this.rbacRolePermissionRepository.manager.transaction(async (manager) => {
      await manager.delete(RbacRolePermission, { roleId });

      await manager.query(
        `
          INSERT INTO "rbac_role_permissions" ("role_id", "module_id", "feature_id", "action_bit")
          SELECT
            rp.role_id,
            m.id AS module_id,
            f.id AS feature_id,
            COALESCE(BIT_OR(p.action), 0)::int AS action_bit
          FROM "role_permissions" rp
          INNER JOIN "permissions" p ON p.id = rp.permission_id
          INNER JOIN "rbac_modules" m
            ON m.site = p.site AND m.legacy_module = p.module
          INNER JOIN "rbac_features" f
            ON f.module_id = m.id AND f.legacy_feature = p.feature
          WHERE rp.role_id = $1
          GROUP BY rp.role_id, m.id, f.id
          ON CONFLICT ("role_id", "module_id", "feature_id") DO UPDATE
          SET "action_bit" = EXCLUDED."action_bit",
              "updated_at" = now()
        `,
        [roleId],
      );
    });
  }
}
