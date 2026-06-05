import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToOne,
  OneToMany,
  JoinColumn,
  DeleteDateColumn,
} from "typeorm";
import { User } from "../../users/entities/user.entity";
import { Contract } from "../../contracts/entities/contract.entity";
// Assuming you might have Department and Position entities later.
// We'll use simple IDs for now if they are just numbers/strings.

export enum EmployeeStatus {
  ACTIVE = "ACTIVE",
  PROBATION = "PROBATION",
  ON_LEAVE = "ON_LEAVE",
  RESIGNED = "RESIGNED",
  TERMINATED = "TERMINATED",
  SUSPENDED = "SUSPENDED",
}

export enum Gender {
  MALE = "MALE",
  FEMALE = "FEMALE",
  OTHER = "OTHER",
}

@Entity("employees")
export class Employee {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ name: "employee_code", unique: true, length: 50 })
  employeeCode: string;

  @Column({ name: "user_id", type: "int", nullable: true })
  userId: number | null;

  @OneToOne(() => User, { nullable: true })
  @JoinColumn({ name: "user_id" })
  user: User;

  // === NHÓM A: ĐỊNH DANH ===
  @Column({ name: "full_name", length: 100 })
  fullName: string;

  @Column({ name: "name_no_accent", length: 100, nullable: true })
  nameNoAccent: string;

  @Column({ type: "enum", enum: Gender, default: Gender.OTHER })
  gender: Gender;

  @Column({ name: "date_of_birth", type: "date", nullable: true })
  dateOfBirth: Date | null;

  // === NHÓM B: ĐỊA CHỈ & LIÊN LẠC ===
  @Column({ name: "permanent_address", type: "text", nullable: true })
  permanentAddress: string | null;

  @Column({ name: "current_address", type: "text", nullable: true })
  currentAddress: string | null;

  @Column({ type: "varchar", length: 20, nullable: true })
  phone: string | null;

  // === NHÓM C: CCCD ===
  @Column({ name: "national_id", type: "varchar", length: 20, nullable: true })
  nationalId: string | null;

  @Column({ name: "national_id_date", type: "date", nullable: true })
  nationalIdDate: Date | null;

  @Column({ name: "national_id_place", type: "varchar", length: 100, nullable: true })
  nationalIdPlace: string | null;

  // === NHÓM D: CÔNG VIỆC ===
  @Column({ name: "department_id", type: "int", nullable: true })
  departmentId: number | null;

  @Column({ name: "position_id", type: "int", nullable: true })
  positionId: number | null;

  @Column({ name: "team_manager_id", type: "uuid", nullable: true })
  teamManagerId: string | null;

  @Column({ name: "job_description", type: "text", nullable: true })
  jobDescription: string | null;

  @Column({ name: "start_date", type: "date", nullable: true })
  startDate: Date | null;

  @Column({ name: "resign_date", type: "date", nullable: true })
  resignDate: Date | null;

  @Column({ type: "enum", enum: EmployeeStatus, default: EmployeeStatus.PROBATION })
  status: EmployeeStatus;

  // === NHÓM G: NGÂN HÀNG & THUẾ ===
  @Column({ name: "bank_account", type: "varchar", length: 50, nullable: true })
  bankAccount: string | null;

  @Column({ name: "bank_branch", type: "varchar", length: 100, nullable: true })
  bankBranch: string | null;

  @Column({ name: "tax_code", type: "varchar", length: 50, nullable: true })
  taxCode: string | null;

  @Column({ name: "insurance_code", type: "varchar", length: 50, nullable: true })
  insuranceCode: string | null;

  // === NHÓM H: EMAIL ===
  @Column({ name: "company_email", type: "varchar", length: 100, nullable: true })
  companyEmail: string | null;

  @Column({ name: "personal_email", type: "varchar", length: 100, nullable: true })
  personalEmail: string | null;

  // === NHÓM J: HỒ SƠ ===
  @Column({ name: "hr_docs_submitted", type: "jsonb", default: {} })
  hrDocsSubmitted: any;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;

  @Column({ name: 'is_deleted', default: false })
  isDeleted: boolean;

  @DeleteDateColumn({ name: 'deleted_at' })
  deletedAt: Date;

  // Relations
  @OneToMany(() => Contract, (contract) => contract.employee)
  contracts: Contract[];
}
