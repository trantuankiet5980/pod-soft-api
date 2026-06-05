import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from "typeorm";
import { User } from "../../users/entities/user.entity";
import { LeaveType } from "./leave-type.entity";

@Entity("leave_balances")
@Index(["userId", "leaveTypeId", "year"], { unique: true })
export class LeaveBalance {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "user_id", type: "int" })
  userId: number;

  @Column({ name: "leave_type_id", type: "int" })
  leaveTypeId: number;

  @Column({ type: "int" })
  year: number;

  @Column({ name: "total_days", type: "decimal", precision: 5, scale: 2 })
  totalDays: number;

  @Column({ name: "used_days", type: "decimal", precision: 5, scale: 2, default: 0 })
  usedDays: number;

  @Column({ name: "remaining_days", type: "decimal", precision: 5, scale: 2 })
  remainingDays: number;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id" })
  user: User;

  @ManyToOne(() => LeaveType, (leaveType) => leaveType.balances, { onDelete: "CASCADE" })
  @JoinColumn({ name: "leave_type_id" })
  leaveType: LeaveType;
}
