import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";

export enum SyncRequestType {
  TEEINBLUE_ORDER = "teeinblue_order",
}

export enum SyncRequestStatus {
  PENDING = "pending",
  PROCESSING = "processing",
  DONE = "done",
  FAILED = "failed",
}

@Entity("sync_requests")
@Index("idx_sync_requests_status", ["status", "nextRunAt"])
@Index("idx_sync_requests_shopify_order", ["shopifyOrderId"], {
  where: "shopify_order_id IS NOT NULL",
})
export class SyncRequest {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: "varchar", length: 50 })
  type: SyncRequestType;

  @Column({ name: "shopify_order_id", length: 100, nullable: true })
  shopifyOrderId: string;

  @Column({ name: "teeinblue_order_id", length: 100, nullable: true })
  teeinblueOrderId: string;

  @Column({ type: "varchar", length: 20, default: SyncRequestStatus.PENDING })
  status: SyncRequestStatus;

  @Column({ name: "retry_count", type: "int", default: 0 })
  retryCount: number;

  @Column({ name: "next_run_at", type: "timestamp", default: () => "now()" })
  nextRunAt: Date;

  @Column({ name: "last_error", type: "text", nullable: true })
  lastError: string | null;

  @Column({ name: "payload", type: "jsonb", nullable: true })
  payload: Record<string, unknown>;

  @Column({ name: "is_deleted", default: false })
  isDeleted: boolean;

  @DeleteDateColumn({ name: "deleted_at" })
  deletedAt: Date | null;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;
}
