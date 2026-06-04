import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";
import { User } from "../../users/entities/user.entity";
import { ContactEntry } from "./contact-entry.entity";
import { ContactPerson } from "./contact-person.entity";
import { DocumentLink } from "./document-link.entity";
import { WalletDeposit } from "./wallet-deposit.entity";

@Entity("printing_houses")
@Index("idx_printing_houses_code", ["code"], { unique: true })
@Index("idx_printing_houses_company_name", ["companyName"])
export class PrintingHouse {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "logo_url", type: "text", nullable: true })
  logoUrl: string;

  @Column({ name: "quality_rating", length: 50, default: "Medium" })
  qualityRating: string;

  @Column({ name: "shipping_countries", type: "simple-array", nullable: true })
  shippingCountries: string[];

  @Column({ type: "text", nullable: true })
  description: string;

  @Column({ name: "wallet_balance", type: "decimal", precision: 15, scale: 2, default: 0 })
  walletBalance: number;

  @Column({ length: 50, unique: true })
  code: string;

  @Column({ name: "company_name", length: 255 })
  companyName: string;

  @Column({ name: "tax_code", length: 100, nullable: true })
  taxCode: string;

  @Column({ type: "text", nullable: true })
  address: string;

  @Column({ name: "operational_status", length: 50, default: "active" })
  operationalStatus: string; // active, inactive, suspended, blacklisted

  @Column({ name: "priority_level", length: 50, default: "normal" })
  priorityLevel: string; // high, normal, low

  @Column({ name: "verification_status", length: 50, default: "unverified" })
  verificationStatus: string; // verified, pending_audit, unverified

  @Column({ name: "pricing_level", length: 50, default: "standard" })
  pricingLevel: string; // economy, standard, premium

  @Column({ name: "payment_terms_notes", type: "text", nullable: true })
  paymentTermsNotes: string;

  @Column({ name: "internal_review_notes", type: "text", nullable: true })
  internalReviewNotes: string;

  @Column({ name: "updated_by_id", type: "int", nullable: true })
  updatedById: number;

  @ManyToOne(() => User)
  @JoinColumn({ name: "updated_by_id" })
  updatedBy: User;

  @Column({ name: "is_deleted", default: false })
  isDeleted: boolean;

  @DeleteDateColumn({ name: "deleted_at" })
  deletedAt: Date;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;

  @OneToMany(() => ContactEntry, (entry) => entry.printingHouse, { cascade: true })
  contacts: ContactEntry[];

  @OneToMany(() => ContactPerson, (person) => person.printingHouse, { cascade: true })
  contactPersons: ContactPerson[];

  @OneToMany(() => DocumentLink, (doc) => doc.printingHouse, { cascade: true })
  documents: DocumentLink[];

  @OneToMany(() => WalletDeposit, (deposit) => deposit.printingHouse, { cascade: true })
  walletDeposits: WalletDeposit[];
}
