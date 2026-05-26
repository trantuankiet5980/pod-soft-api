import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  OneToMany,
  OneToOne,
  ManyToOne,
  ManyToMany,
  JoinTable,
  JoinColumn,
} from "typeorm";
import { ActivityLog } from "./activity-log.entity";
import { UserNavPreference } from "./user-nav-preference.entity";
import { Group } from "../../authorization/entities/group.entity";
import { Role } from "../../authorization/entities/role.entity";
import { Department } from "./department.entity";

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

  @Column({ name: "is_super_admin", type: "boolean", default: false })
  isSuperAdmin: boolean;

  @Column({ name: "bank_name", type: "varchar", length: 100, nullable: true })
  bankName: string | null;

  @Column({ name: "bank_account_number", type: "varchar", length: 50, nullable: true })
  bankAccountNumber: string | null;

  @Column({ name: "bank_account_name", type: "varchar", length: 100, nullable: true })
  bankAccountName: string | null;

  @Column({ name: "date_of_birth", type: "date", nullable: true })
  dateOfBirth: Date | null;

  @Column({ type: "varchar", length: 255, nullable: true })
  address: string | null;

  @Column({ name: "citizen_id", type: "varchar", length: 20, default: "" })
  citizenId: string;

  @ManyToOne(() => Department, (dept) => dept.users, { nullable: true })
  @JoinColumn({ name: "department_id" })
  department: Department;

  @Column({ name: "department_id", nullable: true })
  departmentId: number | null;

  @Column({ type: "varchar", length: 100, default: "" })
  position: string;

  @Column({ name: "supervisor_id", type: "int", nullable: true })
  supervisorId: number | null;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: "supervisor_id" })
  supervisor: User;

  @ManyToMany(() => Group, (group) => group.users)
  groups: Group[];

  @ManyToMany(() => Role)
  @JoinTable({
    name: "user_roles",
    joinColumn: { name: "user_id", referencedColumnName: "id" },
    inverseJoinColumn: { name: "role_id", referencedColumnName: "id" },
  })
  roles: Role[];

  @OneToMany(() => ActivityLog, (log) => log.user)
  activityLogs: ActivityLog[];

  @OneToOne(() => UserNavPreference, (pref) => pref.user)
  navPreference: UserNavPreference;
}
