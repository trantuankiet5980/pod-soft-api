import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  DeleteDateColumn,
} from "typeorm";
import { Employee } from "../../employees/entities/employee.entity";
import { Contract } from "./contract.entity";
import { User } from "../../users/entities/user.entity";

export enum DocumentType {
  CONTRACT_PROBATION = "CONTRACT_PROBATION",
  CONTRACT_OFFICIAL = "CONTRACT_OFFICIAL",
  CONTRACT_INTERN = "CONTRACT_INTERN",
  NDA = "NDA",
}

@Entity("generated_documents")
export class GeneratedDocument {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ name: "employee_id", type: "uuid" })
  employeeId: string;

  @ManyToOne(() => Employee)
  @JoinColumn({ name: "employee_id" })
  employee: Employee;

  @Column({ name: "contract_id", type: "uuid", nullable: true })
  contractId: string | null;

  @ManyToOne(() => Contract, { nullable: true, onDelete: "CASCADE" })
  @JoinColumn({ name: "contract_id" })
  contract: Contract | null;

  @Column({ type: "enum", enum: DocumentType })
  type: DocumentType;

  @Column({ name: "file_name", type: "varchar", length: 255 })
  fileName: string;

  @Column({ name: "file_path", type: "varchar", length: 500, nullable: true })
  filePath: string | null;

  @Column({ name: "generated_by", type: "int" })
  generatedBy: number;

  @ManyToOne(() => User)
  @JoinColumn({ name: "generated_by" })
  generatedByUser: User;

  @CreateDateColumn({ name: "generated_at" })
  generatedAt: Date;

  @Column({ type: "jsonb", default: {} })
  metadata: any;

  @Column({ name: 'is_deleted', default: false })
  isDeleted: boolean;

  @DeleteDateColumn({ name: 'deleted_at' })
  deletedAt: Date;
}
