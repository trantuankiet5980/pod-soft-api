import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from "typeorm";

@Entity("rbac_resolver_mismatches")
export class RbacResolverMismatch {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "user_id", type: "int", nullable: true })
  userId: number | null;

  @Column({ type: "varchar", length: 20 })
  mode: string;

  @Column({ name: "legacy_allowed", type: "boolean" })
  legacyAllowed: boolean;

  @Column({ name: "dynamic_allowed", type: "boolean" })
  dynamicAllowed: boolean;

  @Column({ type: "varchar", length: 16, nullable: true })
  method: string | null;

  @Column({ type: "varchar", length: 500, nullable: true })
  path: string | null;

  @Column({ name: "required_permissions", type: "jsonb" })
  requiredPermissions: Record<string, unknown>[];

  @Column({ name: "alert_status", type: "varchar", length: 20, default: "pending" })
  alertStatus: "pending" | "sent" | "failed" | "skipped";

  @Column({ name: "alert_error", type: "text", nullable: true })
  alertError: string | null;

  @Column({ name: "is_deleted", default: false })
  isDeleted: boolean;

  @DeleteDateColumn({ name: "deleted_at" })
  deletedAt: Date | null;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;
}
