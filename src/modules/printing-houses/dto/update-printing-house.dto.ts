import { PartialType, ApiPropertyOptional } from "@nestjs/swagger";
import { IsOptional, IsString } from "class-validator";
import { CreatePrintingHouseDto } from "./create-printing-house.dto";

export class UpdatePrintingHouseDto extends PartialType(CreatePrintingHouseDto) {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  internalReviewNotes?: string;
}
