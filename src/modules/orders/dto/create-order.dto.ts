import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  IsString,
  IsNotEmpty,
  IsInt,
  IsOptional,
  IsNumber,
} from "class-validator";
import { Type } from "class-transformer";

export class CreateOrderDto {
  @ApiPropertyOptional({ example: 1 })
  @IsInt()
  @IsOptional()
  platformId?: number;

  @ApiProperty({ example: "ORD-123" })
  @IsString()
  @IsNotEmpty()
  orderCode: string;

  @ApiProperty({ example: "2025-01-01" })
  @Type(() => Date)
  @IsNotEmpty()
  orderDate: Date;

  @ApiPropertyOptional({ example: "John Doe" })
  @IsString()
  @IsOptional()
  customerName?: string;

  @ApiPropertyOptional({ example: 100.5 })
  @IsNumber()
  @IsOptional()
  totalRevenue?: number;

  @ApiPropertyOptional({ example: "Processing" })
  @IsString()
  @IsOptional()
  status?: string;
}
