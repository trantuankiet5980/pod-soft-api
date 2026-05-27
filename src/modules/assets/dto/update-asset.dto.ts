import { PartialType, OmitType } from '@nestjs/swagger';
import { CreateAssetDto } from './create-asset.dto';

// Omit categoryId, departmentId, and employeeId from Update as they should be managed via assignments/category updates
export class UpdateAssetDto extends PartialType(
  OmitType(CreateAssetDto, ['categoryId', 'departmentId', 'employeeId'] as const)
) {}
