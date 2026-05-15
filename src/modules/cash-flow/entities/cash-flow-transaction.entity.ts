import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from "typeorm";
import { Platform } from "../../platforms/entities/platform.entity";
import { Account } from "../../accounts/entities/account.entity";

export enum CashFlowStatusEnum {
  IN_TRANSIT = "in_transit",
  ON_HOLD = "on_hold",
  RELEASED = "released",
  PENDING = "pending",
  DISBURSING = "disbursing",
  ARRIVED = "arrived",
}

@Entity("cash_flow_transactions")
@Index("idx_txn_platform_status", ["platformId", "currentStatus"], {
  where: "is_deleted = false",
})
@Index("idx_txn_eta", ["eta"], {
  where: "is_deleted = false AND arrived_at IS NULL",
})
@Index("idx_txn_arrived", ["arrivedAt"], { where: "is_deleted = false" })
export class CashFlowTransaction {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "txn_code", length: 50, unique: true })
  txnCode: string;

  @Column({ name: "platform_id" })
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
    type: "decimal",
    precision: 15,
    scale: 2,
  })
  amount: number;

  @Column({
    name: "customer_paid_amount",
    type: "decimal",
    precision: 15,
    scale: 2,
    nullable: true,
  })
  customerPaidAmount: number;

  @Column({
    name: "current_status",
    length: 50,
    default: CashFlowStatusEnum.IN_TRANSIT,
  })
  currentStatus: string;

  @Column({ name: "hold_type", length: 50, nullable: true })
  holdType: string;

  @Column({ name: "hold_reason", type: "text", nullable: true })
  holdReason: string;

  @Column({ type: "timestamp", nullable: true })
  eta: Date;

  @Column({ name: "released_at", type: "timestamp", nullable: true })
  releasedAt: Date;

  @Column({ name: "arrived_at", type: "timestamp", nullable: true })
  arrivedAt: Date;

  @Column({ type: "text", nullable: true })
  notes: string;

  @Column({ name: "is_deleted", default: false })
  isDeleted: boolean;

  @DeleteDateColumn({ name: "deleted_at" })
  deletedAt: Date;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;
}
