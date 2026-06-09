import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, DeleteDateColumn, ManyToOne, JoinColumn } from "typeorm";
import { TaskWorkspace } from "./task-workspace.entity";

@Entity("task_labels")
export class TaskLabel {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 100 })
  name: string;

  @Column({ length: 20 })
  color: string;

  @Column({ name: "workspace_id" })
  workspaceId: number;

  @ManyToOne(() => TaskWorkspace)
  @JoinColumn({ name: "workspace_id" })
  workspace: TaskWorkspace;

  @Column({ name: "is_deleted", default: false })
  isDeleted: boolean;

  @DeleteDateColumn({ name: "deleted_at" })
  deletedAt: Date;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;
}
