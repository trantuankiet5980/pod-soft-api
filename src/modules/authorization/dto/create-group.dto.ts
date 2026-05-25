import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsArray,
  IsInt,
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

  @ApiPropertyOptional({ type: [Number], example: [1, 2] })
  @IsArray()
  @IsInt({ each: true })
  @IsOptional()
  userIds?: number[];
}
