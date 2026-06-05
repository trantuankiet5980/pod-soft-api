import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from "typeorm";
import { RbacActionType } from "../rbac/rbac-static-catalog";

@Entity("rbac_actions")
@Unique(["key"])
@Unique(["bitValue"])
export class RbacAction {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: "varchar", length: 80 })
  key: string;

  @Column({ type: "varchar", length: 120 })
  label: string;

  @Column({ name: "bit_value", type: "int" })
  bitValue: number;

  @Column({ type: "varchar", length: 20 })
  type: RbacActionType;

  @Column({ name: "is_active", default: true })
  isActive: boolean;

  @Column({ name: "is_deleted", default: false })
  isDeleted: boolean;

  @DeleteDateColumn({ name: "deleted_at" })
  deletedAt: Date | null;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;
}
