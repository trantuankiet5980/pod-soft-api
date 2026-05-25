import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from "typeorm";
import { Asset } from "./asset.entity";
import { User } from "../../users/entities/user.entity";

export enum AssetAction {
  ASSIGNED = "ASSIGNED",
  REVOKED = "REVOKED",
  MAINTENANCE_STARTED = "MAINTENANCE_STARTED",
  MAINTENANCE_ENDED = "MAINTENANCE_ENDED",
  DISPOSED = "DISPOSED",
  CREATED = "CREATED",
  UPDATED = "UPDATED",
}

@Entity("asset_histories")
export class AssetHistory {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Asset, (asset) => asset.histories, { onDelete: "CASCADE" })
  @JoinColumn({ name: "asset_id" })
  asset: Asset;

  @Column({ name: "asset_id" })
  assetId: number;

  @Column({ type: "enum", enum: AssetAction })
  action: AssetAction;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: "user_id" })
  user: User;

  @Column({ name: "user_id", nullable: true })
  userId: number;

  @Column({ name: "performed_by", nullable: true })
  performedBy: number;

  @Column({ type: "text", nullable: true })
  notes: string;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;
}
