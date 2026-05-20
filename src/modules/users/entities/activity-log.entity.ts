import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from "typeorm";
import { User } from "./user.entity";

@Entity("activity_logs")
@Index("idx_activity_logs_user", ["userId", "createdAt"])
export class ActivityLog {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "user_id", nullable: true })
  userId: number;

  @ManyToOne(() => User, (user) => user.activityLogs)
  @JoinColumn({ name: "user_id" })
  user: User;

  @Column({ name: "action_text", type: "text", nullable: true })
  actionText: string;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;
}
