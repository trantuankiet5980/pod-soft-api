import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, DeleteDateColumn } from 'typeorm';

@Entity('nav_items')
export class NavItem {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  key: string;

  @Column()
  label: string;

  @Column()
  href: string;

  @Column()
  icon: string;

  @Column({ type: 'varchar', length: 20 })
  view: 'manager' | 'employee';

  @Column({ name: 'section_key', type: 'varchar', length: 80, nullable: true })
  sectionKey: string | null;

  @Column({ type: 'jsonb', nullable: true })
  subItems: { label: string; href: string; feature?: string; module?: string }[];

  @Column({ type: 'int', default: 0 })
  position: number;

  @Column({ name: 'is_deleted', default: false })
  isDeleted: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at' })
  deletedAt: Date;
}
