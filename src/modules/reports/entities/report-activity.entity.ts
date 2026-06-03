import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from "typeorm";
import { Report } from "./report.entity";
import { User } from "../../users/entities/user.entity";

@Entity("report_activities")
export class ReportActivity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "report_id", type: "int" })
  reportId: number;

  @Column({ name: "actor_id", type: "int" })
  actorId: number;

  @Column({ name: "actor_role", type: "varchar" })
  actorRole: string;

  @Column({ type: "varchar" })
  action: string;

  @Column({ type: "text", nullable: true })
  comment: string | null;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @ManyToOne(() => Report, (report) => report.activities, { onDelete: "CASCADE" })
  @JoinColumn({ name: "report_id" })
  report: Report;

  @ManyToOne(() => User)
  @JoinColumn({ name: "actor_id" })
  actor: User;
}
