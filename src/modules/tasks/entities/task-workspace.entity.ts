import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, DeleteDateColumn, ManyToOne, JoinColumn, ManyToMany, JoinTable, OneToMany } from "typeorm";
import { User } from "../../users/entities/user.entity";
import { Department } from "../../users/entities/department.entity";
import { Group } from "../../authorization/entities/group.entity";
import { Task } from "./task.entity";

@Entity("task_workspaces")
export class TaskWorkspace {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 255 })
  name: string;

  @Column({ type: "text", nullable: true })
  description: string;

  @Column({ length: 20 })
  prefix: string;

  @Column({ name: "task_counter", type: "int", default: 0 })
  taskCounter: number;

  @Column({ type: "jsonb", nullable: true })
  columns: any;

  @Column({ name: "department_id", nullable: true })
  departmentId: number;

  @ManyToOne(() => Department)
  @JoinColumn({ name: "department_id" })
  department: Department;

  @Column({ name: "group_id", nullable: true })
  groupId: number;

  @ManyToOne(() => Group)
  @JoinColumn({ name: "group_id" })
  group: Group;

  @Column({ name: "created_by_id" })
  createdById: number;

  @ManyToOne(() => User)
  @JoinColumn({ name: "created_by_id" })
  createdBy: User;

  @ManyToMany(() => User)
  @JoinTable({
    name: "task_workspace_members",
    joinColumn: { name: "workspace_id", referencedColumnName: "id" },
    inverseJoinColumn: { name: "user_id", referencedColumnName: "id" },
  })
  members: User[];

  @OneToMany(() => Task, (task) => task.workspace)
  tasks: Task[];

  @Column({ name: "is_deleted", default: false })
  isDeleted: boolean;

  @DeleteDateColumn({ name: "deleted_at" })
  deletedAt: Date;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;
}
