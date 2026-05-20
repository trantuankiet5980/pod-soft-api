import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  DeleteDateColumn,
} from "typeorm";

@Entity("platforms")
export class Platform {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "platform_name", unique: true, length: 50 })
  platformName: string;

  @Column({ name: "is_deleted", default: false })
  isDeleted: boolean;

  @DeleteDateColumn({ name: "deleted_at" })
  deletedAt: Date;
}
