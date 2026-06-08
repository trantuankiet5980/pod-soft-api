import { MigrationInterface, QueryRunner } from "typeorm";

export class FixSeededPrimaryKeySequences20260605160000
  implements MigrationInterface
{
  name = "FixSeededPrimaryKeySequences20260605160000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await this.realignSequence(queryRunner, "users", "id");
    await this.realignSequence(queryRunner, "roles", "id");
  }

  public async down(): Promise<void> {
    // Sequence realignment is intentionally not reverted.
  }

  private async realignSequence(
    queryRunner: QueryRunner,
    tableName: string,
    columnName: string,
  ): Promise<void> {
    await queryRunner.query(
      `
        SELECT setval(
          pg_get_serial_sequence($1, $2),
          (
            SELECT GREATEST(COALESCE(MAX("${columnName}"), 1), 1)
            FROM "${tableName}"
          ),
          true
        )
      `,
      [tableName, columnName],
    );
  }
}
