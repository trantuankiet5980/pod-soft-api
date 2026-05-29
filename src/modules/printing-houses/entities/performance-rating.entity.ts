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
import { User } from "../../users/entities/user.entity";

@Entity("printing_house_ratings")
export class PerformanceRating {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "printing_house_id" })
  printingHouseId: number;

  @ManyToOne(() => PrintingHouse, (ph) => ph.ratings, { onDelete: "CASCADE" })
  @JoinColumn({ name: "printing_house_id" })
  printingHouse: PrintingHouse;

  @Column({ name: "rated_by_id", type: "int" })
  ratedById: number;

  @ManyToOne(() => User)
  @JoinColumn({ name: "rated_by_id" })
  ratedBy: User;

  @Column({ name: "rated_at", type: "timestamp" })
  ratedAt: Date;

  @Column({ name: "job_reference", length: 255, nullable: true })
  jobReference: string;

  @Column({ name: "score_quality", type: "int" })
  scoreQuality: number;

  @Column({ name: "score_delivery", type: "int" })
  scoreDelivery: number;

  @Column({ name: "score_communication", type: "int" })
  scoreCommunication: number;

  @Column({ name: "score_problem_handling", type: "int" })
  scoreProblemHandling: number;

  @Column({
    name: "score_average",
    type: "decimal",
    precision: 5,
    scale: 2,
    default: 0,
  })
  scoreAverage: number;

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
