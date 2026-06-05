import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  ManyToOne,
  JoinColumn,
} from "typeorm";
import { Employee } from "./employee.entity";

@Entity("employee_change_history")
export class EmployeeChangeHistory {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ name: "employee_id", type: "uuid" })
  employeeId: string;

  @ManyToOne(() => Employee)
  @JoinColumn({ name: "employee_id" })
  employee: Employee;

  @Column({ name: "action", type: "varchar", length: 20 })
  action: string; // 'CREATE', 'UPDATE', 'DELETE'

  @Column({ name: "field_name", type: "varchar", length: 100 })
  fieldName: string;

  @Column({ name: "old_value", type: "text", nullable: true })
  oldValue: string | null;

  @Column({ name: "new_value", type: "text", nullable: true })
  newValue: string | null;

  @Column({ name: "changed_by", type: "int", nullable: true })
  changedBy: number | null; // user_id

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @Column({ name: 'is_deleted', default: false })
  isDeleted: boolean;

  @DeleteDateColumn({ name: 'deleted_at' })
  deletedAt: Date;
}
