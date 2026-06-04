import { BadRequestException, Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { RbacAuditLog } from "../entities/rbac-audit-log.entity";

export interface WriteRbacAuditLogInput {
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
export class RbacAuditService {
  constructor(
    @InjectRepository(RbacAuditLog)
    private readonly rbacAuditLogRepository: Repository<RbacAuditLog>,
  ) {}

  async write(input: WriteRbacAuditLogInput): Promise<RbacAuditLog> {
    const reason = input.reason?.trim();
    if (!reason) {
      throw new BadRequestException("reason is required for RBAC changes");
    }

    const log = this.rbacAuditLogRepository.create({
      userId: input.userId ?? null,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId == null ? null : String(input.entityId),
      oldValue: input.oldValue ?? null,
      newValue: input.newValue ?? null,
      reason,
      ipAddress: input.ipAddress ?? null,
      userAgent: input.userAgent ?? null,
    });

    return this.rbacAuditLogRepository.save(log);
  }

  async findLatest(limit = 100): Promise<RbacAuditLog[]> {
    return this.rbacAuditLogRepository.find({
      order: { createdAt: "DESC" },
      take: Math.min(Math.max(limit, 1), 500),
      relations: ["user"],
    });
  }
}
