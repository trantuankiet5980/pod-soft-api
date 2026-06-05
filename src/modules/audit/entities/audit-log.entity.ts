import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  DeleteDateColumn,
} from "typeorm";
import { User } from "../../users/entities/user.entity";
import { Employee } from "../../employees/entities/employee.entity";

export enum AuditAction {
  CREATE = "CREATE",
  UPDATE = "UPDATE",
  DELETE = "DELETE",
  ACTIVATE = "ACTIVATE",
  TERMINATE = "TERMINATE",
}

@Entity("audit_logs")
export class AuditLog {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ name: "user_id", type: "int", nullable: true })
  userId: number | null;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: "user_id" })
  user: User | null;

  @Column({ name: "employee_id", type: "uuid", nullable: true })
  employeeId: string | null;

  @ManyToOne(() => Employee, { nullable: true, onDelete: "CASCADE" })
  @JoinColumn({ name: "employee_id" })
  employee: Employee | null;

  @Column({ type: "enum", enum: AuditAction })
  action: AuditAction;

  @Column({ type: "varchar", length: 100 })
  entity: string;

  @Column({ name: "entity_id", type: "varchar", length: 100, nullable: true })
  entityId: string | null;

  @Column({ name: "old_data", type: "jsonb", nullable: true })
  oldData: any;

  @Column({ name: "new_data", type: "jsonb", nullable: true })
  newData: any;

  @Column({ name: "ip_address", type: "varchar", length: 50, nullable: true })
  ipAddress: string | null;

  @Column({ name: "user_agent", type: "text", nullable: true })
  userAgent: string | null;

  @Column({ name: "actor_name", type: "varchar", length: 100, nullable: true })
  actorName: string | null;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @Column({ name: 'is_deleted', default: false })
  isDeleted: boolean;

  @DeleteDateColumn({ name: 'deleted_at' })
  deletedAt: Date;
}
