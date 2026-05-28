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
  JoinColumn,
} from "typeorm";
import { ActivityLog } from "./activity-log.entity";
import { UserNavPreference } from "./user-nav-preference.entity";
import { Group } from "../../authorization/entities/group.entity";
import { UserRole as UserRoleEntity } from "../../authorization/entities/user-role.entity";
import { Department } from "./department.entity";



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

  @Column({ type: "varchar", length: 100, nullable: true })
  department: string | null;

  @Column({ name: "department_id", type: "int", nullable: true })
  departmentId: number | null;

  @ManyToOne(() => Department, department => department.users, { nullable: true, createForeignKeyConstraints: false })
  @JoinColumn({ name: "department_id" })
  departmentObj: Department;

  @Column({ type: "varchar", length: 100, default: "" })
  position: string;

  @Column({ name: "supervisor_id", type: "int", nullable: true })
  supervisorId: number | null;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: "supervisor_id" })
  supervisor: User;

  @ManyToMany(() => Group, (group) => group.users)
  groups: Group[];

  @OneToMany(() => UserRoleEntity, userRole => userRole.user)
  userRoles: UserRoleEntity[];

  @OneToMany(() => ActivityLog, (log) => log.user)
  activityLogs: ActivityLog[];

  @OneToOne(() => UserNavPreference, (pref) => pref.user)
  navPreference: UserNavPreference;

  /**
   * Computed getter — NOT a DB column.
   * Derives the effective role from user_roles (direct) and groups → group_roles (indirect).
   * Priority: admin > staff/employee.
   */
  get role(): string {
    if (this.isSuperAdmin) return 'Admin';

    // Check direct roles
    if (this.userRoles?.some(ur => ur.role?.type === 'admin')) return 'Admin';

    // Check group roles
    if (this.groups?.some(g =>
      (g as any).groupRoles?.some((gr: any) => gr.role?.type === 'admin')
    )) return 'Admin';

    return 'Employee';
  }
}
