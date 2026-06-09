import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from "typeorm";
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

  @Column({ type: "jsonb", nullable: true })
  metadata: any;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;
}
