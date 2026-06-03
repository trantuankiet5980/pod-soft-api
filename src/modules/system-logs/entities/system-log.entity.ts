import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from "typeorm";
import { User } from "../../users/entities/user.entity";

@Entity("system_logs")
@Index("idx_system_logs_module_feature", ["module", "feature"])
@Index("idx_system_logs_created_at", ["createdAt"])
export class SystemLog {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "user_id", nullable: true })
  userId: number;

  @ManyToOne(() => User)
  @JoinColumn({ name: "user_id" })
  user: User;

  @Column({ type: "varchar", length: 100 })
  module: string;

  @Column({ type: "varchar", length: 100 })
  feature: string;

  @Column({ type: "varchar", length: 255 })
  action: string;

  @Column({ name: "ip_address", type: "varchar", length: 45, nullable: true })
  ipAddress: string | null;

  @Column({ name: "user_agent", type: "varchar", length: 255, nullable: true })
  userAgent: string | null;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;
}
