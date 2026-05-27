import { PartialType, OmitType, ApiPropertyOptional } from '@nestjs/swagger';
import { CreateAssetDto } from './create-asset.dto';
import { IsOptional, IsString } from 'class-validator';

// Omit categoryId, departmentId, and employeeId from Update as they should be managed via assignments/category updates
export class UpdateAssetDto extends PartialType(
  OmitType(CreateAssetDto, ['categoryId', 'departmentId', 'employeeId'] as const)
) {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  name?: string;
}
