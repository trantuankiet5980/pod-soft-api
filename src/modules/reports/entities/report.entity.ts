import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
  Index,
} from "typeorm";
import { User } from "../../users/entities/user.entity";
import { LeaveType } from "../../leave-types/entities/leave-type.entity";
import { ReportActivity } from "./report-activity.entity";
import { ReportApprovalDecision } from "./report-approval-decision.entity";
import { ReportType } from "../enums/report-type.enum";
import { ReportStatus } from "../enums/report-status.enum";

@Entity("reports")
@Index(["userId", "status"])
@Index(["status"])
export class Report {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "user_id", type: "int" })
  userId: number;

  @Column({ type: "enum", enum: ReportType })
  type: ReportType;

  @Column({ type: "enum", enum: ReportStatus, default: ReportStatus.DRAFT })
  status: ReportStatus;

  @Column({ name: "submitted_at", type: "timestamp", nullable: true })
  submittedAt: Date | null;

  @Column({ name: "l1_approver_id", type: "int", nullable: true })
  l1ApproverId: number | null;

  @Column({ name: "l1_approved_at", type: "timestamp", nullable: true })
  l1ApprovedAt: Date | null;

  @Column({ name: "l2_approver_id", type: "int", nullable: true })
  l2ApproverId: number | null;

  @Column({ name: "l2_approved_at", type: "timestamp", nullable: true })
  l2ApprovedAt: Date | null;

  @Column({ name: "return_reason", type: "text", nullable: true })
  returnReason: string | null;

  @Column({ name: "closed_at", type: "timestamp", nullable: true })
  closedAt: Date | null;

  @Column({ name: "start_date", type: "timestamp" })
  startDate: Date;

  @Column({ name: "end_date", type: "timestamp" })
  endDate: Date;

  @Column({ type: "text", nullable: true })
  notes: string | null;

  @Column({ type: "jsonb", default: {} })
  payload: any;

  @Column({ name: "payroll_item_id", type: "int", nullable: true, unique: true })
  payrollItemId: number | null;

  @Column({ name: "payroll_period_id", type: "int", nullable: true })
  payrollPeriodId: number | null;

  @Column({ name: "leave_type_id", type: "int", nullable: true })
  leaveTypeId: number | null;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;

  @ManyToOne(() => User)
  @JoinColumn({ name: "user_id" })
  user: User;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: "l1_approver_id" })
  l1Approver: User;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: "l2_approver_id" })
  l2Approver: User;

  @ManyToOne(() => LeaveType, { nullable: true })
  @JoinColumn({ name: "leave_type_id" })
  leaveType: LeaveType;

  @OneToMany(() => ReportActivity, (activity) => activity.report)
  activities: ReportActivity[];

  @OneToMany(() => ReportApprovalDecision, (decision) => decision.report)
  approvalDecisions: ReportApprovalDecision[];
}
