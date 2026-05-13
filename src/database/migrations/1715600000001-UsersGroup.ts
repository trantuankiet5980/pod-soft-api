import { MigrationInterface, QueryRunner } from "typeorm";

export class UsersGroup1715600000001 implements MigrationInterface {
    name = 'UsersGroup1715600000001'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "users" (
                "id" SERIAL NOT NULL,
                "username" varchar(50) NOT NULL,
                "password_hash" text NOT NULL,
                "full_name" varchar(100),
                "role" varchar(20),
                "is_deleted" boolean NOT NULL DEFAULT false,
                "deleted_at" TIMESTAMP,
                "created_at" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "UQ_fe0bb3f6520ee0469504521e710" UNIQUE ("username"),
                CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE TABLE "activity_logs" (
                "id" SERIAL NOT NULL,
                "user_id" integer,
                "action_text" text,
                "created_at" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "PK_b8c0df1117d3b0dfb2f3484f93e" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            ALTER TABLE "activity_logs" ADD CONSTRAINT "FK_a70d9bd1cce16cc9a31a98075bc" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_activity_logs_user" ON "activity_logs" ("user_id", "created_at")
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "activity_logs" DROP CONSTRAINT "FK_a70d9bd1cce16cc9a31a98075bc"`);
        await queryRunner.query(`DROP INDEX "idx_activity_logs_user"`);
        await queryRunner.query(`DROP TABLE "activity_logs"`);
        await queryRunner.query(`DROP TABLE "users"`);
    }
}
