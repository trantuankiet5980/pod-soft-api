import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from "typeorm";
import { FinanceDocument } from "./finance-document.entity";

@Entity("finance_document_attachments")
@Index(["documentId"])
export class FinanceDocumentAttachment {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "document_id", type: "int" })
  documentId: number;

  @Column({ name: "file_name", type: "varchar" })
  fileName: string;

  @Column({ name: "file_path", type: "varchar" })
  filePath: string;

  @Column({ name: "file_size", type: "int" })
  fileSize: number;

  @Column({ name: "mime_type", type: "varchar", nullable: true })
  mimeType: string | null;

  @Column({ name: "uploaded_by", type: "int" })
  uploadedBy: number;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @ManyToOne(() => FinanceDocument, (document) => document.attachments, { onDelete: "CASCADE" })
  @JoinColumn({ name: "document_id" })
  document: FinanceDocument;
}
