import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  ManyToOne,
  JoinColumn,
} from "typeorm";
import { Asset } from "./asset.entity";
import { AssetStatus } from "../enums/asset.enum";
import { User } from "../../users/entities/user.entity";
import { Department } from "../../users/entities/department.entity";

@Entity("asset_assignments")
export class AssetAssignment {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Asset, (asset) => asset.assignments)
  @JoinColumn({ name: "asset_id" })
  asset: Asset;

  @Column({ name: "asset_id" })
  assetId: number;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: "user_id" })
  user: User;

  @Column({ name: "user_id", nullable: true })
  userId: number | null;

  @ManyToOne(() => Department, { nullable: true })
  @JoinColumn({ name: "department_id" })
  department: Department;

  @Column({ name: "department_id", nullable: true })
  departmentId: number | null;

  @Column({ type: "int", default: 1 })
  quantity: number;

  @Column({ type: "enum", enum: AssetStatus, default: AssetStatus.IN_USE })
  status: AssetStatus;

  @Column({ type: "text", nullable: true })
  notes: string;

  @Column({ name: "assigned_at", type: "timestamp", default: () => "CURRENT_TIMESTAMP" })
  assignedAt: Date;

  @Column({ name: "returned_at", type: "timestamp", nullable: true })
  returnedAt: Date | null;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;

  @Column({ name: "is_deleted", default: false })
  isDeleted: boolean;

  @DeleteDateColumn({ name: "deleted_at" })
  deletedAt: Date;
}
