import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Exclude, Expose, Type } from "class-transformer";
import { PermissionResponseDto } from "../../authorization/dto/permission-response.dto";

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
  @ApiPropertyOptional()
  departmentId: number | null;

  @Expose()
  @ApiPropertyOptional()
  departmentObj: any;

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

  /**
   * Computed highest-priority role via User entity getter.
   * Priority: admin > staff (Employee).
   */
  @Expose()
  @ApiProperty({ example: "Admin", enum: ["Admin", "Employee"] })
  role: string;

  /**
   * All role names assigned to this user (from user_roles table).
   * Computed explicitly in the controller.
   * e.g. ["Admin", "Staff"]
   */
  @Expose()
  @ApiProperty({ example: ["Admin", "Staff"], type: [String] })
  roles: string[];

  /**
   * Effective permissions of this user (union of all role permissions).
   * Populated in /auth/me endpoint for RBAC NAV filtering.
   */
  @Expose()
  @ApiPropertyOptional({ type: () => [PermissionResponseDto] })
  @Type(() => PermissionResponseDto)
  permissions?: PermissionResponseDto[];
}
