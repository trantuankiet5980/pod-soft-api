import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from "typeorm";
import { LeaveTypeApprovalConfig } from "./leave-type-approval-config.entity";

@Entity("leave_type_approval_targets")
export class LeaveTypeApprovalTarget {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "config_id", type: "int" })
  configId: number;

  @Column({ name: "target_type", type: "varchar" })
  targetType: string;

  @Column({ type: "varchar", nullable: true })
  role: string | null;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @ManyToOne(() => LeaveTypeApprovalConfig, (config) => config.approvalTargets, { onDelete: "CASCADE" })
  @JoinColumn({ name: "config_id" })
  config: LeaveTypeApprovalConfig;
}
