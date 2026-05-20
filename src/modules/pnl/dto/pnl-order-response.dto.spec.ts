import {
  PnlItemResponseDto,
  PnlOrderResponseDto,
} from "./pnl-order-response.dto";

describe("P&L order response DTOs", () => {
  it("can be instantiated", () => {
    expect(new PnlItemResponseDto()).toBeInstanceOf(PnlItemResponseDto);
    expect(new PnlOrderResponseDto()).toBeInstanceOf(PnlOrderResponseDto);
  });
});
