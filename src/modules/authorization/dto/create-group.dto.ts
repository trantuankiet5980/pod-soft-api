import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  IsString,
  IsNotEmpty,
  IsOptional,
} from "class-validator";

export class CreateGroupDto {
  @ApiProperty({ example: "Design Team" })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional({ example: "All design members" })
  @IsString()
  @IsOptional()
  description?: string;
}
