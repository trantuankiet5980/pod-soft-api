import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToOne,
  OneToMany,
  JoinColumn,
} from "typeorm";
import { LeaveType } from "./leave-type.entity";
import { LeaveTypeApprovalTarget } from "./leave-type-approval-target.entity";

@Entity("leave_type_approval_configs")
export class LeaveTypeApprovalConfig {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "leave_type_id", type: "int", unique: true })
  leaveTypeId: number;

  @Column({ name: "required_approval_count", type: "int", default: 2 })
  requiredApprovalCount: number;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;

  @OneToOne(() => LeaveType, (leaveType) => leaveType.approvalConfig, { onDelete: "CASCADE" })
  @JoinColumn({ name: "leave_type_id" })
  leaveType: LeaveType;

  @OneToMany(() => LeaveTypeApprovalTarget, (target) => target.config)
  approvalTargets: LeaveTypeApprovalTarget[];
}
