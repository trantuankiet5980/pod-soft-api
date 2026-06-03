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
import { User } from "../../users/entities/user.entity";

@Entity("finance_document_decisions")
@Index(["documentId", "step", "userId"], { unique: true })
@Index(["documentId", "decision"])
export class FinanceDocumentDecision {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "document_id", type: "int" })
  documentId: number;

  @Column({ type: "int", default: 1 })
  step: number;

  @Column({ name: "user_id", type: "int" })
  userId: number;

  @Column({ name: "actor_role", type: "varchar" })
  actorRole: string;

  @Column({ type: "varchar" })
  decision: string;

  @Column({ type: "text", nullable: true })
  comment: string | null;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @ManyToOne(() => FinanceDocument, (document) => document.decisions, { onDelete: "CASCADE" })
  @JoinColumn({ name: "document_id" })
  document: FinanceDocument;

  @ManyToOne(() => User)
  @JoinColumn({ name: "user_id" })
  user: User;
}
