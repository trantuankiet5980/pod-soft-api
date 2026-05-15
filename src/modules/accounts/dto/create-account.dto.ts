import { ApiPropertyOptional } from "@nestjs/swagger";
import { IsString, IsOptional, MaxLength } from "class-validator";

export class CreateAccountDto {
  @ApiPropertyOptional({ example: "Main Bank Account" })
  @IsString()
  @IsOptional()
  @MaxLength(100)
  accountName?: string;

  @ApiPropertyOptional({ example: "Checking" })
  @IsString()
  @IsOptional()
  @MaxLength(50)
  accountType?: string;
}
