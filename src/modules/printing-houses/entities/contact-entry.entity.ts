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
import { PrintingHouse } from "./printing-house.entity";

@Entity("printing_house_contacts")
export class ContactEntry {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "printing_house_id" })
  printingHouseId: number;

  @ManyToOne(() => PrintingHouse, (ph) => ph.contacts, { onDelete: "CASCADE" })
  @JoinColumn({ name: "printing_house_id" })
  printingHouse: PrintingHouse;

  @Column({ length: 50 })
  type: string; // email, phone

  @Column({ length: 100, nullable: true })
  label: string; // Main, Billing, Sales

  @Column({ length: 255 })
  value: string;

  @Column({ name: "is_primary", default: false })
  isPrimary: boolean;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;

  @Column({ name: "is_deleted", default: false })
  isDeleted: boolean;

  @DeleteDateColumn({ name: "deleted_at" })
  deletedAt: Date;
}
