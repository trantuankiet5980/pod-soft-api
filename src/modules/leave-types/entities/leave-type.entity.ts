import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  OneToOne,
} from "typeorm";
import { LeavePolicy } from "./leave-policy.entity";
import { LeaveBalance } from "./leave-balance.entity";
import { LeaveTypeApprovalConfig } from "./leave-type-approval-config.entity";

@Entity("leave_types")
export class LeaveType {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: "varchar", unique: true })
  name: string;

  @Column({ type: "varchar", unique: true })
  code: string;

  @Column({ name: "approval_catalog_code", type: "varchar", nullable: true })
  approvalCatalogCode: string | null;

  @Column({ name: "default_days", type: "decimal", precision: 5, scale: 2, default: 12 })
  defaultDays: number;

  @Column({ name: "is_paid", type: "boolean", default: true })
  isPaid: boolean;

  @Column({ name: "is_active", type: "boolean", default: true })
  isActive: boolean;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;

  @OneToOne(() => LeavePolicy, (policy) => policy.leaveType)
  policy: LeavePolicy;

  @OneToOne(() => LeaveTypeApprovalConfig, (config) => config.leaveType)
  approvalConfig: LeaveTypeApprovalConfig;

  @OneToMany(() => LeaveBalance, (balance) => balance.leaveType)
  balances: LeaveBalance[];
}
