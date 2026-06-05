import { IsString, IsOptional, IsEnum, IsArray, ValidateNested, IsBoolean, MaxLength, IsNumber } from "class-validator";
import { Type } from "class-transformer";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { CreateDocumentLinkDto } from "./create-document-link.dto";

export class CreateContactEntryDto {
  @ApiProperty({ example: "email" })
  @IsString()
  @IsEnum(["email", "phone"])
  type: string;

  @ApiPropertyOptional({ example: "Main" })
  @IsOptional()
  @IsString()
  label?: string;

  @ApiProperty({ example: "test@example.com" })
  @IsString()
  value: string;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  isPrimary?: boolean;
}

export class CreateContactPersonDto {
  @ApiProperty({ example: "John Doe" })
  @IsString()
  @MaxLength(255)
  fullName: string;

  @ApiPropertyOptional({ example: "Manager" })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  roleTitle?: string;
}

export class CreatePrintingHouseDto {
  @ApiProperty({ example: "PH-001" })
  @IsString()
  @MaxLength(50)
  code: string;

  @ApiProperty({ example: "SwiftPOD" })
  @IsString()
  @MaxLength(255)
  companyName: string;

  @ApiPropertyOptional({ example: "https://res.cloudinary.com/..." })
  @IsOptional()
  @IsString()
  logoUrl?: string;

  @ApiPropertyOptional({ example: "Good" })
  @IsOptional()
  @IsEnum(["Good", "Medium", "Bad"])
  qualityRating?: string;

  @ApiPropertyOptional({ example: ["US", "VN"] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  shippingCountries?: string[];

  @ApiPropertyOptional({ example: "High speed printing" })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ example: 1000 })
  @IsOptional()
  @IsNumber()
  walletBalance?: number;

  @ApiPropertyOptional({ example: "TAX12345" })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  taxCode?: string;

  @ApiPropertyOptional({ example: "123 Main St" })
  @IsOptional()
  @IsString()
  address?: string;

  @ApiPropertyOptional({ example: "active" })
  @IsOptional()
  @IsEnum(["active", "inactive", "suspended", "blacklisted"])
  operationalStatus?: string;

  @ApiPropertyOptional({ example: "normal" })
  @IsOptional()
  @IsEnum(["high", "normal", "low"])
  priorityLevel?: string;

  @ApiPropertyOptional({ example: "unverified" })
  @IsOptional()
  @IsEnum(["verified", "pending_audit", "unverified"])
  verificationStatus?: string;

  @ApiPropertyOptional({ example: "standard" })
  @IsOptional()
  @IsEnum(["economy", "standard", "premium"])
  pricingLevel?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  paymentTermsNotes?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  internalReviewNotes?: string;

  @ApiPropertyOptional({ type: [CreateContactEntryDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateContactEntryDto)
  contacts?: CreateContactEntryDto[];

  @ApiPropertyOptional({ type: [CreateContactPersonDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateContactPersonDto)
  contactPersons?: CreateContactPersonDto[];

  @ApiPropertyOptional({ type: [CreateDocumentLinkDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateDocumentLinkDto)
  documents?: CreateDocumentLinkDto[];
}
