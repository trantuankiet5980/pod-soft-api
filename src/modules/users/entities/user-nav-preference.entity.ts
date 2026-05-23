import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  UpdateDateColumn,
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

  @Column({ name: "nav_order", type: "jsonb", default: { manager: [], employee: [] } })
  navOrder: { manager: string[]; employee: string[] };

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;

  @OneToOne(() => User)
  @JoinColumn({ name: "user_id" })
  user: User;
}
