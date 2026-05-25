import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Exclude, Expose, Type } from "class-transformer";
import { RoleType } from "../entities/role.entity";
import { PermissionResponseDto } from "./permission-response.dto";

@Exclude()
export class RoleResponseDto {
  @Expose()
  @ApiProperty({ example: 1 })
  id: number;

  @Expose()
  @ApiProperty({ example: "Sales Manager" })
  name: string;

  @Expose()
  @ApiPropertyOptional({ example: "Manages sales operations" })
  description: string | null;

  @Expose()
  @ApiProperty({ enum: RoleType, example: RoleType.STAFF })
  type: RoleType;

  @Expose()
  @ApiPropertyOptional({ type: () => [PermissionResponseDto] })
  @Type(() => PermissionResponseDto)
  permissions: PermissionResponseDto[];

  @Expose()
  @ApiProperty()
  createdAt: Date;

  @Expose()
  @ApiProperty()
  updatedAt: Date;
}
