import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from "typeorm";
import { ApprovalWorkflowStep } from "./approval-workflow-step.entity";

@Entity("approval_workflows")
export class ApprovalWorkflow {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "catalog_code", type: "varchar", unique: true })
  catalogCode: string;

  @Column({ name: "parent_code", type: "varchar", nullable: true })
  parentCode: string | null;

  @Column({ name: "report_type", type: "varchar", nullable: true })
  reportType: string | null;

  @Column({ type: "varchar" })
  name: string;

  @Column({ type: "text", nullable: true })
  description: string | null;

  @Column({ name: "is_active", type: "boolean", default: true })
  isActive: boolean;

  @Column({ name: "is_system", type: "boolean", default: false })
  isSystem: boolean;

  @Column({ name: "sort_order", type: "int", default: 0 })
  sortOrder: number;

  @Column({ name: "required_approval_count", type: "int", default: 1 })
  requiredApprovalCount: number;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;

  @OneToMany(() => ApprovalWorkflowStep, (step) => step.workflow)
  steps: ApprovalWorkflowStep[];
}
