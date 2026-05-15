import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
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

export enum TaskStatus {
  TODO = "To-do",
  IN_PROGRESS = "In Progress",
  WAITING = "Waiting",
  DONE = "Done",
}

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

  @Column({ length: 255 })
  title: string;

  @Column({ type: "text", nullable: true })
  description: string;

  @Column({ type: "varchar", length: 20, default: TaskStatus.TODO })
  status: TaskStatus;

  @Column({ type: "varchar", length: 20, nullable: true })
  tag: TaskTag;

  @Column({ type: "varchar", length: 10, default: "Medium" })
  priority: string;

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

  @Column({ type: "timestamp", nullable: true })
  deadline: Date;

  @Column({ name: "is_deleted", default: false })
  isDeleted: boolean;

  @DeleteDateColumn({ name: "deleted_at" })
  deletedAt: Date;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @OneToMany(() => TaskChecklist, (checklist) => checklist.task)
  checklists: TaskChecklist[];
}
