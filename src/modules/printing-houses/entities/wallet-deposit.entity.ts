import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
  DeleteDateColumn,
} from "typeorm";
import { User } from "../../users/entities/user.entity";
import { PrintingHouse } from "./printing-house.entity";

@Entity("wallet_deposits")
export class WalletDeposit {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "printing_house_id", type: "int" })
  printingHouseId: number;

  @ManyToOne(() => PrintingHouse, (ph) => ph.walletDeposits)
  @JoinColumn({ name: "printing_house_id" })
  printingHouse: PrintingHouse;

  @Column({ type: "decimal", precision: 15, scale: 2 })
  amount: number;

  @Column({ name: "deposit_date", type: "timestamp", nullable: true })
  depositDate: Date;

  @Column({ type: "text", nullable: true })
  notes: string;

  @Column({ name: "created_by_id", type: "int", nullable: true })
  createdById: number;

  @ManyToOne(() => User)
  @JoinColumn({ name: "created_by_id" })
  createdBy: User;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @Column({ name: "edit_reason", type: "text", nullable: true })
  editReason: string;

  @Column({ name: "updated_by_id", type: "int", nullable: true })
  updatedById: number;

  @ManyToOne(() => User)
  @JoinColumn({ name: "updated_by_id" })
  updatedBy: User;

  @UpdateDateColumn({ name: "updated_at", nullable: true })
  updatedAt: Date;

  @Column({ name: "is_deleted", default: false })
  isDeleted: boolean;

  @DeleteDateColumn({ name: "deleted_at" })
  deletedAt: Date;
}
