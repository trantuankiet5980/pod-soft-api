import { PartialType } from "@nestjs/swagger";
import { CreateCashFlowTransactionDto } from "./create-cash-flow-transaction.dto";

export class UpdateCashFlowTransactionDto extends PartialType(
  CreateCashFlowTransactionDto,
) {}
