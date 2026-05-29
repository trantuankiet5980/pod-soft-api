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

@Entity("printing_house_documents")
export class DocumentLink {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "printing_house_id" })
  printingHouseId: number;

  @ManyToOne(() => PrintingHouse, (ph) => ph.documents, { onDelete: "CASCADE" })
  @JoinColumn({ name: "printing_house_id" })
  printingHouse: PrintingHouse;

  @Column({ length: 255 })
  name: string;

  @Column({ type: "text" })
  url: string;

  @Column({ type: "text", nullable: true })
  notes: string;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;

  @Column({ name: "is_deleted", default: false })
  isDeleted: boolean;

  @DeleteDateColumn({ name: "deleted_at" })
  deletedAt: Date;
}
