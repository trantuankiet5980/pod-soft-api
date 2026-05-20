import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from "typeorm";
import { Platform } from "../../platforms/entities/platform.entity";
import { OrderFinance } from "./order-finance.entity";
import { OrderItem } from "./order-item.entity";

@Entity("orders")
@Unique(["platformId", "orderCode"])
@Index("idx_orders_main_filter", ["platformId", "status", "orderDate"], {
  where: "is_deleted = false",
})
@Index("idx_orders_search_code", ["orderCode"], { where: "is_deleted = false" })
@Index("idx_orders_shopify_order_id", ["shopifyOrderId"], {
  unique: true,
  where: "shopify_order_id IS NOT NULL",
})
@Index("idx_orders_teeinblue_order_id", ["teeinblueOrderId"], {
  where: "teeinblue_order_id IS NOT NULL",
})
export class Order {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "platform_id", nullable: true })
  platformId: number;

  @ManyToOne(() => Platform)
  @JoinColumn({ name: "platform_id" })
  platform: Platform;

  @Column({ name: "order_code", length: 100 })
  orderCode: string;

  @Column({ name: "shopify_order_id", length: 100, nullable: true })
  shopifyOrderId: string;

  @Column({ name: "teeinblue_order_id", length: 100, nullable: true })
  teeinblueOrderId: string;

  @Column({ name: "order_name", length: 100, nullable: true })
  orderName: string;

  @Column({ name: "financial_status", length: 50, nullable: true })
  financialStatus: string;

  @Column({ name: "fulfillment_status", length: 50, nullable: true })
  fulfillmentStatus: string;

  @Column({ length: 10, nullable: true })
  currency: string;

  @Column({ name: "order_date", type: "date" })
  orderDate: Date;

  @Column({ name: "customer_name", length: 255, nullable: true })
  customerName: string;

  @Column({
    name: "total_revenue",
    type: "decimal",
    precision: 15,
    scale: 2,
    default: 0,
  })
  totalRevenue: number;

  @Column({
    name: "subtotal_price",
    type: "decimal",
    precision: 15,
    scale: 2,
    default: 0,
  })
  subtotalPrice: number;

  @Column({
    name: "total_price",
    type: "decimal",
    precision: 15,
    scale: 2,
    default: 0,
  })
  totalPrice: number;

  @Column({
    name: "shipping_price",
    type: "decimal",
    precision: 15,
    scale: 2,
    default: 0,
  })
  shippingPrice: number;

  @Column({
    name: "discount_total",
    type: "decimal",
    precision: 15,
    scale: 2,
    default: 0,
  })
  discountTotal: number;

  @Column({
    name: "refund_total",
    type: "decimal",
    precision: 15,
    scale: 2,
    default: 0,
  })
  refundTotal: number;

  @Column({
    name: "tax_total",
    type: "decimal",
    precision: 15,
    scale: 2,
    default: 0,
  })
  taxTotal: number;

  @Column({ length: 50, default: "Processing" })
  status: string;

  @Column({ name: "shopify_updated_at", type: "timestamp", nullable: true })
  shopifyUpdatedAt: Date;

  @Column({ name: "teeinblue_updated_at", type: "timestamp", nullable: true })
  teeinblueUpdatedAt: Date;

  @Column({ name: "last_shopify_sync_at", type: "timestamp", nullable: true })
  lastShopifySyncAt: Date;

  @Column({ name: "last_teeinblue_sync_at", type: "timestamp", nullable: true })
  lastTeeinblueSyncAt: Date;

  @Column({ name: "raw_shopify", type: "jsonb", nullable: true })
  rawShopify: Record<string, unknown>;

  @Column({ name: "raw_teeinblue", type: "jsonb", nullable: true })
  rawTeeinblue: Record<string, unknown>;

  @Column({ name: "is_deleted", default: false })
  isDeleted: boolean;

  @DeleteDateColumn({ name: "deleted_at" })
  deletedAt: Date;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;

  @OneToOne(() => OrderFinance, (finance) => finance.order)
  finance: OrderFinance;

  @OneToMany(() => OrderItem, (item) => item.order)
  items: OrderItem[];
}
