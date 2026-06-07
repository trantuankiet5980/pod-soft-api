import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { EntityManager, In, Repository } from "typeorm";
import { NavItem } from "../../nav-items/entities/nav-item.entity";
import {
  Permission,
  SystemAction,
} from "../entities/permission.entity";
import { RbacAction } from "../entities/rbac-action.entity";
import { RbacFeatureAction } from "../entities/rbac-feature-action.entity";
import { RbacFeature } from "../entities/rbac-feature.entity";
import { RbacModule } from "../entities/rbac-module.entity";
import { RbacRolePermission } from "../entities/rbac-role-permission.entity";
import { Group } from "../entities/group.entity";
import { Role } from "../entities/role.entity";
import { RbacChangeLogService } from "./rbac-change-log.service";
import { SystemConfigService } from "./system-config.service";

export interface RoleMatrixEntry {
  moduleKey: string;
  featureKey: string;
  actionBit: number;
}

interface RequestAuditMeta {
  userId?: number | null;
  ipAddress?: string | null;
  userAgent?: string | null;
}

interface PermissionPreviewRow {
  site: number;
  moduleKey: string;
  moduleLabel: string;
  featureKey: string;
  featureLabel: string;
  actionBit: number;
}

@Injectable()
export class RbacManagementService {
  constructor(
    @InjectRepository(RbacAction)
    private readonly actionRepository: Repository<RbacAction>,
    @InjectRepository(RbacModule)
    private readonly moduleRepository: Repository<RbacModule>,
    @InjectRepository(RbacFeature)
    private readonly featureRepository: Repository<RbacFeature>,
    @InjectRepository(RbacFeatureAction)
    private readonly featureActionRepository: Repository<RbacFeatureAction>,
    @InjectRepository(RbacRolePermission)
    private readonly rolePermissionRepository: Repository<RbacRolePermission>,
    @InjectRepository(Group)
    private readonly groupRepository: Repository<Group>,
    @InjectRepository(Role)
    private readonly roleRepository: Repository<Role>,
    @InjectRepository(NavItem)
    private readonly navItemRepository: Repository<NavItem>,
    private readonly systemConfigService: SystemConfigService,
    private readonly rbacChangeLogService: RbacChangeLogService,
  ) {}

  async getMetadata() {
    const actions = await this.actionRepository.find({
      order: { bitValue: "ASC" },
    });
    const modules = await this.moduleRepository.find({
      relations: ["features", "features.featureActions", "features.featureActions.action"],
      order: {
        site: "ASC",
        key: "ASC",
        features: { key: "ASC" },
      },
    });

    return {
      actions,
      modules: modules.map((module) => ({
        id: module.id,
        site: module.site,
        key: module.key,
        label: module.label,
        legacyModule: module.legacyModule,
        isActive: module.isActive,
        features: (module.features ?? [])
          .sort((a, b) => a.key.localeCompare(b.key))
          .map((feature) => ({
            id: feature.id,
            key: feature.key,
            label: feature.label,
            legacyFeature: feature.legacyFeature,
            isActive: feature.isActive,
            actions: (feature.featureActions ?? [])
              .map((featureAction) => featureAction.action)
              .filter(Boolean)
              .sort((a, b) => a.bitValue - b.bitValue),
          })),
      })),
    };
  }

  async getRoleMatrix(roleId: number) {
    const role = await this.roleRepository.findOne({ where: { id: roleId } });
    if (!role) {
      throw new NotFoundException(`Role #${roleId} not found`);
    }

    const permissions = await this.rolePermissionRepository.find({
      where: { roleId },
      relations: ["module", "feature"],
      order: {
        module: { site: "ASC", key: "ASC" },
        feature: { key: "ASC" },
      },
    });

    return {
      role,
      metadata: await this.getMetadata(),
      permissions: permissions.map((permission) => ({
        moduleKey: permission.module.key,
        featureKey: permission.feature.key,
        actionBit: permission.actionBit,
      })),
    };
  }

