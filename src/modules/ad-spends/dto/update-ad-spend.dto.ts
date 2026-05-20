import { PartialType } from '@nestjs/swagger';
import { CreateAdSpendDto } from './create-ad-spend.dto';

export class UpdateAdSpendDto extends PartialType(CreateAdSpendDto) {}
