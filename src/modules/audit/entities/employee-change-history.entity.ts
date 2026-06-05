import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  DeleteDateColumn,
} from "typeorm";
import { Employee } from "../../employees/entities/employee.entity";
import { User } from "../../users/entities/user.entity";

@Entity("employee_change_history")
export class EmployeeChangeHistory {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ name: "employee_id", type: "uuid" })
  employeeId: string;

  @ManyToOne(() => Employee, { onDelete: "CASCADE" })
  @JoinColumn({ name: "employee_id" })
  employee: Employee;

  @Column({ name: "changed_by", type: "int" })
  changedBy: number;

  @ManyToOne(() => User)
  @JoinColumn({ name: "changed_by" })
  changedByUser: User;

  @Column({ name: "field_name", type: "varchar", length: 100 })
  fieldName: string;

  @Column({ name: "old_value", type: "text", nullable: true })
  oldValue: string | null;

  @Column({ name: "new_value", type: "text", nullable: true })
  newValue: string | null;

  @Column({ type: "text", nullable: true })
  reason: string | null;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @Column({ name: 'is_deleted', default: false })
  isDeleted: boolean;

  @DeleteDateColumn({ name: 'deleted_at' })
  deletedAt: Date;
}
