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

@Entity("printing_house_persons")
export class ContactPerson {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "printing_house_id" })
  printingHouseId: number;

  @ManyToOne(() => PrintingHouse, (ph) => ph.contactPersons, { onDelete: "CASCADE" })
  @JoinColumn({ name: "printing_house_id" })
  printingHouse: PrintingHouse;

  @Column({ name: "full_name", length: 255 })
  fullName: string;

  @Column({ name: "role_title", length: 255, nullable: true })
  roleTitle: string;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;

  @Column({ name: "is_deleted", default: false })
  isDeleted: boolean;

  @DeleteDateColumn({ name: "deleted_at" })
  deletedAt: Date;
}
