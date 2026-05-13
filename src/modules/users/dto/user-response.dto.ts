import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Exclude } from 'class-transformer';
import { UserRole } from '../entities/user.entity';

export class UserResponseDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'johndoe' })
  username: string;

  @Exclude()
  passwordHash: string;

  @ApiPropertyOptional({ example: 'John Doe' })
  fullName: string;

  @ApiPropertyOptional({ enum: UserRole, example: UserRole.EMPLOYEE })
  role: UserRole;

  @ApiProperty({ example: false })
  isDeleted: boolean;

  @ApiPropertyOptional()
  deletedAt: Date;

  @ApiProperty()
  createdAt: Date;
}
