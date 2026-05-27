import { Entity, PrimaryColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from "typeorm";
import { User } from "../../users/entities/user.entity";
import { Role } from "./role.entity";

@Entity("user_roles")
export class UserRole {
  @PrimaryColumn({ name: "user_id" })
  userId: number;

  @PrimaryColumn({ name: "role_id" })
  roleId: number;

  @Column({ name: "assigned_by_id", type: "int", nullable: true })
  assignedById: number | null;

  @CreateDateColumn({ name: "assigned_at" })
  assignedAt: Date;

  @ManyToOne(() => User, user => user.userRoles, { onDelete: 'CASCADE' })
  @JoinColumn({ name: "user_id" })
  user: User;

  @ManyToOne(() => Role, role => role.userRoles, { onDelete: 'CASCADE' })
  @JoinColumn({ name: "role_id" })
  role: Role;

  @ManyToOne(() => User)
  @JoinColumn({ name: "assigned_by_id" })
  assignedBy: User;
}
