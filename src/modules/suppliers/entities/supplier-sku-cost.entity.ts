import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";

@Entity("supplier_sku_costs")
@Index("idx_supplier_sku_costs_source_key", ["sourceKey"])
@Index("idx_supplier_sku_costs_version_key", ["versionKey"], { unique: true })
@Index("idx_supplier_sku_costs_supplier_sku", ["supplierSku"])
@Index("idx_supplier_sku_costs_supplier_name", ["supplierName"])
@Index("idx_supplier_sku_costs_effective_range", [
  "supplierSku",
  "effectiveFrom",
  "effectiveTo",
])
export class SupplierSkuCost {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "source_key", length: 500 })
  sourceKey: string;

  @Column({ name: "version_key", length: 540, unique: true })
  versionKey: string;

  @Column({ name: "supplier_sku", length: 255 })
  supplierSku: string;

  @Column({ name: "supplier_name", length: 100 })
  supplierName: string;

  @Column({ name: "product_type", length: 255, nullable: true })
  productType: string;

  @Column({ length: 100, nullable: true })
  color: string;

  @Column({ length: 100, nullable: true })
  size: string;

  @Column({
    name: "base_cost",
    type: "decimal",
    precision: 15,
    scale: 2,
    default: 0,
  })
  baseCost: number;

  @Column({
    name: "shipping_cost",
    type: "decimal",
    precision: 15,
    scale: 2,
    default: 0,
  })
  shippingCost: number;

  @Column({
    name: "additional_shipping_cost",
    type: "decimal",
    precision: 15,
    scale: 2,
    default: 0,
  })
  additionalShippingCost: number;

  @Column({ length: 10, default: "USD" })
  currency: string;

  @Column({ name: "effective_from", type: "date" })
  effectiveFrom: string;

  @Column({ name: "effective_to", type: "date", nullable: true })
  effectiveTo: string | null;

  @Column({ default: true })
  active: boolean;

  @Column({ name: "raw_source", type: "jsonb", nullable: true })
  rawSource: Record<string, unknown>;

  @Column({ name: "image_url", type: "varchar", length: 500, nullable: true })
  imageUrl: string | null;

  @Column({ name: "is_deleted", default: false })
  isDeleted: boolean;

  @DeleteDateColumn({ name: "deleted_at" })
  deletedAt: Date | null;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;
}
