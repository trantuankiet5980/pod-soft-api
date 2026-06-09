import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn, DeleteDateColumn } from "typeorm";
import { User } from "../../users/entities/user.entity";
import { Task } from "./task.entity";

@Entity("task_activities")
export class TaskActivity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 100 })
  action: string;

  @Column({ type: "text" })
  description: string;

  @Column({ name: "task_id" })
  taskId: number;

  @ManyToOne(() => Task)
  @JoinColumn({ name: "task_id" })
  task: Task;

  @Column({ name: "user_id" })
  userId: number;

  @ManyToOne(() => User)
  @JoinColumn({ name: "user_id" })
  user: User;

  @Column({ name: "field_name", type: "varchar", length: 100, nullable: true })
  fieldName: string | null;

  @Column({ name: "old_value", type: "text", nullable: true })
  oldValue: string | null;

  @Column({ name: "new_value", type: "text", nullable: true })
  newValue: string | null;

  @Column({ type: "jsonb", nullable: true })
  metadata: any;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @Column({ name: 'is_deleted', default: false })
  isDeleted: boolean;

  @DeleteDateColumn({ name: 'deleted_at' })
  deletedAt: Date;
}
