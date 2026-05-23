import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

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

  @Column({ type: 'enum', enum: ['manager', 'employee'] })
  view: 'manager' | 'employee';

  @Column({ type: 'jsonb', nullable: true })
  subItems: { label: string; href: string }[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
