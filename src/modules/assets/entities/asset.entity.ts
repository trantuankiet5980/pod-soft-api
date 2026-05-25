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
import { AssetCategory } from "./asset-category.entity";
import { User } from "../../users/entities/user.entity";
import { AssetHistory } from "./asset-history.entity";

export enum AssetStatus {
  AVAILABLE = "AVAILABLE",
  IN_USE = "IN_USE",
  MAINTENANCE = "MAINTENANCE",
  BROKEN = "BROKEN",
  DISPOSED = "DISPOSED",
}

@Entity("assets")
export class Asset {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true, length: 50 })
  code: string;

  @Column({ length: 200 })
  name: string;

  @ManyToOne(() => AssetCategory, (category) => category.assets)
  @JoinColumn({ name: "category_id" })
  category: AssetCategory;

  @Column({ name: "category_id" })
  categoryId: number;

  @Column({ type: "enum", enum: AssetStatus, default: AssetStatus.AVAILABLE })
  status: AssetStatus;

  @Column({ length: 200, nullable: true })
  location: string;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: "assigned_to" })
  assignedUser: User;

  @Column({ name: "assigned_to", nullable: true })
  assignedTo: number | null;

  @Column({ name: "purchase_date", type: "date", nullable: true })
  purchaseDate: Date | null;

  @Column({ name: "purchase_price", type: "decimal", precision: 12, scale: 2, nullable: true })
  purchasePrice: number | null;

  @Column({ name: "supplier_id", type: "int", nullable: true })
  supplierId: number | null;

  @Column({ name: "warranty_expiry_date", type: "date", nullable: true })
  warrantyExpiryDate: Date | null;

  @Column({ name: "useful_life_months", type: "int", nullable: true })
  usefulLifeMonths: number | null;

  @Column({ name: "salvage_value", type: "decimal", precision: 12, scale: 2, nullable: true })
  salvageValue: number | null;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;

  @DeleteDateColumn({ name: "deleted_at" })
  deletedAt: Date;

  @OneToMany(() => AssetHistory, (history) => history.asset)
  histories: AssetHistory[];
}
