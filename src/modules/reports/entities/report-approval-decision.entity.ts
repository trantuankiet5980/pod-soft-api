import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from "typeorm";
import { Report } from "./report.entity";
import { User } from "../../users/entities/user.entity";

@Entity("report_approval_decisions")
@Index(["reportId", "step", "userId"], { unique: true })
@Index(["reportId"])
@Index(["userId"])
export class ReportApprovalDecision {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "report_id", type: "int" })
  reportId: number;

  @Column({ type: "int" })
  step: number;

  @Column({ name: "user_id", type: "int" })
  userId: number;

  @Column({ name: "actor_role", type: "varchar" })
  actorRole: string;

  @Column({ type: "varchar" })
  decision: string;

  @Column({ type: "text", nullable: true })
  comment: string | null;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @ManyToOne(() => Report, (report) => report.approvalDecisions, { onDelete: "CASCADE" })
  @JoinColumn({ name: "report_id" })
  report: Report;

  @ManyToOne(() => User)
  @JoinColumn({ name: "user_id" })
  user: User;
}
