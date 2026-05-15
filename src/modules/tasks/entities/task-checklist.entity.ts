import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  DeleteDateColumn,
  ManyToOne,
  JoinColumn,
} from "typeorm";
import { Task } from "./task.entity";

@Entity("task_checklists")
export class TaskChecklist {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "task_id", nullable: true })
  taskId: number;

  @ManyToOne(() => Task, (task) => task.checklists)
  @JoinColumn({ name: "task_id" })
  task: Task;

  @Column({ type: "text" })
  content: string;

  @Column({ name: "is_done", default: false })
  isDone: boolean;

  @Column({ name: "is_deleted", default: false })
  isDeleted: boolean;

  @DeleteDateColumn({ name: "deleted_at" })
  deletedAt: Date;
}
