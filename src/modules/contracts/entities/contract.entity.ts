import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from "typeorm";
import { Employee } from "../../employees/entities/employee.entity";
import { ContractAnnex } from "./contract-annex.entity";

export enum ContractType {
  PROBATION = "PROBATION",
  DEFINITE_TERM = "DEFINITE_TERM",
  INDEFINITE_TERM = "INDEFINITE_TERM",
  SEASONAL = "SEASONAL",
  PART_TIME = "PART_TIME",
  INTERN = "INTERN",
}

export enum ContractStatus {
  DRAFT = "DRAFT",
  ACTIVE = "ACTIVE",
  EXPIRED = "EXPIRED",
  TERMINATED = "TERMINATED",
}

@Entity("contracts")
export class Contract {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ name: "employee_id", type: "uuid" })
  employeeId: string;

  @ManyToOne(() => Employee, (employee) => employee.contracts, { onDelete: "CASCADE" })
  @JoinColumn({ name: "employee_id" })
  employee: Employee;

  @Column({ name: "contract_no", type: "varchar", length: 100, nullable: true })
  contractNo: string | null;

  @Column({ name: "probation_no", type: "varchar", length: 100, nullable: true })
  probationNo: string | null;

  @Column({ type: "enum", enum: ContractType })
  type: ContractType;

  @Column({ type: "enum", enum: ContractStatus, default: ContractStatus.DRAFT })
  status: ContractStatus;

  @Column({ name: "probation_from", type: "date", nullable: true })
  probationFrom: Date | null;

  @Column({ name: "probation_to", type: "date", nullable: true })
  probationTo: Date | null;

  @Column({ name: "official_from", type: "date", nullable: true })
  officialFrom: Date | null;

  @Column({ name: "official_to", type: "date", nullable: true })
  officialTo: Date | null;

  @Column({ name: "base_salary", type: "numeric", precision: 15, scale: 2, nullable: true })
  baseSalary: number | null;

  @Column({ name: "meal_allowance", type: "numeric", precision: 15, scale: 2, nullable: true })
  mealAllowance: number | null;

  @Column({ name: "housing_allowance", type: "numeric", precision: 15, scale: 2, nullable: true })
  housingAllowance: number | null;

  @Column({ name: "phone_allowance", type: "numeric", precision: 15, scale: 2, nullable: true })
  phoneAllowance: number | null;

  @Column({ name: "fuel_allowance", type: "numeric", precision: 15, scale: 2, nullable: true })
  fuelAllowance: number | null;

  @Column({ name: "perf_allowance", type: "numeric", precision: 15, scale: 2, nullable: true })
  perfAllowance: number | null;

  @Column({ name: "kpi_amount", type: "numeric", precision: 15, scale: 2, nullable: true })
  kpiAmount: number | null;

  @Column({ type: "text", nullable: true })
  notes: string | null;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;

  @Column({ name: "is_deleted", type: "boolean", default: false })
  isDeleted: boolean;

  @Column({ name: "deleted_at", type: "timestamp", nullable: true })
  deletedAt: Date | null;

  // Relations
  @OneToMany(() => ContractAnnex, (annex) => annex.contract)
  annexes: ContractAnnex[];
}
