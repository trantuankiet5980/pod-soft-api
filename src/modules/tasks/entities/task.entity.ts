import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  ManyToOne,
  JoinColumn,
  OneToMany,
  Index,
  ManyToMany,
  JoinTable,
} from "typeorm";
import { User } from "../../users/entities/user.entity";
import { TaskChecklist } from "./task-checklist.entity";
import { TaskWorkspace } from "./task-workspace.entity";
import { TaskPriority } from "./task-priority.entity";
import { TaskLabel } from "./task-label.entity";
import { TaskComment } from "./task-comment.entity";
import { TaskAttachment } from "./task-attachment.entity";
import { TaskActivity } from "./task-activity.entity";

// Removed TaskStatus enum as we are using dynamic columns per workspace

export enum TaskTag {
  IT = "IT",
  DESIGN = "Design",
  FULFILL = "Fulfill",
}

@Entity("tasks")
@Index("idx_tasks_kanban", ["status"], { where: "is_deleted = false" })
export class Task {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "workspace_id" })
  workspaceId: number;

  @ManyToOne(() => TaskWorkspace, (workspace) => workspace.tasks)
  @JoinColumn({ name: "workspace_id" })
  workspace: TaskWorkspace;

  @Column({ name: "task_code", length: 50, unique: true })
  taskCode: string;

  @Column({ length: 255 })
  title: string;

  @Column({ type: "text", nullable: true })
  description: string;

  @Column({ type: "varchar", length: 100, default: "To-do" })
  status: string;

  @Column({ type: "varchar", length: 20, nullable: true })
  tag: TaskTag;

  @Column({ name: "priority_id", nullable: true })
  priorityId: number;

  @ManyToOne(() => TaskPriority)
  @JoinColumn({ name: "priority_id" })
  priority: TaskPriority;

  @Column({ type: "int", default: 0 })
  position: number;

  @ManyToMany(() => TaskLabel)
  @JoinTable({
    name: "task_task_labels",
    joinColumn: { name: "task_id", referencedColumnName: "id" },
    inverseJoinColumn: { name: "label_id", referencedColumnName: "id" },
  })
  labels: TaskLabel[];

  @ManyToMany(() => User)
  @JoinTable({
    name: "task_assignees",
    joinColumn: { name: "task_id", referencedColumnName: "id" },
    inverseJoinColumn: { name: "user_id", referencedColumnName: "id" },
  })
  assignees: User[];

  @Column({ name: "created_by", nullable: true })
  createdById: number;

  @ManyToOne(() => User)
  @JoinColumn({ name: "created_by" })
  createdBy: User;

  @Column({ name: "start_date", type: "timestamp", nullable: true })
  startDate: Date;

  @Column({ type: "timestamp", nullable: true })
  deadline: Date;

  @OneToMany(() => TaskComment, (comment) => comment.task)
  comments: TaskComment[];

  @OneToMany(() => TaskAttachment, (attachment) => attachment.task)
  attachments: TaskAttachment[];

  @OneToMany(() => TaskActivity, (activity) => activity.task)
  activities: TaskActivity[];

  @OneToMany(() => TaskChecklist, (checklist) => checklist.task)
  checklists: TaskChecklist[];

  @Column({ name: "is_completed", default: false })
  isCompleted: boolean;

  @Column({ name: "completed_at", type: "timestamp", nullable: true })
  completedAt: Date;

  @Column({ name: "is_deleted", default: false })
  isDeleted: boolean;

  @DeleteDateColumn({ name: "deleted_at" })
  deletedAt: Date;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;
}
