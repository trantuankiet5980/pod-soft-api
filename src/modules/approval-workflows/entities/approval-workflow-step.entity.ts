import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from "typeorm";
import { ApprovalWorkflow } from "./approval-workflow.entity";

@Entity("approval_workflow_steps")
@Index(["workflowId", "step"], { unique: true })
export class ApprovalWorkflowStep {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "workflow_id", type: "int" })
  workflowId: number;

  @Column({ type: "int" })
  step: number;

  @Column({ name: "target_type", type: "varchar" })
  targetType: string;

  @Column({ type: "jsonb", default: [] })
  roles: string[];

  @Column({ name: "department_id", type: "int", nullable: true })
  departmentId: number | null;

  @Column({ type: "boolean", default: true })
  required: boolean;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @ManyToOne(() => ApprovalWorkflow, (workflow) => workflow.steps, { onDelete: "CASCADE" })
  @JoinColumn({ name: "workflow_id" })
  workflow: ApprovalWorkflow;
}
