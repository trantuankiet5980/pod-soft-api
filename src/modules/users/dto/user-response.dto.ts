import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Exclude, Expose } from "class-transformer";
import { UserRole } from "../entities/user.entity";
import { Department } from "../entities/department.entity";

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
  @Expose()
  @ApiPropertyOptional({ type: () => Department })
  department: Department | null;

  @Expose()
  @ApiProperty()
  position: string;

  @Expose()
  @ApiPropertyOptional()
  supervisorId: number | null;

  @Expose()
  @ApiProperty()
  createdAt: Date;
}
