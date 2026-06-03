import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from "typeorm";
import { FinanceDocumentApprovalTarget } from "./finance-document-approval-target.entity";
import { FinanceDocCategory } from "../../finance-documents/enums/finance-doc-category.enum";
import { FinanceBaseKind } from "../../finance-documents/enums/finance-base-kind.enum";

@Entity("finance_document_types")
export class FinanceDocumentType {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: "varchar", unique: true })
  code: string;

  @Column({ name: "catalog_code", type: "varchar", unique: true, nullable: true })
  catalogCode: string | null;

  @Column({ type: "varchar" })
  name: string;

  @Column({ type: "text", nullable: true })
  description: string | null;

  @Column({ type: "enum", enum: FinanceDocCategory })
  category: FinanceDocCategory;

  @Column({ name: "base_kind", type: "enum", enum: FinanceBaseKind })
  baseKind: FinanceBaseKind;

  @Column({ name: "creator_roles", type: "jsonb", default: [] })
  creatorRoles: string[];

  @Column({ name: "required_approval_count", type: "int", default: 1 })
  requiredApprovalCount: number;

  @Column({ name: "is_active", type: "boolean", default: true })
  isActive: boolean;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;

  @OneToMany(() => FinanceDocumentApprovalTarget, (target) => target.type)
  approvalTargets: FinanceDocumentApprovalTarget[];
}
