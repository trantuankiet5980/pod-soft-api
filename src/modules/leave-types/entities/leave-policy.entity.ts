import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  UpdateDateColumn,
  OneToOne,
  JoinColumn,
} from "typeorm";
import { LeaveType } from "./leave-type.entity";

@Entity("leave_policies")
export class LeavePolicy {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "leave_type_id", type: "int", unique: true })
  leaveTypeId: number;

  @OneToOne(() => LeaveType, (leaveType) => leaveType.policy, { onDelete: "CASCADE" })
  @JoinColumn({ name: "leave_type_id" })
  leaveType: LeaveType;

  @Column({ name: "reset_type", type: "varchar", default: "ANNUAL" })
  resetType: string;

  @Column({ name: "reset_month", type: "int", default: 1 })
  resetMonth: number;

  @Column({ name: "allow_rollover", type: "boolean", default: false })
  allowRollover: boolean;

  @Column({ name: "max_rollover_days", type: "decimal", precision: 5, scale: 2, default: 0 })
  maxRolloverDays: number;

  @Column({ name: "rollover_expiry_month", type: "int", default: 3 })
  rolloverExpiryMonth: number;

  @Column({ name: "auto_accrue", type: "boolean", default: false })
  autoAccrue: boolean;

  @Column({ name: "accrue_amount", type: "decimal", precision: 5, scale: 2, default: 0 })
  accrueAmount: number;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;
}
