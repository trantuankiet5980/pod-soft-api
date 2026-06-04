import { validate } from "class-validator";
import { UpdateWalletDepositDto } from "./update-wallet-deposit.dto";

describe("UpdateWalletDepositDto", () => {
  it("should be defined", () => {
    const dto = new UpdateWalletDepositDto();
    expect(dto).toBeDefined();
  });

  it("should validate valid editReason", async () => {
    const dto = new UpdateWalletDepositDto();
    dto.editReason = "Fix amount";
    const errors = await validate(dto);
    expect(errors.length).toBe(0);
  });

  it("should fail if editReason is missing", async () => {
    const dto = new UpdateWalletDepositDto();
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors[0].property).toBe("editReason");
  });
});
