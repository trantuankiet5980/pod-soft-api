import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  IsInt,
  IsOptional,
  IsString,
  IsNumber,
  IsDate,
  IsNotEmpty,
  IsEnum,
} from "class-validator";
import { Type } from "class-transformer";
import { CashFlowStatusEnum } from "../../entities/cash-flow-transaction.entity";

export class CreateCashFlowTransactionDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  txnCode: string;

  @ApiProperty()
  @IsInt()
  @IsNotEmpty()
  platformId: number;

  @ApiPropertyOptional()
  @IsInt()
  @IsOptional()
  destinationAccountId?: number;

  @ApiProperty()
  @IsNumber()
  @IsNotEmpty()
  amount: number;

  @ApiPropertyOptional()
  @IsNumber()
  @IsOptional()
  customerPaidAmount?: number;

  @ApiPropertyOptional({ enum: CashFlowStatusEnum })
  @IsEnum(CashFlowStatusEnum)
  @IsOptional()
  currentStatus?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  holdType?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  holdReason?: string;

  @ApiPropertyOptional()
  @Type(() => Date)
  @IsDate()
  @IsOptional()
  eta?: Date;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  notes?: string;
}
