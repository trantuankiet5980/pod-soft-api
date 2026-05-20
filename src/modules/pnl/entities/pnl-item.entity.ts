import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";
import { OrderItem } from "../../orders/entities/order-item.entity";
import { SupplierSkuCost } from "../../suppliers/entities/supplier-sku-cost.entity";

@Entity("pnl_items")
@Index("idx_pnl_items_order_item", ["orderItemId"], { unique: true })
export class PnlItem {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "order_item_id", unique: true })
  orderItemId: number;

  @OneToOne(() => OrderItem, { onDelete: "CASCADE" })
  @JoinColumn({ name: "order_item_id" })
  orderItem: OrderItem;

  @Column({ name: "supplier_cost_id", nullable: true })
  supplierCostId: number | null;

  @ManyToOne(() => SupplierSkuCost, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "supplier_cost_id" })
  supplierCost: SupplierSkuCost | null;

  @Column({ type: "decimal", precision: 15, scale: 2, default: 0 })
  revenue: number;

  @Column({
    name: "shipping_revenue",
    type: "decimal",
    precision: 15,
    scale: 2,
    default: 0,
  })
  shippingRevenue: number;

  @Column({
    name: "discount_allocated",
    type: "decimal",
    precision: 15,
    scale: 2,
    default: 0,
  })
  discountAllocated: number;

  @Column({
    name: "refund_allocated",
    type: "decimal",
    precision: 15,
    scale: 2,
    default: 0,
  })
  refundAllocated: number;

  @Column({
    name: "product_cost",
    type: "decimal",
    precision: 15,
    scale: 2,
    default: 0,
  })
  productCost: number;

  @Column({
    name: "shipping_cost",
    type: "decimal",
    precision: 15,
    scale: 2,
    default: 0,
  })
  shippingCost: number;

  @Column({
    name: "payment_fee",
    type: "decimal",
    precision: 15,
    scale: 2,
    default: 0,
  })
  paymentFee: number;

  @Column({
    name: "ad_cost",
    type: "decimal",
    precision: 15,
    scale: 2,
    default: 0,
  })
  adCost: number;

  @Column({
    name: "app_fee",
    type: "decimal",
    precision: 15,
    scale: 2,
    default: 0,
  })
  appFee: number;

  @Column({ type: "decimal", precision: 15, scale: 2, default: 0 })
  profit: number;

  @Column({ name: "missing_cost", default: false })
  missingCost: boolean;

  @Column({ name: "is_deleted", default: false })
  isDeleted: boolean;

  @DeleteDateColumn({ name: "deleted_at" })
  deletedAt: Date | null;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;
}
