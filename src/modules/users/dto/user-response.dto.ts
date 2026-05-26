import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Exclude, Expose, Type } from "class-transformer";
import { UserRole } from "../entities/user.entity";


@Exclude()
export class UserResponseDto {
  @Expose()
  @ApiProperty({ example: 1 })
  id: number;

  @Expose()
  @ApiProperty({ example: "johndoe" })
  username: string;

  @Expose()
  @ApiPropertyOptional({ example: "John Doe" })
  fullName: string;

  @Expose()
  @ApiPropertyOptional({ example: "john@example.com" })
  email: string;

  @Expose()
  @ApiPropertyOptional({ example: "https://..." })
  avatarUrl: string;

  @Expose()
  @ApiPropertyOptional({ enum: UserRole, example: UserRole.EMPLOYEE })
  role: UserRole;

  @Expose()
  @ApiPropertyOptional()
  dateOfBirth: Date | null;

  @Expose()
  @ApiPropertyOptional()
  address: string | null;

  @Expose()
  @ApiProperty()
  citizenId: string;

  @Expose()
  @ApiPropertyOptional()
  department: string | null;

  @Expose()
  @ApiProperty()
  position: string;

  @Expose()
  @ApiPropertyOptional()
  supervisorId: number | null;

  @Expose()
  @ApiPropertyOptional({ type: () => UserResponseDto })
  @Type(() => UserResponseDto)
  supervisor?: UserResponseDto | null;

  @Expose()
  @ApiProperty()
  isSuperAdmin: boolean;

  @Expose()
  @ApiProperty()
  createdAt: Date;
}
