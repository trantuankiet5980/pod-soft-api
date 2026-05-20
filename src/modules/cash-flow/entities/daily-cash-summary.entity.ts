import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from "typeorm";

@Entity("daily_cash_summary")
export class DailyCashSummary {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "summary_date", type: "date", unique: true })
  summaryDate: Date;

  @Column({
    name: "total_cash_in",
    type: "decimal",
    precision: 15,
    scale: 2,
    default: 0,
  })
  totalCashIn: number;

  @Column({
    name: "total_cash_out",
    type: "decimal",
    precision: 15,
    scale: 2,
    default: 0,
  })
  totalCashOut: number;

  @Column({
    name: "available_balance",
    type: "decimal",
    precision: 15,
    scale: 2,
    default: 0,
  })
  availableBalance: number;

  @Column({
    name: "on_hold_balance",
    type: "decimal",
    precision: 15,
    scale: 2,
    default: 0,
  })
  onHoldBalance: number;

  @Column({
    name: "pending_payout",
    type: "decimal",
    precision: 15,
    scale: 2,
    default: 0,
  })
  pendingPayout: number;

  @Column({
    name: "forecasted_payout",
    type: "decimal",
    precision: 15,
    scale: 2,
    default: 0,
  })
  forecastedPayout: number;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;
}
