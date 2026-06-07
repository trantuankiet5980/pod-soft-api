import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";

export type NavSectionView = "global" | "manager" | "employee";

@Entity("nav_sections")
export class NavSection {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true, length: 80 })
  key: string;

  @Column({ length: 120 })
  label: string;

  @Column({ type: "varchar", length: 20, default: "global" })
  view: NavSectionView;

  @Column({ name: "accent_color", length: 32, default: "#f59e0b" })
  accentColor: string;

  @Column({ type: "int", default: 0 })
  position: number;

  @Column({ name: "is_active", default: true })
  isActive: boolean;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;
}
