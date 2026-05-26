import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";
import { User } from "../../users/entities/user.entity";

export interface LayoutComponentConfig {
  id: string;
  visible: boolean;
  order: number;
  config?: Record<string, unknown>;
}

@Entity("user_layout_configs")
@Index("uq_user_layout_configs_user_screen_scope", [
  "userId",
  "screenKey",
  "scopeKey",
], { unique: true, where: "is_deleted = false" })
@Index("idx_user_layout_configs_user_screen", ["userId", "screenKey"])
export class UserLayoutConfig {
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

  @Column({ type: "jsonb", default: () => "'[]'::jsonb" })
  layout: LayoutComponentConfig[];

  @Column({ type: "jsonb", nullable: true })
  meta: Record<string, unknown> | null;

  @Column({ default: 1 })
  version: number;

  @Column({ name: "is_deleted", default: false })
  isDeleted: boolean;

  @DeleteDateColumn({ name: "deleted_at" })
  deletedAt: Date | null;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;
}
