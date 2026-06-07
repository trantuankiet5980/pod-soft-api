import { BadRequestException, Injectable } from "@nestjs/common";
import { SystemLog } from "../../system-logs/entities/system-log.entity";
import { SystemLogsService } from "../../system-logs/system-logs.service";

export interface WriteRbacChangeLogInput {
  userId?: number | null;
  action: string;
  entityType: string;
  entityId?: string | number | null;
  oldValue?: Record<string, unknown> | null;
  newValue?: Record<string, unknown> | null;
  reason: string;
  ipAddress?: string | null;
  userAgent?: string | null;
}

@Injectable()
export class RbacChangeLogService {
  constructor(private readonly systemLogsService: SystemLogsService) {}

  async write(input: WriteRbacChangeLogInput): Promise<SystemLog> {
    const reason = input.reason?.trim();
    if (!reason) {
      throw new BadRequestException("reason is required for RBAC changes");
    }

    return this.systemLogsService.createLog(
      input.userId ?? null,
      "Users & Roles",
      "RBAC",
      input.action,
      {
        entity: input.entityType,
        entityId: input.entityId ?? null,
        oldData: input.oldValue ?? null,
        newData: input.newValue ?? null,
        metadata: { reason },
        ipAddress: input.ipAddress ?? null,
        userAgent: input.userAgent ?? null,
      },
    );
  }

  async findLatest(limit = 100) {
    const logs = await this.systemLogsService.findLatestByFeature("RBAC", limit);
    return logs.map((log) => ({
      id: log.id,
      action: log.action,
      entityType: log.entity ?? "RBAC",
      entityId: log.entityId,
      oldValue: log.oldData,
      newValue: log.newData,
      reason: String(log.metadata?.reason ?? ""),
      ipAddress: log.ipAddress,
      userAgent: log.userAgent,
      createdAt: log.createdAt,
      user: log.user,
    }));
  }
}