  async updateRoleMatrix(
    roleId: number,
    entries: RoleMatrixEntry[],
    reason: string,
    auditMeta: RequestAuditMeta = {},
  ) {
    const role = await this.roleRepository.findOne({ where: { id: roleId } });
    if (!role) {
      throw new NotFoundException(`Role #${roleId} not found`);
    }
    if (!Array.isArray(entries)) {
      throw new BadRequestException("permissions must be an array");
    }
    const auditReason = this.normalizeAuditReason(reason);

    const oldMatrix = await this.getRoleMatrix(roleId);
    const modules = await this.moduleRepository.find({
      relations: ["features", "features.featureActions", "features.featureActions.action"],
    });
    const featureMap = new Map<
      string,
      { module: RbacModule; feature: RbacFeature; allowedMask: number }
    >();

    for (const module of modules) {
      for (const feature of module.features ?? []) {
        const allowedMask = (feature.featureActions ?? [])
          .map((featureAction) => featureAction.action?.bitValue ?? 0)
          .reduce((mask, bit) => mask | bit, 0);
        featureMap.set(`${module.key}:${feature.key}`, {
          module,
          feature,
          allowedMask,
        });
      }
    }

    const normalized = entries.map((entry) => {
      const moduleKey = String(entry.moduleKey ?? "").trim();
      const featureKey = String(entry.featureKey ?? "").trim();
      const actionBit = Number(entry.actionBit ?? 0);
      const target = featureMap.get(`${moduleKey}:${featureKey}`);
      if (!target) {
        throw new BadRequestException(`Unknown RBAC feature ${moduleKey}/${featureKey}`);
      }
      if ((actionBit & ~target.allowedMask) !== 0) {
        throw new BadRequestException(
          `Action bit ${actionBit} contains disabled actions for ${moduleKey}/${featureKey}`,
        );
      }

      return {
        module: target.module,
        feature: target.feature,
        actionBit,
      };
    });

    await this.rolePermissionRepository.manager.transaction(async (manager) => {
      await manager.delete(RbacRolePermission, { roleId });

      const rows = normalized
        .filter((entry) => entry.actionBit > 0)
        .map((entry) =>
          manager.create(RbacRolePermission, {
            roleId,
            moduleId: entry.module.id,
            featureId: entry.feature.id,
            actionBit: entry.actionBit,
          }),
        );

      if (rows.length > 0) {
        await manager.save(RbacRolePermission, rows);
      }

      await this.syncLegacyRolePermissions(roleId, normalized, manager);
    });

    await this.rbacChangeLogService.write({
      userId: auditMeta.userId ?? null,
      action: "update_role_matrix",
      entityType: "role",
      entityId: roleId,
      oldValue: { permissions: oldMatrix.permissions },
      newValue: {
        permissions: normalized.map((entry) => ({
          moduleKey: entry.module.key,
          featureKey: entry.feature.key,
          actionBit: entry.actionBit,
        })),
      },
      reason: auditReason,
      ipAddress: auditMeta.ipAddress ?? null,
      userAgent: auditMeta.userAgent ?? null,
    });

    return this.getRoleMatrix(roleId);
  }

  async previewUserPermissions(userId: number) {
    const rows = await this.rolePermissionRepository
      .createQueryBuilder("rp")
      .innerJoin("rp.module", "m")
      .innerJoin("rp.feature", "f")
      .leftJoin(
        "user_roles",
        "ur",
        "ur.role_id = rp.role_id AND ur.user_id = :userId",
        { userId },
      )
      .leftJoin("group_roles", "gr", "gr.role_id = rp.role_id")
      .leftJoin(
        "user_groups",
        "ug",
        "ug.group_id = gr.group_id AND ug.user_id = :userId",
        { userId },
      )
      .select("m.site", "site")
      .addSelect("m.key", "moduleKey")
      .addSelect("m.label", "moduleLabel")
      .addSelect("f.key", "featureKey")
      .addSelect("f.label", "featureLabel")
      .addSelect("COALESCE(BIT_OR(rp.action_bit), 0)::int", "actionBit")
      .where("ur.user_id IS NOT NULL OR ug.user_id IS NOT NULL")
      .groupBy("m.site")
      .addGroupBy("m.key")
      .addGroupBy("m.label")
      .addGroupBy("f.key")
      .addGroupBy("f.label")
      .orderBy("m.site", "ASC")
      .addOrderBy("m.key", "ASC")
      .addOrderBy("f.key", "ASC")
      .getRawMany<PermissionPreviewRow>();

    return {
      userId,
      permissions: await this.mapPermissionPreviewRows(rows),
    };
  }

