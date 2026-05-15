import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  DeleteDateColumn,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  OneToOne,
  Unique,
  Index,
} from "typeorm";
import { Platform } from "../../platforms/entities/platform.entity";
import { OrderFinance } from "./order-finance.entity";

@Entity("orders")
@Unique(["platformId", "orderCode"])
@Index("idx_orders_main_filter", ["platformId", "status", "orderDate"], {
  where: "is_deleted = false",
})
@Index("idx_orders_search_code", ["orderCode"], { where: "is_deleted = false" })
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

  @Column({ length: 50, default: "Processing" })
  status: string;

  @Column({ name: "is_deleted", default: false })
  isDeleted: boolean;

  @DeleteDateColumn({ name: "deleted_at" })
  deletedAt: Date;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @OneToOne(() => OrderFinance, (finance) => finance.order)
  finance: OrderFinance;
}
