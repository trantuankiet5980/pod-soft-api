import {
  PnlAuditItemResponseDto,
  PnlAuditOrderResponseDto,
} from "./pnl-audit-response.dto";

describe("Pnl audit response DTOs", () => {
  it("can be instantiated", () => {
    expect(new PnlAuditItemResponseDto()).toBeInstanceOf(
      PnlAuditItemResponseDto,
    );
    expect(new PnlAuditOrderResponseDto()).toBeInstanceOf(
      PnlAuditOrderResponseDto,
    );
  });
});
