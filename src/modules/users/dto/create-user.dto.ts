import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsEnum,
  IsEmail,
  MinLength,
  IsDateString,
  IsInt,
} from "class-validator";
import { UserRole } from "../entities/user.entity";

export class CreateUserDto {
  @ApiProperty({ example: "johndoe" })
  @IsString()
  @IsNotEmpty()
  username: string;

  @ApiProperty({ example: "password123" })
  @IsString()
  @MinLength(6)
  @IsNotEmpty()
  passwordHash: string;

  @ApiProperty({ example: "john@example.com" })
  @IsEmail({}, { message: "Email không hợp lệ" })
  @IsNotEmpty({ message: "Email không được để trống" })
  email: string;



  @ApiPropertyOptional({ example: "John Doe" })
  @IsString()
  @IsOptional()
  fullName?: string;

  @ApiPropertyOptional({ enum: UserRole, example: UserRole.EMPLOYEE })
  @IsEnum(UserRole)
  @IsOptional()
  role?: UserRole;

  @ApiPropertyOptional({ example: "1990-01-01" })
  @IsDateString()
  @IsOptional()
  dateOfBirth?: string;

  @ApiPropertyOptional({ example: "123 Main St" })
  @IsString()
  @IsOptional()
  address?: string;

  @ApiProperty({ example: "012345678912" })
  @IsString()
  @IsNotEmpty()
  citizenId: string;

  @ApiProperty({ example: "IT" })
  @IsString()
  @IsOptional()
  department?: string;

  @ApiProperty({ example: "Developer" })
  @IsString()
  @IsNotEmpty()
  position: string;

  @ApiPropertyOptional({ example: 1 })
  @IsInt()
  @IsOptional()
  supervisorId?: number;
}
