import { validate } from "class-validator";
import { CreateWalletDepositDto } from "./create-wallet-deposit.dto";

describe("CreateWalletDepositDto", () => {
  it("should be defined", () => {
    const dto = new CreateWalletDepositDto();
    expect(dto).toBeDefined();
  });

  it("should validate valid amount", async () => {
    const dto = new CreateWalletDepositDto();
    dto.amount = 100;
    const errors = await validate(dto);
    expect(errors.length).toBe(0);
  });

  it("should fail if amount is missing", async () => {
    const dto = new CreateWalletDepositDto();
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors[0].property).toBe("amount");
  });
});
