import { Entity, Column, PrimaryColumn, OneToOne, JoinColumn } from "typeorm";
import { Order } from "./order.entity";

@Entity("order_finances")
export class OrderFinance {
  @PrimaryColumn({ name: "order_id" })
  orderId: number;

  @OneToOne(() => Order, (order) => order.finance)
  @JoinColumn({ name: "order_id" })
  order: Order;

  @Column({
    name: "base_cost",
    type: "decimal",
    precision: 15,
    scale: 2,
    default: 0,
  })
  baseCost: number;

  @Column({
    name: "ads_cost",
    type: "decimal",
    precision: 15,
    scale: 2,
    default: 0,
  })
  adsCost: number;

  @Column({
    name: "shipping_cost",
    type: "decimal",
    precision: 15,
    scale: 2,
    default: 0,
  })
  shippingCost: number;

  @Column({
    name: "other_cost",
    type: "decimal",
    precision: 15,
    scale: 2,
    default: 0,
  })
  otherCost: number;

  @Column({
    name: "net_profit",
    type: "decimal",
    precision: 15,
    scale: 2,
    default: 0,
  })
  netProfit: number;
}
