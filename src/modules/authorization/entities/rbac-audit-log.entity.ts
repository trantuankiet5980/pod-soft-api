import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from "typeorm";
import { User } from "../../users/entities/user.entity";

@Entity("rbac_audit_logs")
export class RbacAuditLog {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "user_id", type: "int", nullable: true })
  userId: number | null;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: "user_id" })
  user: User | null;

  @Column({ type: "varchar", length: 80 })
  action: string;

  @Column({ name: "entity_type", type: "varchar", length: 80 })
  entityType: string;

  @Column({ name: "entity_id", type: "varchar", length: 80, nullable: true })
  entityId: string | null;

  @Column({ name: "old_value", type: "jsonb", nullable: true })
  oldValue: Record<string, unknown> | null;

  @Column({ name: "new_value", type: "jsonb", nullable: true })
  newValue: Record<string, unknown> | null;

  @Column({ type: "varchar", length: 500 })
  reason: string;

  @Column({ name: "ip_address", type: "varchar", length: 45, nullable: true })
  ipAddress: string | null;

  @Column({ name: "user_agent", type: "varchar", length: 255, nullable: true })
  userAgent: string | null;

  @Column({ name: "is_deleted", default: false })
  isDeleted: boolean;

  @DeleteDateColumn({ name: "deleted_at" })
  deletedAt: Date | null;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;
}
