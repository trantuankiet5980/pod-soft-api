import { Injectable, Logger, Optional } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import {
  DynamicRequiredPermission,
  LegacyRequiredPermission,
  RequiredPermission,
} from "../../../common/decorators/permissions.decorator";
import { EmailService } from "../../email/email.service";
import { SystemFeature } from "../entities/permission.entity";
import { RbacAction } from "../entities/rbac-action.entity";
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
  private actionBitCache: { values: Map<string, number>; expiresAt: number } | null = null;

  constructor(
    private readonly systemConfigService: SystemConfigService,
    @InjectRepository(RbacAction)
    private readonly rbacActionRepository: Repository<RbacAction>,
    @InjectRepository(RbacRolePermission)
    private readonly rbacRolePermissionRepository: Repository<RbacRolePermission>,
    @InjectRepository(RbacResolverMismatch)
    private readonly mismatchRepository: Repository<RbacResolverMismatch>,
    @Optional()
    private readonly configService?: ConfigService,
    @Optional()
    private readonly emailService?: EmailService,
  ) {}

  async getMode(): Promise<RbacResolverMode> {
    const value = await this.systemConfigService.get("rbac_resolver_mode", "dynamic");
    if (value !== "dynamic") {
      this.logger.warn(
        `RBAC resolver mode "${value}" is deprecated; dynamic mode is enforced`,
      );
    }
    return "dynamic";
  }

  async canActivate(
    user: any,
    requiredPermissions: RequiredPermission[],
    context: PermissionCheckContext = {},
  ): Promise<boolean> {
    if (!user) return false;
    if (this.isSuperAdminUser(user)) return true;

    const hasDynamicRequirement = requiredPermissions.some((req) =>
      this.isDynamicPermission(req),
    );

    if (hasDynamicRequirement) {
      return this.checkDynamic(user, requiredPermissions);
    }

    const legacyPermissions = requiredPermissions as LegacyRequiredPermission[];
    const legacyAllowed = this.checkLegacy(user, legacyPermissions);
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

  private checkLegacy(user: any, requiredPermissions: LegacyRequiredPermission[]): boolean {
    if (!user) return false;
    if (this.isSuperAdminUser(user)) return true;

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
    if (this.isSuperAdminUser(user)) return true;
    if (!user.id) return false;

    const permissions = await this.getDynamicPermissions(user.id);

    const resolvedRequirements = await Promise.all(
      requiredPermissions.map((req) => this.resolveDynamicRequirement(req)),
    );

    return resolvedRequirements.every((resolved) => {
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

  private async resolveDynamicRequirement(req: RequiredPermission) {
    if (this.isDynamicPermission(req)) {
      const actionBit = await this.getActionBit(req.actionKey);
      if (!actionBit) {
        return null;
      }

      return {
        site: req.site,
        moduleKey: req.moduleKey,
        featureKey: req.featureKey ?? "default",
        actionBit,
      };
    }

    return resolveLegacyCoordinate({
      site: req.site,
      module: Number(req.module),
      feature: req.feature ?? SystemFeature.DEFAULT,
      action: req.action,
    });
  }

  private async getActionBit(actionKey: string): Promise<number | null> {
    const cached = this.actionBitCache;
    if (cached && cached.expiresAt > Date.now()) {
      return cached.values.get(actionKey) ?? null;
    }

    const rows = await this.rbacActionRepository.find({
      where: { isActive: true },
      select: ["key", "bitValue"],
    });
    const values = new Map<string, number>(
      rows.map((row) => [row.key, row.bitValue]),
    );
    this.actionBitCache = {
      values,
      expiresAt: Date.now() + 60_000,
    };

    return values.get(actionKey) ?? null;
  }

  private async getDynamicPermissions(userId: number): Promise<DynamicPermissionRow[]> {
    const cached = this.dynamicPermissionCache.get(userId);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.rows;
    }

    const rows = await this.rbacRolePermissionRepository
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
      .addSelect("f.key", "featureKey")
      .addSelect("COALESCE(BIT_OR(rp.action_bit), 0)::int", "actionBit")
      .where("ur.user_id IS NOT NULL OR ug.user_id IS NOT NULL")
      .groupBy("m.site")
      .addGroupBy("m.key")
      .addGroupBy("f.key")
      .getRawMany<DynamicPermissionRow>();

    const normalized = rows.map((row) => ({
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
      const hasAlertChannel = this.hasAlertChannel();
      const mismatch = await this.mismatchRepository.save(
        this.mismatchRepository.create({
          userId: input.userId,
          mode: input.mode,
          legacyAllowed: input.legacyAllowed,
          dynamicAllowed: input.dynamicAllowed,
          method: input.method,
          path: input.path,
          requiredPermissions: input.requiredPermissions as unknown as Record<string, unknown>[],
          alertStatus: hasAlertChannel ? "pending" : "skipped",
          alertError: null,
        }),
      );

      this.logger.error(
        `RBAC resolver mismatch user=${input.userId ?? "unknown"} mode=${input.mode} legacy=${input.legacyAllowed} dynamic=${input.dynamicAllowed} ${input.method ?? ""} ${input.path ?? ""}`,
      );

      if (hasAlertChannel) {
        void this.sendMismatchAlert(mismatch.id, input).catch((error) => {
          this.logger.error("Failed to send RBAC resolver mismatch alert", error as Error);
        });
      }
    } catch (error) {
      this.logger.error("Failed to record RBAC resolver mismatch", error as Error);
    }
  }

  private hasAlertChannel(): boolean {
    return Boolean(
      this.configService?.get<string>("RBAC_MISMATCH_ALERT_EMAIL") ||
        this.configService?.get<string>("RBAC_MISMATCH_ALERT_WEBHOOK_URL"),
    );
  }

  private async sendMismatchAlert(
    mismatchId: number,
    input: {
      userId: number | null;
      mode: RbacResolverMode;
      legacyAllowed: boolean;
      dynamicAllowed: boolean;
      requiredPermissions: RequiredPermission[];
      method: string | null;
      path: string | null;
    },
  ): Promise<void> {
    const errors: string[] = [];
    let sent = false;

    const emailTo = this.configService?.get<string>("RBAC_MISMATCH_ALERT_EMAIL");
    if (emailTo && this.emailService) {
      const ok = await this.emailService.sendMail({
        to: emailTo,
        subject: "RBAC resolver mismatch detected",
        html: `
          <p>RBAC dual/dynamic resolver mismatch was detected.</p>
          <ul>
            <li><strong>User:</strong> ${input.userId ?? "unknown"}</li>
            <li><strong>Mode:</strong> ${input.mode}</li>
            <li><strong>Legacy allowed:</strong> ${input.legacyAllowed}</li>
            <li><strong>Dynamic allowed:</strong> ${input.dynamicAllowed}</li>
            <li><strong>Endpoint:</strong> ${input.method ?? ""} ${input.path ?? ""}</li>
          </ul>
          <pre>${JSON.stringify(input.requiredPermissions, null, 2)}</pre>
        `,
      });

      sent = sent || ok;
      if (!ok) {
        errors.push("email_failed");
      }
    }

    const webhookUrl = this.configService?.get<string>("RBAC_MISMATCH_ALERT_WEBHOOK_URL");
    if (webhookUrl) {
      try {
        const response = await fetch(webhookUrl, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            text: "RBAC resolver mismatch detected",
            userId: input.userId,
            mode: input.mode,
            legacyAllowed: input.legacyAllowed,
            dynamicAllowed: input.dynamicAllowed,
            method: input.method,
            path: input.path,
            requiredPermissions: input.requiredPermissions,
          }),
        });

        if (response.ok) {
          sent = true;
        } else {
          errors.push(`webhook_${response.status}`);
        }
      } catch (error) {
        errors.push(error instanceof Error ? error.message : "webhook_failed");
      }
    }

    await this.mismatchRepository.update(
      { id: mismatchId },
      {
        alertStatus: sent ? "sent" : "failed",
        alertError: sent ? null : errors.join("; ") || "no_alert_channel_succeeded",
      },
    );
  }

  private isDynamicPermission(
    permission: RequiredPermission,
  ): permission is DynamicRequiredPermission {
    return "moduleKey" in permission;
  }

  private isSuperAdminUser(user: any): boolean {
    return user?.isSuperAdmin === true || user?.is_super_admin === true;
  }
}
