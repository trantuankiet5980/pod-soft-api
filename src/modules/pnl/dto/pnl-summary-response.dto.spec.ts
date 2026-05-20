import { PnlSummaryResponseDto } from "./pnl-summary-response.dto";

describe("PnlSummaryResponseDto", () => {
  it("can be instantiated", () => {
    expect(new PnlSummaryResponseDto()).toBeInstanceOf(PnlSummaryResponseDto);
  });
});
