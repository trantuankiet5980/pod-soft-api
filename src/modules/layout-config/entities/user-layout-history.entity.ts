import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from "typeorm";
import { User } from "../../users/entities/user.entity";
import { LayoutComponentConfig } from "./user-layout-config.entity";

@Entity("user_layout_history")
@Index("idx_user_layout_history_user_screen_created", [
  "userId",
  "screenKey",
  "createdAt",
])
export class UserLayoutHistory {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ name: "user_id" })
  userId: number;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id" })
  user: User;

  @Column({ name: "screen_key", length: 80 })
  screenKey: string;

  @Column({ name: "scope_key", length: 80, default: "default" })
  scopeKey: string;

  @Column({ name: "layout_snapshot", type: "jsonb" })
  layoutSnapshot: LayoutComponentConfig[];

  @Column({ name: "changed_by", length: 50, default: "user" })
  changedBy: string;

  @Column({ name: "is_deleted", default: false })
  isDeleted: boolean;

  @DeleteDateColumn({ name: "deleted_at" })
  deletedAt: Date | null;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;
}
