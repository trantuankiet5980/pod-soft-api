import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from "typeorm";
import { SystemFeature } from "./permission.entity";
import { RbacFeatureAction } from "./rbac-feature-action.entity";
import { RbacFeatureAlias } from "./rbac-feature-alias.entity";
import { RbacModule } from "./rbac-module.entity";

@Entity("rbac_features")
@Unique(["moduleId", "key"])
export class RbacFeature {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "module_id", type: "int" })
  moduleId: number;

  @ManyToOne(() => RbacModule, (module) => module.features, { onDelete: "CASCADE" })
  @JoinColumn({ name: "module_id" })
  module: RbacModule;

  @Column({ type: "varchar", length: 120 })
  key: string;

  @Column({ type: "varchar", length: 160 })
  label: string;

  @Column({ name: "legacy_feature", type: "int", nullable: true })
  legacyFeature: SystemFeature | null;

  @Column({ name: "is_active", default: true })
  isActive: boolean;

  @Column({ name: "is_deleted", default: false })
  isDeleted: boolean;

  @DeleteDateColumn({ name: "deleted_at" })
  deletedAt: Date | null;

  @OneToMany(() => RbacFeatureAction, (featureAction) => featureAction.feature)
  featureActions: RbacFeatureAction[];

  @OneToMany(() => RbacFeatureAlias, (alias) => alias.feature)
  aliases: RbacFeatureAlias[];

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;
}
