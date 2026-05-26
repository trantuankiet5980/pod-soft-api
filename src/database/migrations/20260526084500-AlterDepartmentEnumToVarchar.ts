import { MigrationInterface, QueryRunner } from "typeorm";

export class AlterDepartmentEnumToVarchar20260526084500 implements MigrationInterface {
    name = 'AlterDepartmentEnumToVarchar20260526084500';

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Add department as varchar(100) nullable if it doesn't exist yet
        // (Previous migrations may have dropped the enum version without re-adding it)
        await queryRunner.query(`
            DO $$ BEGIN
                IF NOT EXISTS (
                    SELECT 1 FROM information_schema.columns
                    WHERE table_name = 'users' AND column_name = 'department'
                ) THEN
                    ALTER TABLE "users" ADD "department" character varying(100);
                END IF;
            END $$;
        `);
        // Drop old enum type if it still lingers
        await queryRunner.query(`DROP TYPE IF EXISTS "public"."users_department_enum"`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN IF EXISTS "department"`);
    }
}
