import { MigrationInterface, QueryRunner } from "typeorm";

export class CashFlowCustomerPaid1715600000006 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "cash_flow_transactions" ADD "customer_paid_amount" numeric(15,2)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "cash_flow_transactions" DROP COLUMN "customer_paid_amount"`,
    );
  }
}
