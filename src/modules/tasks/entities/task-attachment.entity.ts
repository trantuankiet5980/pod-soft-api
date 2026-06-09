import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, DeleteDateColumn, ManyToOne, JoinColumn } from "typeorm";
import { User } from "../../users/entities/user.entity";
import { Task } from "./task.entity";

@Entity("task_attachments")
export class TaskAttachment {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "file_name", length: 255 })
  fileName: string;

  @Column({ name: "file_url", type: "text" })
  fileUrl: string;

  @Column({ name: "public_id", length: 255 })
  publicId: string;

  @Column({ name: "file_type", length: 50 })
  fileType: string;

  @Column({ name: "file_size", type: "int", nullable: true })
  fileSize: number;

  @Column({ name: "is_cover", default: false })
  isCover: boolean;

  @Column({ name: "task_id" })
  taskId: number;

  @ManyToOne(() => Task)
  @JoinColumn({ name: "task_id" })
  task: Task;

  @Column({ name: "uploaded_by_id" })
  uploadedById: number;

  @ManyToOne(() => User)
  @JoinColumn({ name: "uploaded_by_id" })
  uploadedBy: User;

  @Column({ name: "is_deleted", default: false })
  isDeleted: boolean;

  @DeleteDateColumn({ name: "deleted_at" })
  deletedAt: Date;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;
}
