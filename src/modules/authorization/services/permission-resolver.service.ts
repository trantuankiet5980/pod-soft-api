import { Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { RequiredPermission } from "../../../common/decorators/permissions.decorator";
import { SystemFeature } from "../entities/permission.entity";
import { RbacResolverMismatch } from "../entities/rbac-resolver-mismatch.entity";
import { RbacRolePermission } from "../entities/rbac-role-permission.entity";
import { resolveLegacyCoordinate } from "../rbac/rbac-static-catalog";
import { SystemConfigService } from "./system-config.service";

export type RbacResolverMode = "legacy" | "dual" | "dynamic";

interface DynamicPermissionRow {
  site: number;
  moduleKey: string;
  featureKey: string;
  actionBit: number;
}

interface PermissionCheckContext {
  method?: string | null;
  path?: string | null;
}

@Injectable()
export class PermissionResolverService {
  private readonly logger = new Logger(PermissionResolverService.name);
  private readonly dynamicPermissionCache = new Map<
    number,
    { rows: DynamicPermissionRow[]; expiresAt: number }
  >();

  constructor(
    private readonly systemConfigService: SystemConfigService,
    @InjectRepository(RbacRolePermission)
    private readonly rbacRolePermissionRepository: Repository<RbacRolePermission>,
    @InjectRepository(RbacResolverMismatch)
    private readonly mismatchRepository: Repository<RbacResolverMismatch>,
  ) {}

  async getMode(): Promise<RbacResolverMode> {
    const value = await this.systemConfigService.get("rbac_resolver_mode", "legacy");
    if (value === "dual" || value === "dynamic") {
      return value;
    }
    return "legacy";
  }

  async canActivate(
    user: any,
    requiredPermissions: RequiredPermission[],
    context: PermissionCheckContext = {},
  ): Promise<boolean> {
    const legacyAllowed = this.checkLegacy(user, requiredPermissions);
    const mode = await this.getMode();

    if (mode === "legacy") {
      return legacyAllowed;
    }

    const dynamicAllowed = await this.checkDynamic(user, requiredPermissions);

    if (legacyAllowed !== dynamicAllowed) {
      await this.recordMismatch({
        userId: user?.id ?? null,
        mode,
        legacyAllowed,
        dynamicAllowed,
        requiredPermissions,
        method: context.method ?? null,
        path: context.path ?? null,
      });
    }

    return mode === "dual" ? legacyAllowed : dynamicAllowed;
  }

  clearUserCache(userId?: number) {
    if (userId) {
      this.dynamicPermissionCache.delete(userId);
      return;
    }
    this.dynamicPermissionCache.clear();
  }

  private checkLegacy(user: any, requiredPermissions: RequiredPermission[]): boolean {
    if (!user) return false;
    if (user.isSuperAdmin === true) return true;

    const userPermissions = (user._permissions || []) as Array<{
      site: number;
      module: number;
      feature: number;
      action: number;
    }>;

    return requiredPermissions.every((req) => {
      const reqFeature = req.feature ?? SystemFeature.DEFAULT;
      const actionsMask = userPermissions
        .filter(
          (p) =>
            p.site === req.site &&
            p.module === req.module &&
            p.feature === reqFeature,
        )
        .reduce((mask, p) => mask | p.action, 0);

      return (actionsMask & req.action) === req.action;
    });
  }

  private async checkDynamic(
    user: any,
    requiredPermissions: RequiredPermission[],
  ): Promise<boolean> {
    if (!user) return false;
    if (user.isSuperAdmin === true) return true;
    if (!user.id) return false;

    const permissions = await this.getDynamicPermissions(user.id);

    return requiredPermissions.every((req) => {
      const resolved = resolveLegacyCoordinate({
        site: req.site,
        module: Number(req.module),
        feature: req.feature ?? SystemFeature.DEFAULT,
        action: req.action,
      });

      if (!resolved) {
        return false;
      }

      const actionMask = permissions
        .filter(
          (permission) =>
            permission.site === resolved.site &&
            permission.moduleKey === resolved.moduleKey &&
            permission.featureKey === resolved.featureKey,
        )
        .reduce((mask, permission) => mask | permission.actionBit, 0);

      return (actionMask & resolved.actionBit) === resolved.actionBit;
    });
  }

  private async getDynamicPermissions(userId: number): Promise<DynamicPermissionRow[]> {
    const cached = this.dynamicPermissionCache.get(userId);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.rows;
    }

    const rows = await this.rbacRolePermissionRepository.query(
      `
        SELECT
          m.site AS "site",
          m.key AS "moduleKey",
          f.key AS "featureKey",
          COALESCE(BIT_OR(rp.action_bit), 0)::int AS "actionBit"
        FROM "rbac_role_permissions" rp
        INNER JOIN "rbac_modules" m ON m.id = rp.module_id
        INNER JOIN "rbac_features" f ON f.id = rp.feature_id
        LEFT JOIN "user_roles" ur
          ON ur.role_id = rp.role_id AND ur.user_id = $1
        LEFT JOIN "group_roles" gr
          ON gr.role_id = rp.role_id
        LEFT JOIN "user_groups" ug
          ON ug.group_id = gr.group_id AND ug.user_id = $1
        WHERE ur.user_id IS NOT NULL OR ug.user_id IS NOT NULL
        GROUP BY m.site, m.key, f.key
      `,
      [userId],
    );

    const normalized = rows.map((row: any) => ({
      site: Number(row.site),
      moduleKey: String(row.moduleKey),
      featureKey: String(row.featureKey),
      actionBit: Number(row.actionBit),
    }));

    this.dynamicPermissionCache.set(userId, {
      rows: normalized,
      expiresAt: Date.now() + 60_000,
    });

    return normalized;
  }

  private async recordMismatch(input: {
    userId: number | null;
    mode: RbacResolverMode;
    legacyAllowed: boolean;
    dynamicAllowed: boolean;
    requiredPermissions: RequiredPermission[];
    method: string | null;
    path: string | null;
  }): Promise<void> {
    try {
      await this.mismatchRepository.save(
        this.mismatchRepository.create({
          userId: input.userId,
          mode: input.mode,
          legacyAllowed: input.legacyAllowed,
          dynamicAllowed: input.dynamicAllowed,
          method: input.method,
          path: input.path,
          requiredPermissions: input.requiredPermissions as unknown as Record<string, unknown>[],
          alertStatus: "sent",
          alertError: null,
        }),
      );

      this.logger.error(
        `RBAC resolver mismatch user=${input.userId ?? "unknown"} mode=${input.mode} legacy=${input.legacyAllowed} dynamic=${input.dynamicAllowed} ${input.method ?? ""} ${input.path ?? ""}`,
      );
    } catch (error) {
      this.logger.error("Failed to record RBAC resolver mismatch", error as Error);
    }
  }
}
