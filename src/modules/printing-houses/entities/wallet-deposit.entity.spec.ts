import { WalletDeposit } from "./wallet-deposit.entity";

describe("WalletDeposit Entity", () => {
  it("should be defined", () => {
    const entity = new WalletDeposit();
    expect(entity).toBeDefined();
  });
});
