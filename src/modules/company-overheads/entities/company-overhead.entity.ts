import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";

@Entity("company_overheads")
@Index("idx_company_overheads_overhead_date", ["overheadDate"])
@Index("idx_company_overheads_platform", ["platform"])
export class CompanyOverhead {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "overhead_date", type: "date" })
  overheadDate: string;

  @Column({ type: "varchar", length: 100, nullable: true })
  platform: string | null;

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
