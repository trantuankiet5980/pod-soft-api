import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from "typeorm";
import { RbacFeature } from "./rbac-feature.entity";
import { RbacModule } from "./rbac-module.entity";
import { Role } from "./role.entity";

@Entity("rbac_role_permissions")
@Unique(["roleId", "moduleId", "featureId"])
export class RbacRolePermission {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "role_id", type: "int" })
  roleId: number;

  @ManyToOne(() => Role, { onDelete: "CASCADE" })
  @JoinColumn({ name: "role_id" })
  role: Role;

  @Column({ name: "module_id", type: "int" })
  moduleId: number;

  @ManyToOne(() => RbacModule, { onDelete: "CASCADE" })
  @JoinColumn({ name: "module_id" })
  module: RbacModule;

  @Column({ name: "feature_id", type: "int" })
  featureId: number;

  @ManyToOne(() => RbacFeature, { onDelete: "CASCADE" })
  @JoinColumn({ name: "feature_id" })
  feature: RbacFeature;

  @Column({ name: "action_bit", type: "int", default: 0 })
  actionBit: number;

  @Column({ name: "is_deleted", default: false })
  isDeleted: boolean;

  @DeleteDateColumn({ name: "deleted_at" })
  deletedAt: Date | null;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;
}
