import { PartialType, ApiPropertyOptional } from "@nestjs/swagger";
import { CreatePositionDto } from "./create-position.dto";
import { IsOptional, IsString } from "class-validator";

export class UpdatePositionDto extends PartialType(CreatePositionDto) {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  name?: string;
}
