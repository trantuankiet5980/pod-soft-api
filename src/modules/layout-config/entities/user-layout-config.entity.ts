import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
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
@Unique("uq_user_layout_configs_user_screen_scope", [
  "userId",
  "screenKey",
  "scopeKey",
])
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

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;
}
