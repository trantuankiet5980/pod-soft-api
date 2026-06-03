import { PartialType, OmitType, ApiPropertyOptional } from '@nestjs/swagger';
import { CreateContractDto } from './create-contract.dto';
import { IsOptional, IsString, IsDate } from 'class-validator';
import { Type } from 'class-transformer';

// Generally, we don't update employeeId or type after creation
export class UpdateContractDto extends PartialType(
  OmitType(CreateContractDto, ['employeeId', 'type'] as const)
) {
  // Annex fields are handled via separate annex management, 
  // but if needed here for legacy support:
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  annexNo1?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  annexDate1?: Date;
}