  async previewGroupPermissions(groupId: number) {
    const group = await this.groupRepository.findOne({ where: { id: groupId } });
    if (!group) {
      throw new NotFoundException(`Group #${groupId} not found`);
    }

    const rows = await this.rolePermissionRepository
      .createQueryBuilder("rp")
      .innerJoin("rp.module", "m")
      .innerJoin("rp.feature", "f")
      .innerJoin(
        "group_roles",
        "gr",
        "gr.role_id = rp.role_id AND gr.group_id = :groupId",
        { groupId },
      )
      .select("m.site", "site")
      .addSelect("m.key", "moduleKey")
      .addSelect("m.label", "moduleLabel")
      .addSelect("f.key", "featureKey")
      .addSelect("f.label", "featureLabel")
      .addSelect("COALESCE(BIT_OR(rp.action_bit), 0)::int", "actionBit")
      .groupBy("m.site")
      .addGroupBy("m.key")
      .addGroupBy("m.label")
      .addGroupBy("f.key")
      .addGroupBy("f.label")
      .orderBy("m.site", "ASC")
      .addOrderBy("m.key", "ASC")
      .addOrderBy("f.key", "ASC")
      .getRawMany<PermissionPreviewRow>();

    return {
      groupId,
      group,
      permissions: await this.mapPermissionPreviewRows(rows),
    };
  }

  async validateNavigation() {
    const navItems = await this.navItemRepository.find({
      where: { isDeleted: false },
      order: { view: "ASC", position: "ASC" },
    });
    const modules = await this.moduleRepository.find({ relations: ["features"] });
    const moduleMap = new Map(modules.map((module) => [`${module.site}:${module.key}`, module]));
    const warnings: Array<{ type: string; key: string; message: string }> = [];

    for (const item of navItems) {
      const site = item.view === "manager" ? 1 : 0;
      const module = moduleMap.get(`${site}:${item.key}`);
      if (!module) {
        warnings.push({
          type: "missing_module",
          key: item.key,
          message: `Nav item "${item.label}" has no RBAC module ${item.key}`,
        });
        continue;
      }

      const features = new Set((module.features ?? []).map((feature) => feature.key));
      if (!item.subItems?.length && !features.has("default")) {
        warnings.push({
          type: "missing_feature",
          key: item.key,
          message: `Nav item "${item.label}" has no default RBAC feature`,
        });
      }

      for (const sub of item.subItems ?? []) {
        const subModuleKey = sub.module || item.key;
        const subModule = moduleMap.get(`${site}:${subModuleKey}`);
        if (!subModule) {
          warnings.push({
            type: "missing_module",
            key: subModuleKey,
            message: `Sub nav "${sub.label}" has no RBAC module ${subModuleKey}`,
          });
          continue;
        }

        const subFeatures = new Set((subModule.features ?? []).map((feature) => feature.key));
        const featureKey = sub.feature || this.featureKeyFromHref(sub.href, sub.label);
        if (!subFeatures.has(featureKey)) {
          warnings.push({
            type: "missing_feature",
            key: `${subModuleKey}:${featureKey}`,
            message: `Sub nav "${sub.label}" has no RBAC feature ${subModuleKey}/${featureKey}`,
          });
        }
      }
    }

    return {
      ok: warnings.length === 0,
      warnings,
    };
  }

  async exportModules() {
    return {
      exportedAt: new Date().toISOString(),
      ...(await this.getMetadata()),
    };
  }

