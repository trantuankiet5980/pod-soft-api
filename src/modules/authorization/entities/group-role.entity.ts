import { Entity, PrimaryColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from "typeorm";
import { Group } from "./group.entity";
import { Role } from "./role.entity";
import { User } from "../../users/entities/user.entity";

@Entity("group_roles")
export class GroupRole {
  @PrimaryColumn({ name: "group_id" })
  groupId: number;

  @PrimaryColumn({ name: "role_id" })
  roleId: number;

  @Column({ name: "assigned_by_id", type: "int", nullable: true })
  assignedById: number | null;

  @CreateDateColumn({ name: "assigned_at" })
  assignedAt: Date;

  @ManyToOne(() => Group, group => group.groupRoles, { onDelete: 'CASCADE' })
  @JoinColumn({ name: "group_id" })
  group: Group;

  @ManyToOne(() => Role, role => role.groupRoles, { onDelete: 'CASCADE' })
  @JoinColumn({ name: "role_id" })
  role: Role;

  @ManyToOne(() => User)
  @JoinColumn({ name: "assigned_by_id" })
  assignedBy: User;
}
