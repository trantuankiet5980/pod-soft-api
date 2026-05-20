import { PartialType } from "@nestjs/swagger";
import { CreateCompanyOverheadDto } from "./create-company-overhead.dto";

/**
 * PartialType preserves Swagger metadata and class-validator decorators for
 * PATCH requests while allowing partial company overhead updates.
 */
export class UpdateCompanyOverheadDto extends PartialType(
  CreateCompanyOverheadDto,
) {}
