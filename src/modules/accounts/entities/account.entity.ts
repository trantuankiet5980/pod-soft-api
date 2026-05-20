import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  DeleteDateColumn,
} from "typeorm";

@Entity("accounts")
export class Account {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "account_name", length: 100, nullable: true })
  accountName: string;

  @Column({ name: "account_type", length: 50, nullable: true })
  accountType: string;

  @Column({ length: 10, default: "USD" })
  currency: string;

  @Column({ name: "is_deleted", default: false })
  isDeleted: boolean;

  @DeleteDateColumn({ name: "deleted_at" })
  deletedAt: Date;
}
