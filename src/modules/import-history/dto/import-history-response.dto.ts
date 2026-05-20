import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsDate, IsNumber, IsOptional, IsString } from "class-validator";

export class ImportHistoryResponseDto {
  @ApiProperty()
  @IsNumber()
  id: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  fileName: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  supplierCode: string;

  @ApiProperty()
  @IsDate()
  uploadDate: Date;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  uploadedById: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  status: string;

  @ApiProperty()
  @IsNumber()
  importedRows: number;

  @ApiProperty()
  @IsNumber()
  errorCount: number;
}
