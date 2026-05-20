import { PartialType } from "@nestjs/swagger";
import { CreateAdSpendDto } from "./create-ad-spend.dto";

/**
 * PartialType preserves the CreateAdSpendDto @ApiPropertyOptional metadata and
 * class-validator decorators such as @IsOptional for partial updates.
 */
export class UpdateAdSpendDto extends PartialType(CreateAdSpendDto) {}
