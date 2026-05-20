import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsNumber, IsOptional, IsString } from 'class-validator';

export class CreateAdSpendDto {
  @ApiProperty({ example: '2026-05-19' })
  @IsDateString()
  spendDate: string;

  @ApiProperty({ example: 'Facebook' })
  @IsString()
  channel: string;

  @ApiPropertyOptional({ example: 'Shopify' })
  @IsOptional()
  @IsString()
  platform?: string;

  @ApiPropertyOptional({ example: 'Jollimate' })
  @IsOptional()
  @IsString()
  store?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  campaignId?: string;

  @ApiProperty({ example: 125.5 })
  @IsNumber()
  amount: number;

  @ApiPropertyOptional({ default: 'USD' })
  @IsOptional()
  @IsString()
  currency?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  note?: string;
}
