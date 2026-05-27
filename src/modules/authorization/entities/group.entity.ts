import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToMany, JoinTable, OneToMany } from "typeorm";
import { User } from "../../users/entities/user.entity";
import { GroupRole } from "./group-role.entity";

@Entity("groups")
export class Group {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true, length: 100 })
  name: string;

  @Column({ type: "text", nullable: true })
  description: string | null;

  @ManyToMany(() => User, (user) => user.groups)
  @JoinTable({
    name: "user_groups",
    joinColumn: { name: "group_id", referencedColumnName: "id" },
    inverseJoinColumn: { name: "user_id", referencedColumnName: "id" },
  })
  users: User[];

  @OneToMany(() => GroupRole, groupRole => groupRole.group)
  groupRoles: GroupRole[];

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;
}
