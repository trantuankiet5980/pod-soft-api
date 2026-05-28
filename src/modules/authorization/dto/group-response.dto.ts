import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Exclude, Expose, Transform, Type } from "class-transformer";
import { RoleResponseDto } from "./role-response.dto";
import { UserResponseDto } from "../../users/dto/user-response.dto";

@Exclude()
export class GroupResponseDto {
  @Expose()
  @ApiProperty({ example: 1 })
  id: number;

  @Expose()
  @ApiProperty({ example: "Design Team" })
  name: string;

  @Expose()
  @ApiPropertyOptional({ example: "All design members" })
  description: string | null;

  @Expose()
  @ApiProperty()
  createdAt: Date;

  @Expose()
  @ApiProperty()
  updatedAt: Date;

  @Expose()
  @ApiPropertyOptional({ type: () => [RoleResponseDto] })
  @Transform(({ value, obj }) => {
    if (obj && obj.groupRoles) {
      return obj.groupRoles.map((gr: any) => gr.role).filter(Boolean);
    }
    return value;
  })
  @Type(() => RoleResponseDto)
  roles?: RoleResponseDto[];

  @Expose()
  @ApiPropertyOptional({ type: () => [UserResponseDto] })
  @Type(() => UserResponseDto)
  users?: UserResponseDto[];
}
