import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsEnum,
  IsArray,
  IsInt,
  ArrayUnique,
  ArrayNotEmpty,
} from "class-validator";
import { Type } from "class-transformer";
import { RoleType } from "../entities/role.entity";

export class CreateRoleDto {
  @ApiProperty({ example: "Sales Manager" })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional({ example: "Manages sales operations on the staff site" })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ enum: RoleType, default: RoleType.STAFF })
  @IsEnum(RoleType)
  @IsOptional()
  type?: RoleType;

  @ApiProperty({
    description: "Array of Permission IDs to assign to this role (required)",
    example: [1, 5, 9],
    type: [Number],
  })
  @IsArray()
  @ArrayNotEmpty()
  @IsInt({ each: true })
  @ArrayUnique()
  @Type(() => Number)
  permissionIds: number[];
}
