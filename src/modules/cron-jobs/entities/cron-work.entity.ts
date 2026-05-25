import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";

export enum CronWorkStatus {
  IDLE = "idle",
  RUNNING = "running",
  COMPLETED = "completed",
  FAILED = "failed",
}

@Entity("cron_works")
export class CronWork {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "name", length: 255, unique: true })
  name: string;

  @Column({ name: "cron_expression", length: 100 })
  cronExpression: string;

  @Column({
    name: "status",
    type: "varchar",
    length: 50,
    default: CronWorkStatus.IDLE,
  })
  status: CronWorkStatus;

  @Column({ name: "retry_count", type: "int", default: 0 })
  retryCount: number;

  @Column({ name: "max_retries", type: "int", default: 5 })
  maxRetries: number;

  @Column({ name: "run_count", type: "int", default: 0 })
  runCount: number;

  @Column({ name: "max_runs", type: "int", nullable: true })
  maxRuns: number | null;

  @Column({ name: "last_run_at", type: "timestamp with time zone", nullable: true })
  lastRunAt: Date | null;

  @Column({ name: "next_run_at", type: "timestamp with time zone", nullable: true })
  nextRunAt: Date | null;

  @Column({ name: "last_error_message", type: "text", nullable: true })
  lastErrorMessage: string | null;

  @Column({ name: "last_error_stack", type: "text", nullable: true })
  lastErrorStack: string | null;

  @DeleteDateColumn({ name: "deleted_at", type: "timestamp with time zone", nullable: true })
  deletedAt: Date | null;

  @CreateDateColumn({ name: "created_at", type: "timestamp with time zone" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at", type: "timestamp with time zone" })
  updatedAt: Date;
}
