import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  OneToOne,
  JoinColumn,
} from "typeorm";
import { User } from "./user.entity";

@Entity("user_nav_preferences")
export class UserNavPreference {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "user_id", unique: true })
  userId: number;

  @Column({ name: "nav_order", type: "jsonb", default: { manager: [], employee: [], global: [] } })
  navOrder: { manager: string[]; employee: string[]; global?: string[]; subItems?: Record<string, string[]> };

  @Column({ name: "is_deleted", default: false })
  isDeleted: boolean;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;

  @DeleteDateColumn({ name: "deleted_at" })
  deletedAt: Date;

  @OneToOne(() => User)
  @JoinColumn({ name: "user_id" })
  user: User;
}

