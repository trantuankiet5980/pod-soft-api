import { IsString, IsEnum, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AttendanceStatus } from '../entities/attendance-record.entity';

export class UpsertAttendanceDto {
  @ApiProperty({ description: 'Format: YYYY-MM-DD' })
  @IsString()
  date: string; // Format: YYYY-MM-DD

  @ApiProperty({ enum: AttendanceStatus })
  @IsEnum(AttendanceStatus)
  status: AttendanceStatus;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  reason?: string;
}
