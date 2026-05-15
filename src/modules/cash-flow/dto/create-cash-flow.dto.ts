import { ApiPropertyOptional } from "@nestjs/swagger";
import { IsInt, IsOptional, IsString, IsNumber, IsDate } from "class-validator";
import { Type } from "class-transformer";

export class CreateCashFlowDto {
  @ApiPropertyOptional()
  @IsInt()
  @IsOptional()
  orderId?: number;

  @ApiPropertyOptional()
  @IsInt()
  @IsOptional()
  platformId?: number;

  @ApiPropertyOptional()
  @IsInt()
  @IsOptional()
  destinationAccountId?: number;

  @ApiPropertyOptional()
  @IsNumber()
  @IsOptional()
  amountExpected?: number;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  currentStatus?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  holdReason?: string;

  @ApiPropertyOptional()
  @Type(() => Date)
  @IsDate()
  @IsOptional()
  expectedPayoutDate?: Date;
}
