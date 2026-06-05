import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from "typeorm";
import { SystemSite } from "./permission.entity";
import { RbacFeature } from "./rbac-feature.entity";

@Entity("rbac_modules")
@Unique(["site", "key"])
export class RbacModule {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: "int" })
  site: SystemSite;

  @Column({ type: "varchar", length: 100 })
  key: string;

  @Column({ type: "varchar", length: 160 })
  label: string;

  @Column({ name: "legacy_module", type: "int", nullable: true })
  legacyModule: number | null;

  @Column({ name: "is_active", default: true })
  isActive: boolean;

  @Column({ name: "is_deleted", default: false })
  isDeleted: boolean;

  @DeleteDateColumn({ name: "deleted_at" })
  deletedAt: Date | null;

  @OneToMany(() => RbacFeature, (feature) => feature.module)
  features: RbacFeature[];

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;
}
