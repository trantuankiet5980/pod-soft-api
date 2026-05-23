import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  OneToMany,
  OneToOne,
  JoinColumn,
} from "typeorm";
import { ActivityLog } from "./activity-log.entity";
import { UserNavPreference } from "./user-nav-preference.entity";

export enum UserRole {
  ADMIN = "Admin",
  MANAGER = "Manager",
  EMPLOYEE = "Employee",
}

@Entity("users")
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true, length: 50 })
  username: string;

  @Column({ unique: true, length: 100, nullable: true })
  email: string;

  @Column({ name: "avatar_url", type: "text", nullable: true })
  avatarUrl: string;

  @Column({ name: "password_hash", type: "text", select: false })
  passwordHash: string;

  @Column({ name: "full_name", length: 100, nullable: true })
  fullName: string;

  @Column({ type: "varchar", length: 20, nullable: true })
  role: UserRole;

  @Column({ name: "is_deleted", default: false })
  isDeleted: boolean;

  @DeleteDateColumn({ name: "deleted_at" })
  deletedAt: Date;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @OneToMany(() => ActivityLog, (log) => log.user)
  activityLogs: ActivityLog[];

  @OneToOne(() => UserNavPreference, (pref) => pref.user)
  navPreference: UserNavPreference;
}
