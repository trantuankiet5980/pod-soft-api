import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  ManyToOne,
  JoinColumn,
} from "typeorm";
import { User } from "../../users/entities/user.entity";

@Entity("import_history")
export class ImportHistory {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "file_name", length: 255, nullable: true })
  fileName: string;

  @CreateDateColumn({ name: "upload_date" })
  uploadDate: Date;

  @Column({ name: "uploaded_by", nullable: true })
  uploadedById: number;

  @ManyToOne(() => User)
  @JoinColumn({ name: "uploaded_by" })
  uploadedBy: User;

  @Column({ length: 20, nullable: true })
  status: string;

  @Column({ name: "is_deleted", default: false })
  isDeleted: boolean;

  @DeleteDateColumn({ name: "deleted_at" })
  deletedAt: Date;
}
