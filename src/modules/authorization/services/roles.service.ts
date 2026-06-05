import {
  Injectable,
  NotFoundException,
  ConflictException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { In, Repository } from "typeorm";
import { Role } from "../entities/role.entity";
import { Permission } from "../entities/permission.entity";
import { RbacModule } from "../entities/rbac-module.entity";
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

      const role = await manager.findOne(Role, {
        where: { id: roleId },
        relations: ["permissions"],
      });
      if (!role) {
        return;
      }

      const modules = await manager.find(RbacModule, { relations: ["features"] });
      const targetByLegacyCoordinate = new Map<
        string,
        { moduleId: number; featureId: number }
      >();

      for (const module of modules) {
        if (module.legacyModule === null) continue;

        for (const feature of module.features ?? []) {
          if (feature.legacyFeature === null) continue;

          targetByLegacyCoordinate.set(
            `${module.site}:${module.legacyModule}:${feature.legacyFeature}`,
            { moduleId: module.id, featureId: feature.id },
          );
        }
      }

      const matrixByFeature = new Map<
        string,
        { moduleId: number; featureId: number; actionBit: number }
      >();

      for (const permission of role.permissions ?? []) {
        const target = targetByLegacyCoordinate.get(
          `${permission.site}:${permission.module}:${permission.feature}`,
        );
        if (!target) continue;

        const key = `${target.moduleId}:${target.featureId}`;
        const current = matrixByFeature.get(key) ?? {
          moduleId: target.moduleId,
          featureId: target.featureId,
          actionBit: 0,
        };
        current.actionBit |= permission.action;
        matrixByFeature.set(key, current);
      }

      const rows = [...matrixByFeature.values()]
        .filter((entry) => entry.actionBit > 0)
        .map((entry) =>
          manager.create(RbacRolePermission, {
            roleId,
            moduleId: entry.moduleId,
            featureId: entry.featureId,
            actionBit: entry.actionBit,
          }),
        );

      if (rows.length > 0) {
        await manager.save(RbacRolePermission, rows);
      }
    });
  }
}
