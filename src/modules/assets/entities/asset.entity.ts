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
import { AssetHistory } from "./asset-history.entity";
import { AssetAssignment } from "./asset-assignment.entity";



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

  @Column({ type: "int", default: 1 })
  quantity: number;

  @Column({ name: "in_use_quantity", type: "int", default: 0 })
  inUseQuantity: number;

  @Column({ name: "damaged_quantity", type: "int", default: 0 })
  damagedQuantity: number;

  @Column({ name: "repairing_quantity", type: "int", default: 0 })
  repairingQuantity: number;

  @Column({ name: "disposed_quantity", type: "int", default: 0 })
  disposedQuantity: number;

  @OneToMany(() => AssetAssignment, (assignment) => assignment.asset)
  assignments: AssetAssignment[];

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
