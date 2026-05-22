import { MigrationInterface, QueryRunner } from "typeorm";
import * as bcrypt from "bcrypt";

export class SessionAndAdminSeed1779338831039 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Create session table for connect-pg-simple
        await queryRunner.query(`
            CREATE TABLE "session" (
                "sid" varchar NOT NULL COLLATE "default",
                "sess" json NOT NULL,
                "expire" timestamp(6) NOT NULL
            ) WITH (OIDS=FALSE);
            
            ALTER TABLE "session" ADD CONSTRAINT "session_pkey" PRIMARY KEY ("sid") NOT DEFERRABLE INITIALLY IMMEDIATE;
            CREATE INDEX "IDX_session_expire" ON "session" ("expire");
        `);

        // Seed default admin user (password: admin123)
        const passwordHash = await bcrypt.hash('admin123', 12);
        await queryRunner.query(`
            INSERT INTO "users" ("username", "password_hash", "full_name", "role", "is_deleted", "created_at") 
            VALUES ('admin', '${passwordHash}', 'System Admin', 'Admin', false, now())
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Remove admin user
        await queryRunner.query(`
            DELETE FROM "users" WHERE "username" = 'admin'
        `);

        // Drop session table
        await queryRunner.query(`
            DROP TABLE "session" CASCADE;
        `);
    }
}
