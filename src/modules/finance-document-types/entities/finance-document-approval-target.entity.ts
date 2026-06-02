import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from "typeorm";
import { FinanceDocumentType } from "./finance-document-type.entity";
import { FinanceApprovalTargetType } from "../../finance-documents/enums/finance-approval-target-type.enum";

@Entity("finance_document_approval_targets")
export class FinanceDocumentApprovalTarget {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "type_id", type: "int" })
  typeId: number;

  @Column({ name: "target_type", type: "enum", enum: FinanceApprovalTargetType })
  targetType: FinanceApprovalTargetType;

  @Column({ type: "varchar", nullable: true })
  role: string | null;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @ManyToOne(() => FinanceDocumentType, (type) => type.approvalTargets, { onDelete: "CASCADE" })
  @JoinColumn({ name: "type_id" })
  type: FinanceDocumentType;
}
