import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from "typeorm";
import { User } from "../../users/entities/user.entity";
import { RbacFeature } from "./rbac-feature.entity";
import { RbacModule } from "./rbac-module.entity";

@Entity("rbac_feature_aliases")
@Unique(["moduleId", "aliasKey"])
export class RbacFeatureAlias {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "module_id", type: "int" })
  moduleId: number;

  @ManyToOne(() => RbacModule, { onDelete: "CASCADE" })
  @JoinColumn({ name: "module_id" })
  module: RbacModule;

  @Column({ name: "feature_id", type: "int" })
  featureId: number;

  @ManyToOne(() => RbacFeature, (feature) => feature.aliases, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "feature_id" })
  feature: RbacFeature;

  @Column({ name: "alias_key", type: "varchar", length: 120 })
  aliasKey: string;

  @Column({ type: "varchar", length: 255 })
  reason: string;

  @Column({ name: "created_by_id", type: "int", nullable: true })
  createdById: number | null;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: "created_by_id" })
  createdBy: User | null;

  @Column({ name: "is_deleted", default: false })
  isDeleted: boolean;

  @DeleteDateColumn({ name: "deleted_at" })
  deletedAt: Date | null;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;
}
