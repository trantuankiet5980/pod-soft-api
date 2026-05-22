import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";
import { Order } from "./order.entity";

@Entity("order_items")
@Index("idx_order_items_order", ["orderId"])
@Index("idx_order_items_shopify_line", ["shopifyLineItemId"], {
  where: "shopify_line_item_id IS NOT NULL",
})
@Index("idx_order_items_supplier_sku", ["supplierSku"], {
  where: "supplier_sku IS NOT NULL",
})
@Index("idx_order_items_platform_line", ["orderId", "platformLineItemId"], {
  where: "platform_line_item_id IS NOT NULL",
})
export class OrderItem {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "order_id" })
  orderId: number;

  @ManyToOne(() => Order, (order) => order.items, { onDelete: "CASCADE" })
  @JoinColumn({ name: "order_id" })
  order: Order;

  @Column({ name: "shopify_line_item_id", length: 100, nullable: true })
  shopifyLineItemId: string;

  @Column({ name: "platform_line_item_id", length: 100, nullable: true })
  platformLineItemId: string;

  @Column({ name: "teeinblue_line_item_id", length: 100, nullable: true })
  teeinblueLineItemId: string;

  @Column({ name: "campaign_id", length: 100, nullable: true })
  campaignId: string;

  @Column({ name: "customization_id", length: 100, nullable: true })
  customizationId: string;

  @Column({ type: "text", nullable: true })
  title: string;

  @Column({ type: "int", default: 0 })
  quantity: number;

  @Column({ type: "decimal", precision: 15, scale: 2, default: 0 })
  price: number;

  @Column({ name: "shopify_sku", length: 255, nullable: true })
  shopifySku: string;

  @Column({ name: "teeinblue_sku", length: 255, nullable: true })
  teeinblueSku: string;

  @Column({ name: "platform_sku", length: 255, nullable: true })
  platformSku: string;

  @Column({ name: "supplier_sku", length: 255, nullable: true })
  supplierSku: string;

  @Column({ name: "variant_id", length: 100, nullable: true })
  variantId: string;

  @Column({ length: 100, nullable: true })
  color: string;

  @Column({ length: 100, nullable: true })
  size: string;

  @Column({ name: "design_url", type: "text", nullable: true })
  designUrl: string;

  @Column({ name: "thumbnail_url", type: "text", nullable: true })
  thumbnailUrl: string;

  @Column({ name: "product_image_url", type: "text", nullable: true })
  productImageUrl: string;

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

  @Column({ name: "raw_shopify", type: "jsonb", nullable: true })
  rawShopify: Record<string, unknown>;

  @Column({ name: "raw_teeinblue", type: "jsonb", nullable: true })
  rawTeeinblue: Record<string, unknown>;

  @Column({ name: "raw_platform", type: "jsonb", nullable: true })
  rawPlatform: Record<string, unknown>;

  @Column({ name: "is_deleted", default: false })
  isDeleted: boolean;

  @DeleteDateColumn({ name: "deleted_at" })
  deletedAt: Date | null;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;
}
