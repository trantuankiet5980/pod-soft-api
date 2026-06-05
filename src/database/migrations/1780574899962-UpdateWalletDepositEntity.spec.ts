import { UpdateWalletDepositEntity1780574899962 } from "./1780574899962-UpdateWalletDepositEntity";

describe("UpdateWalletDepositEntity1780574899962", () => {
  let migration: UpdateWalletDepositEntity1780574899962;

  beforeEach(() => {
    migration = new UpdateWalletDepositEntity1780574899962();
  });

  it("should be defined", () => {
    expect(migration).toBeDefined();
  });

  it("creates the wallet deposit table when it is missing before altering it", async () => {
    const queryRunner = {
      query: jest.fn().mockResolvedValue(undefined),
    };

    await migration.up(queryRunner as any);

    expect(queryRunner.query).toHaveBeenCalledWith(
      expect.stringContaining('CREATE TABLE IF NOT EXISTS "wallet_deposits"'),
    );
    expect(queryRunner.query).toHaveBeenCalledWith(
      'ALTER TABLE "wallet_deposits" DROP CONSTRAINT IF EXISTS "FK_wd_created_by"',
    );
    expect(queryRunner.query).toHaveBeenCalledWith(
      'ALTER TABLE "wallet_deposits" ADD COLUMN IF NOT EXISTS "is_deleted" boolean NOT NULL DEFAULT false',
    );
  });
});
