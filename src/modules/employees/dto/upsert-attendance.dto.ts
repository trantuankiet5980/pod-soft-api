import { IsString, IsEnum, IsOptional } from 'class-validator';
import { AttendanceStatus } from '../entities/attendance-record.entity';

export class UpsertAttendanceDto {
  @IsString()
  date: string; // Format: YYYY-MM-DD

  @IsEnum(AttendanceStatus)
  status: AttendanceStatus;

  @IsString()
  @IsOptional()
  reason?: string;
}
