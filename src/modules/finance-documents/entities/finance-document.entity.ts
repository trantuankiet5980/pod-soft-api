import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
  Index,
} from "typeorm";
import { User } from "../../users/entities/user.entity";
import { FinanceDocumentType } from "../../finance-document-types/entities/finance-document-type.entity";
import { FinanceDocumentDecision } from "./finance-document-decision.entity";
import { FinanceDocumentAttachment } from "./finance-document-attachment.entity";
import { FinanceDocStatus } from "../enums/finance-doc-status.enum";

@Entity("finance_documents")
@Index(["userId", "status"])
@Index(["typeId", "status"])
@Index(["createdBy", "status"])
export class FinanceDocument {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "document_no", type: "varchar", unique: true })
  documentNo: string;

  @Column({ name: "type_id", type: "int" })
  typeId: number;

  @Column({ name: "user_id", type: "int", nullable: true })
  userId: number | null;

  @Column({ name: "created_by", type: "int" })
  createdBy: number;

  @Column({ type: "enum", enum: FinanceDocStatus, default: FinanceDocStatus.DRAFT })
  status: FinanceDocStatus;

  @Column({ name: "document_date", type: "timestamp" })
  documentDate: Date;

  @Column({ name: "submitted_at", type: "timestamp", nullable: true })
  submittedAt: Date | null;

  @Column({ name: "approved_at", type: "timestamp", nullable: true })
  approvedAt: Date | null;

  @Column({ name: "rejected_at", type: "timestamp", nullable: true })
  rejectedAt: Date | null;

  @Column({ name: "rejection_reason", type: "text", nullable: true })
  rejectionReason: string | null;

  @Column({ name: "cancelled_at", type: "timestamp", nullable: true })
  cancelledAt: Date | null;

  @Column({ name: "completed_at", type: "timestamp", nullable: true })
  completedAt: Date | null;

  @Column({ type: "decimal", precision: 15, scale: 2 })
  amount: number;

  @Column({ type: "text" })
  reason: string;

  @Column({ type: "text", nullable: true })
  notes: string | null;

  @Column({ type: "jsonb", default: {} })
  payload: any;

  @Column({ name: "linked_document_id", type: "int", nullable: true })
  linkedDocumentId: number | null;

  @Column({ name: "legacy_salary_advance_id", type: "int", unique: true, nullable: true })
  legacySalaryAdvanceId: number | null;

  @Column({ name: "approved_count", type: "int", default: 0 })
  approvedCount: number;

  @Column({ name: "required_approval_count_snapshot", type: "int", default: 0 })
  requiredApprovalCountSnapshot: number;

  @Column({ name: "approval_targets_snapshot", type: "jsonb", default: [] })
  approvalTargetsSnapshot: any[];

  @Column({ name: "approval_workflow_snapshot", type: "jsonb", default: {} })
  approvalWorkflowSnapshot: any;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;

  @ManyToOne(() => FinanceDocumentType)
  @JoinColumn({ name: "type_id" })
  type: FinanceDocumentType;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: "user_id" })
  user: User;

  @ManyToOne(() => User)
  @JoinColumn({ name: "created_by" })
  creator: User;

  @ManyToOne(() => FinanceDocument, (doc) => doc.relatedDocuments, { nullable: true })
  @JoinColumn({ name: "linked_document_id" })
  linkedDocument: FinanceDocument;

  @OneToMany(() => FinanceDocument, (doc) => doc.linkedDocument)
  relatedDocuments: FinanceDocument[];

  @OneToMany(() => FinanceDocumentDecision, (decision) => decision.document)
  decisions: FinanceDocumentDecision[];

  @OneToMany(() => FinanceDocumentAttachment, (attachment) => attachment.document)
  attachments: FinanceDocumentAttachment[];
}
