import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  ManyToOne,
  JoinColumn,
  OneToMany,
} from "typeorm";
import { Asset } from "./asset.entity";
import { AssetStatus } from "../enums/asset.enum";
import { AssetAssignment } from "./asset-assignment.entity";
import { AssetHistory } from "./asset-history.entity";

@Entity("asset_items")
export class AssetItem {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Asset, (asset) => asset.items, { onDelete: "CASCADE" })
  @JoinColumn({ name: "asset_id" })
  asset: Asset;

  @Column({ name: "asset_id" })
  assetId: number;

  @Column({ unique: true, length: 50 })
  code: string;

  @Column({ length: 200 })
  name: string;

  @Column({ type: "enum", enum: AssetStatus, default: AssetStatus.AVAILABLE })
  status: AssetStatus;

  @Column({ name: "assigned_user_id", type: "int", nullable: true })
  assignedUserId: number | null;

  @Column({ name: "assigned_department_id", type: "int", nullable: true })
  assignedDepartmentId: number | null;

  @OneToMany(() => AssetAssignment, (assignment) => assignment.item)
  assignments: AssetAssignment[];

  @OneToMany(() => AssetHistory, (history) => history.item)
  histories: AssetHistory[];

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;

  @DeleteDateColumn({ name: "deleted_at" })
  deletedAt: Date;
}
