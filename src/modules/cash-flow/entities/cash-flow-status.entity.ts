import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  DeleteDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from "typeorm";
import { Order } from "../../orders/entities/order.entity";
import { Platform } from "../../platforms/entities/platform.entity";
import { Account } from "../../accounts/entities/account.entity";

@Entity("cash_flow_status")
@Index("idx_cash_flow_current_status", ["currentStatus", "platformId"], {
  where: "is_deleted = false",
})
@Index("idx_cash_flow_destination", ["destinationAccountId"], {
  where: "is_deleted = false",
})
export class CashFlowStatus {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "order_id", nullable: true })
  orderId: number;

  @ManyToOne(() => Order)
  @JoinColumn({ name: "order_id" })
  order: Order;

  @Column({ name: "platform_id", nullable: true })
  platformId: number;

  @ManyToOne(() => Platform)
  @JoinColumn({ name: "platform_id" })
  platform: Platform;

  @Column({ name: "destination_account_id", nullable: true })
  destinationAccountId: number;

  @ManyToOne(() => Account)
  @JoinColumn({ name: "destination_account_id" })
  destinationAccount: Account;

  @Column({
    name: "amount_expected",
    type: "decimal",
    precision: 15,
    scale: 2,
    nullable: true,
  })
  amountExpected: number;

  @Column({ name: "current_status", length: 50, nullable: true })
  currentStatus: string;

  @Column({ name: "hold_reason", type: "text", nullable: true })
  holdReason: string;

  @Column({ name: "expected_payout_date", type: "date", nullable: true })
  expectedPayoutDate: Date;

  @Column({ name: "is_deleted", default: false })
  isDeleted: boolean;

  @DeleteDateColumn({ name: "deleted_at" })
  deletedAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;
}
