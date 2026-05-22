import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Exclude, Expose } from "class-transformer";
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
  @ApiProperty()
  createdAt: Date;
}