  async importModules(payload: any, reason: string, auditMeta: RequestAuditMeta = {}) {
    if (!Array.isArray(payload?.modules)) {
      throw new BadRequestException("modules must be an array");
    }
    const auditReason = this.normalizeAuditReason(reason);

    const actions = await this.actionRepository.find();
    const actionByKey = new Map(actions.map((action) => [action.key, action]));

    for (const moduleInput of payload.modules) {
      const site = Number(moduleInput.site);
      const key = String(moduleInput.key ?? "").trim();
      if (!key) {
        throw new BadRequestException("module key is required");
      }

      let module = await this.moduleRepository.findOne({ where: { site, key } });
      if (!module) {
        module = this.moduleRepository.create({
          site,
          key,
          label: moduleInput.label || key,
          legacyModule: moduleInput.legacyModule ?? null,
          isActive: moduleInput.isActive ?? true,
        });
      } else {
        module.label = moduleInput.label || module.label;
        module.isActive = moduleInput.isActive ?? module.isActive;
      }
      module = await this.moduleRepository.save(module);

      for (const featureInput of moduleInput.features ?? []) {
        const featureKey = String(featureInput.key ?? "").trim();
        if (!featureKey) {
          throw new BadRequestException(`feature key is required for module ${key}`);
        }

        let feature = await this.featureRepository.findOne({
          where: { moduleId: module.id, key: featureKey },
        });
        if (!feature) {
          feature = this.featureRepository.create({
            moduleId: module.id,
            key: featureKey,
            label: featureInput.label || featureKey,
            legacyFeature: featureInput.legacyFeature ?? null,
            isActive: featureInput.isActive ?? true,
          });
        } else {
          feature.label = featureInput.label || feature.label;
          feature.isActive = featureInput.isActive ?? feature.isActive;
        }
        feature = await this.featureRepository.save(feature);

        const actionKeys = new Set<string>(
          (featureInput.actions ?? ["view", "create", "edit", "delete"]).map(String),
        );
        const selectedActions = [...actionKeys]
          .map((actionKey) => actionByKey.get(actionKey))
          .filter(Boolean) as RbacAction[];

        await this.featureActionRepository.delete({ featureId: feature.id });
        if (selectedActions.length > 0) {
          await this.featureActionRepository.save(
            selectedActions.map((action) =>
              this.featureActionRepository.create({
                featureId: feature.id,
                actionId: action.id,
              }),
            ),
          );
        }

        await this.clampRolePermissionsForFeature(
          feature.id,
          selectedActions.reduce((mask, action) => mask | action.bitValue, 0),
        );
      }
    }

    await this.rbacChangeLogService.write({
      userId: auditMeta.userId ?? null,
      action: "import_modules",
      entityType: "rbac_modules",
      entityId: null,
      oldValue: null,
      newValue: { moduleCount: payload.modules.length },
      reason: auditReason,
      ipAddress: auditMeta.ipAddress ?? null,
      userAgent: auditMeta.userAgent ?? null,
    });

    return this.getMetadata();
  }

  async getResolverMode() {
    return {
      mode: "dynamic",
    };
  }

  async setResolverMode(
    mode: string,
    reason: string,
    auditMeta: RequestAuditMeta = {},
  ) {
    if (mode !== "dynamic") {
      throw new BadRequestException("dynamic RBAC is the only supported resolver mode");
    }
    const auditReason = this.normalizeAuditReason(reason);

    const oldValue = await this.systemConfigService.get("rbac_resolver_mode", "dynamic");
    await this.systemConfigService.set(
      "rbac_resolver_mode",
      mode,
      "RBAC resolver mode; dynamic is the primary production mode",
    );

    await this.rbacChangeLogService.write({
      userId: auditMeta.userId ?? null,
      action: "set_resolver_mode",
      entityType: "system_config",
      entityId: "rbac_resolver_mode",
      oldValue: { mode: oldValue },
      newValue: { mode },
      reason: auditReason,
      ipAddress: auditMeta.ipAddress ?? null,
      userAgent: auditMeta.userAgent ?? null,
    });

    return { mode };
  }

  async getChangeLogs(limit?: number) {
    return this.rbacChangeLogService.findLatest(limit);
  }

