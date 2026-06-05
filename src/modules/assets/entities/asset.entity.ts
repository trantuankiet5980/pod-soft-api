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
import { AssetItem } from "./asset-item.entity";
import { AssetSubcategory } from "./asset-subcategory.entity";
import { AssetPriority } from "../enums/asset.enum";

@Entity("assets")
export class Asset {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true, length: 50 })
  code: string;

  @Column({ length: 200 })
  name: string;

  @Column({ type: "enum", enum: ["HARDWARE", "SOFTWARE"], default: "HARDWARE" })
  type: string;

  @ManyToOne(() => AssetSubcategory, (sub) => sub.assets, { nullable: true })
  @JoinColumn({ name: "subcategory_id" })
  subcategory: AssetSubcategory;

  @Column({ name: "subcategory_id", nullable: true })
  subcategoryId: number | null;

  @Column({ type: "enum", enum: AssetPriority, default: AssetPriority.MEDIUM })
  priority: AssetPriority;

  @Column({ type: "text", nullable: true })
  description: string | null;

  @Column({ type: "int", default: 1 })
  quantity: number;

  @OneToMany(() => AssetItem, (item) => item.asset)
  items: AssetItem[];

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
}
