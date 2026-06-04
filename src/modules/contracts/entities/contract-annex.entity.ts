import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  DeleteDateColumn,
} from "typeorm";
import { Contract } from "./contract.entity";

@Entity("contract_annexes")
export class ContractAnnex {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ name: "contract_id", type: "uuid" })
  contractId: string;

  @ManyToOne(() => Contract, (contract) => contract.annexes, { onDelete: "CASCADE" })
  @JoinColumn({ name: "contract_id" })
  contract: Contract;

  @Column({ name: "annex_no", type: "varchar", length: 100 })
  annexNo: string;

  @Column({ name: "effective_date", type: "date" })
  effectiveDate: Date;

  @Column({ type: "text", nullable: true })
  content: string | null;

  @Column({ name: "new_base_salary", type: "numeric", precision: 15, scale: 2, nullable: true })
  newBaseSalary: number | null;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;

  @Column({ name: 'is_deleted', default: false })
  isDeleted: boolean;

  @DeleteDateColumn({ name: 'deleted_at' })
  deletedAt: Date;
}
