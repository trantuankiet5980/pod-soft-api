import {
  Column,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  Unique,
} from "typeorm";

@Entity("dashboard_daily_metrics")
@Unique("uq_dashboard_daily_metrics_date_platform", [
  "metricDate",
  "platformKey",
])
@Index("idx_dashboard_daily_metrics_date", ["metricDate"])
@Index("idx_dashboard_daily_metrics_platform", ["platformKey"])
export class DashboardDailyMetric {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "metric_date", type: "date" })
  metricDate: string;

  @Column({ name: "platform_key", length: 80 })
  platformKey: string;

  @Column({ name: "platform_name", length: 120 })
  platformName: string;

  @Column({ name: "order_count", type: "int", default: 0 })
  orderCount: number;

  @Column({
    type: "decimal",
    precision: 15,
    scale: 2,
    default: 0,
  })
  revenue: number;

  @Column({
    name: "refund_amount",
    type: "decimal",
    precision: 15,
    scale: 2,
    default: 0,
  })
  refundAmount: number;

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
    name: "allocated_ad_cost",
    type: "decimal",
    precision: 15,
    scale: 2,
    default: 0,
  })
  allocatedAdCost: number;

  @Column({
    name: "recorded_ad_spend",
    type: "decimal",
    precision: 15,
    scale: 2,
    default: 0,
  })
  recordedAdSpend: number;

  @Column({
    name: "payment_fee",
    type: "decimal",
    precision: 15,
    scale: 2,
    default: 0,
  })
  paymentFee: number;

  @Column({
    name: "app_fee",
    type: "decimal",
    precision: 15,
    scale: 2,
    default: 0,
  })
  appFee: number;

  @Column({
    name: "gross_profit",
    type: "decimal",
    precision: 15,
    scale: 2,
    default: 0,
  })
  grossProfit: number;

  @Column({
    name: "net_profit",
    type: "decimal",
    precision: 15,
    scale: 2,
    default: 0,
  })
  netProfit: number;

  @Column({ name: "refunded_orders", type: "int", default: 0 })
  refundedOrders: number;

  @Column({ name: "processing_orders", type: "int", default: 0 })
  processingOrders: number;

  @Column({ name: "fulfilled_orders", type: "int", default: 0 })
  fulfilledOrders: number;

  @Column({ name: "issue_orders", type: "int", default: 0 })
  issueOrders: number;

  @Column({ name: "qc_pending_orders", type: "int", default: 0 })
  qcPendingOrders: number;

  @Column({ name: "qc_failed_orders", type: "int", default: 0 })
  qcFailedOrders: number;

  @Column({
    name: "last_calculated_at",
    type: "timestamp with time zone",
    default: () => "now()",
  })
  lastCalculatedAt: Date;
}
