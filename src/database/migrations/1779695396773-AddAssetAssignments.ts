import { MigrationInterface, QueryRunner } from "typeorm";

export class AddAssetAssignments1779695396773 implements MigrationInterface {
    name = 'AddAssetAssignments1779695396773'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "assets" DROP CONSTRAINT "FK_6ce7e037e1bac19ddf02d1d82d6"`);
        await queryRunner.query(`CREATE TABLE "departments" ("id" SERIAL NOT NULL, "name" character varying(100) NOT NULL, "description" text, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_839517a681a86bb84cbcc6a1e9d" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."asset_assignments_status_enum" AS ENUM('AVAILABLE', 'IN_USE', 'MAINTENANCE', 'BROKEN', 'DISPOSED')`);
        await queryRunner.query(`CREATE TABLE "asset_assignments" ("id" SERIAL NOT NULL, "asset_id" integer NOT NULL, "user_id" integer, "department_id" integer, "quantity" integer NOT NULL DEFAULT '1', "status" "public"."asset_assignments_status_enum" NOT NULL DEFAULT 'IN_USE', "notes" text, "assigned_at" TIMESTAMP NOT NULL DEFAULT now(), "returned_at" TIMESTAMP, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_20629cd9ab403e64604ce5e36b3" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "assets" DROP COLUMN "status"`);
        await queryRunner.query(`DROP TYPE "public"."assets_status_enum"`);
        await queryRunner.query(`ALTER TABLE "assets" DROP COLUMN "assigned_to"`);
        await queryRunner.query(`ALTER TABLE "assets" DROP COLUMN "location"`);
        await queryRunner.query(`ALTER TABLE "users" ADD "department_id" integer`);
        await queryRunner.query(`ALTER TABLE "assets" ADD "quantity" integer NOT NULL DEFAULT '1'`);
        await queryRunner.query(`ALTER TABLE "assets" ADD "in_use_quantity" integer NOT NULL DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "assets" ADD "damaged_quantity" integer NOT NULL DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "assets" ADD "repairing_quantity" integer NOT NULL DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "assets" ADD "disposed_quantity" integer NOT NULL DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "users" ADD CONSTRAINT "FK_0921d1972cf861d568f5271cd85" FOREIGN KEY ("department_id") REFERENCES "departments"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "asset_assignments" ADD CONSTRAINT "FK_3b81c0dcc6a4264cbd0b548fa7b" FOREIGN KEY ("asset_id") REFERENCES "assets"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "asset_assignments" ADD CONSTRAINT "FK_8f63f1e4acfd969a774a3c68ca2" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "asset_assignments" ADD CONSTRAINT "FK_0cc82c568d7c1b0260d3deb41ad" FOREIGN KEY ("department_id") REFERENCES "departments"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "asset_assignments" DROP CONSTRAINT "FK_0cc82c568d7c1b0260d3deb41ad"`);
        await queryRunner.query(`ALTER TABLE "asset_assignments" DROP CONSTRAINT "FK_8f63f1e4acfd969a774a3c68ca2"`);
        await queryRunner.query(`ALTER TABLE "asset_assignments" DROP CONSTRAINT "FK_3b81c0dcc6a4264cbd0b548fa7b"`);
        await queryRunner.query(`ALTER TABLE "users" DROP CONSTRAINT "FK_0921d1972cf861d568f5271cd85"`);
        await queryRunner.query(`ALTER TABLE "assets" DROP COLUMN "disposed_quantity"`);
        await queryRunner.query(`ALTER TABLE "assets" DROP COLUMN "repairing_quantity"`);
        await queryRunner.query(`ALTER TABLE "assets" DROP COLUMN "damaged_quantity"`);
        await queryRunner.query(`ALTER TABLE "assets" DROP COLUMN "in_use_quantity"`);
        await queryRunner.query(`ALTER TABLE "assets" DROP COLUMN "quantity"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "department_id"`);
        await queryRunner.query(`ALTER TABLE "assets" ADD "location" character varying(200)`);
        await queryRunner.query(`ALTER TABLE "assets" ADD "assigned_to" integer`);
        await queryRunner.query(`CREATE TYPE "public"."assets_status_enum" AS ENUM('AVAILABLE', 'IN_USE', 'MAINTENANCE', 'BROKEN', 'DISPOSED')`);
        await queryRunner.query(`ALTER TABLE "assets" ADD "status" "public"."assets_status_enum" NOT NULL DEFAULT 'AVAILABLE'`);
        await queryRunner.query(`DROP TABLE "asset_assignments"`);
        await queryRunner.query(`DROP TYPE "public"."asset_assignments_status_enum"`);
        await queryRunner.query(`DROP TABLE "departments"`);
        await queryRunner.query(`ALTER TABLE "assets" ADD CONSTRAINT "FK_6ce7e037e1bac19ddf02d1d82d6" FOREIGN KEY ("assigned_to") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

}
