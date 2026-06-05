import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from "typeorm";
import { AssetItem } from "./asset-item.entity";
import { User } from "../../users/entities/user.entity";
import { AssetAction } from "../enums/asset.enum";



@Entity("asset_histories")
export class AssetHistory {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => AssetItem, (item) => item.histories, { onDelete: "CASCADE" })
  @JoinColumn({ name: "asset_item_id" })
  item: AssetItem;

  @Column({ name: "asset_item_id" })
  itemId: number;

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
