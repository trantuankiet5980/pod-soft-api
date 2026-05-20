import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from "typeorm";
import { User } from "../../users/entities/user.entity";

@Entity("import_history")
export class ImportHistory {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "file_name", length: 255, nullable: true })
  fileName: string;

  @Column({ name: "supplier_code", length: 100, nullable: true })
  supplierCode: string;

  @CreateDateColumn({ name: "upload_date" })
  uploadDate: Date;

  @Column({ name: "uploaded_by", nullable: true })
  uploadedById: number;

  @ManyToOne(() => User)
  @JoinColumn({ name: "uploaded_by" })
  uploadedBy: User;

  @Column({ length: 20, nullable: true })
  status: string;

  @Column({ name: "imported_rows", type: "int", default: 0 })
  importedRows: number;

  @Column({ name: "error_count", type: "int", default: 0 })
  errorCount: number;

  @Column({ name: "error_details", type: "jsonb", nullable: true })
  errorDetails: Record<string, unknown>;

  @Column({ name: "is_deleted", default: false })
  isDeleted: boolean;

  @DeleteDateColumn({ name: "deleted_at" })
  deletedAt: Date;
}
