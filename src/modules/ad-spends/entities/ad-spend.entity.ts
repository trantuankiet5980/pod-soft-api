import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";

@Entity("ad_spends")
@Index("idx_ad_spends_spend_date", ["spendDate"])
@Index("idx_ad_spends_channel", ["channel"])
@Index("idx_ad_spends_platform", ["platform"])
export class AdSpend {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "spend_date", type: "date" })
  spendDate: string;

  @Column({ type: "varchar", length: 100 })
  channel: string;

  @Column({ type: "varchar", length: 100, nullable: true })
  platform: string | null;

  @Column({ type: "varchar", length: 100, nullable: true })
  store: string | null;

  @Column({ name: "campaign_id", type: "varchar", length: 255, nullable: true })
  campaignId: string | null;

  @Column({ type: "decimal", precision: 15, scale: 2, default: 0 })
  amount: number;

  @Column({ type: "varchar", length: 10, default: "USD" })
  currency: string;

  @Column({ type: "text", nullable: true })
  note: string | null;

  @Column({ type: "varchar", length: 50, default: "manual" })
  source: string;

  @Column({ name: "raw_source", type: "jsonb", nullable: true })
  rawSource: Record<string, unknown> | null;

  @Column({ name: "is_deleted", default: false })
  isDeleted: boolean;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;

  @DeleteDateColumn({ name: "deleted_at" })
  deletedAt: Date | null;
}