  private async syncLegacyRolePermissions(
    roleId: number,
    entries: Array<{ module: RbacModule; feature: RbacFeature; actionBit: number }>,
    manager: EntityManager,
  ) {
    const legacyPairs: Array<{
      site: RbacModule["site"];
      module: number;
      feature: NonNullable<RbacFeature["legacyFeature"]>;
    }> = [];

    for (const entry of entries) {
      if (entry.module.legacyModule === null || entry.feature.legacyFeature === null) {
        continue;
      }

      legacyPairs.push({
        site: entry.module.site,
        module: entry.module.legacyModule,
        feature: entry.feature.legacyFeature,
      });
    }

    const permissionIdsToRemove = new Set<number>();
    for (const pair of legacyPairs) {
      const permissionsToRemove = await manager.find(Permission, {
        where: {
          site: pair.site,
          module: pair.module,
          feature: pair.feature,
        },
      });
      permissionsToRemove.forEach((permission) => {
        permissionIdsToRemove.add(permission.id);
      });
    }

    if (permissionIdsToRemove.size > 0) {
      await manager
        .createQueryBuilder()
        .relation(Role, "permissions")
        .of(roleId)
        .remove([...permissionIdsToRemove]);
    }

    const baseActions = [
      SystemAction.VIEW,
      SystemAction.CREATE,
      SystemAction.EDIT,
      SystemAction.DELETE,
    ];

    const permissionIdsToAdd = new Set<number>();

    for (const entry of entries) {
      if (entry.module.legacyModule === null || entry.feature.legacyFeature === null) {
        continue;
      }

      const actionIds = baseActions.filter(
        (action) => (entry.actionBit & action) === action,
      );
      if (actionIds.length === 0) continue;

      const legacyPermissions = await manager.find(Permission, {
        where: {
          site: entry.module.site,
          module: entry.module.legacyModule,
          feature: entry.feature.legacyFeature,
          action: In(actionIds),
        },
      });

      legacyPermissions.forEach((permission) => {
        permissionIdsToAdd.add(permission.id);
      });
    }

    if (permissionIdsToAdd.size > 0) {
      await manager
        .createQueryBuilder()
        .relation(Role, "permissions")
        .of(roleId)
        .add([...permissionIdsToAdd]);
    }
  }

  private normalizeAuditReason(reason: string): string {
    const trimmedReason = String(reason ?? "").trim();
    if (!trimmedReason) {
      throw new BadRequestException("reason is required for RBAC changes");
    }
    return trimmedReason;
  }

  private async clampRolePermissionsForFeature(featureId: number, allowedMask: number) {
    const permissions = await this.rolePermissionRepository.find({
      where: { featureId },
    });
    const permissionsToDelete: number[] = [];
    const permissionsToSave: RbacRolePermission[] = [];

    for (const permission of permissions) {
      const nextActionBit = permission.actionBit & allowedMask;
      if (nextActionBit === permission.actionBit) {
        continue;
      }

      if (nextActionBit === 0) {
        permissionsToDelete.push(permission.id);
      } else {
        permission.actionBit = nextActionBit;
        permissionsToSave.push(permission);
      }
    }

    if (permissionsToDelete.length > 0) {
      await this.rolePermissionRepository.delete({ id: In(permissionsToDelete) });
    }
    if (permissionsToSave.length > 0) {
      await this.rolePermissionRepository.save(permissionsToSave);
    }
  }

  private featureKeyFromHref(href: string, label: string): string {
    const segments = String(href || "").split("/").filter(Boolean);
    return segments[segments.length - 1] || this.slugify(label);
  }

  private slugify(value: string): string {
    return String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  private async mapPermissionPreviewRows(rows: PermissionPreviewRow[]) {
    const actions = await this.actionRepository.find({ order: { bitValue: "ASC" } });

    return rows.map((row) => {
      const actionBit = Number(row.actionBit);
      return {
        site: Number(row.site),
        moduleKey: row.moduleKey,
        moduleLabel: row.moduleLabel,
        featureKey: row.featureKey,
        featureLabel: row.featureLabel,
        actionBit,
        actions: actions
          .filter((action) => (actionBit & action.bitValue) === action.bitValue)
          .map((action) => action.key),
      };
    });
  }
}
