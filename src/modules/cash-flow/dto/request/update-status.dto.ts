import { ApiProperty } from "@nestjs/swagger";
import { IsString, IsNotEmpty, IsEnum } from "class-validator";
import { CashFlowStatusEnum } from "../../entities/cash-flow-transaction.entity";

export class UpdateStatusDto {
  @ApiProperty({ enum: CashFlowStatusEnum })
  @IsEnum(CashFlowStatusEnum)
  @IsNotEmpty()
  status: string;
}
