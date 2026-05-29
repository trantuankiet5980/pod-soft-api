import { MigrationInterface, QueryRunner } from "typeorm";

export class AddPrintingHouses1780024952096 implements MigrationInterface {
    name = 'AddPrintingHouses1780024952096'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "printing_house_contacts" ("id" SERIAL NOT NULL, "printing_house_id" integer NOT NULL, "type" character varying(50) NOT NULL, "label" character varying(100), "value" character varying(255) NOT NULL, "is_primary" boolean NOT NULL DEFAULT false, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_584e28bf561bdf8d2697aa2d897" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "printing_house_persons" ("id" SERIAL NOT NULL, "printing_house_id" integer NOT NULL, "full_name" character varying(255) NOT NULL, "role_title" character varying(255), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_5c965a62b2c0fbbb48d775910c1" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "printing_house_documents" ("id" SERIAL NOT NULL, "printing_house_id" integer NOT NULL, "name" character varying(255) NOT NULL, "url" text NOT NULL, "notes" text, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_cc298b3b73f26aa672eaf33f122" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "printing_house_ratings" ("id" SERIAL NOT NULL, "printing_house_id" integer NOT NULL, "rated_by_id" integer NOT NULL, "rated_at" TIMESTAMP NOT NULL, "job_reference" character varying(255), "score_quality" integer NOT NULL, "score_delivery" integer NOT NULL, "score_communication" integer NOT NULL, "score_problem_handling" integer NOT NULL, "score_average" numeric(5,2) NOT NULL DEFAULT '0', "notes" text, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_446de4c0301db7b2ce3e8c2aacb" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "printing_houses" ("id" SERIAL NOT NULL, "code" character varying(50) NOT NULL, "company_name" character varying(255) NOT NULL, "tax_code" character varying(100), "address" text, "operational_status" character varying(50) NOT NULL DEFAULT 'active', "priority_level" character varying(50) NOT NULL DEFAULT 'normal', "verification_status" character varying(50) NOT NULL DEFAULT 'unverified', "pricing_level" character varying(50) NOT NULL DEFAULT 'standard', "payment_terms_notes" text, "internal_review_notes" text, "updated_by_id" integer, "is_deleted" boolean NOT NULL DEFAULT false, "deleted_at" TIMESTAMP, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_db4f93c1ec4cb9d742307e880e5" UNIQUE ("code"), CONSTRAINT "PK_3d580f4f0fdad532d0932bf0a6b" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "idx_printing_houses_company_name" ON "printing_houses" ("company_name") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "idx_printing_houses_code" ON "printing_houses" ("code") `);
        await queryRunner.query(`ALTER TABLE "printing_house_contacts" ADD CONSTRAINT "FK_6e77a442df97a94dc824f35a704" FOREIGN KEY ("printing_house_id") REFERENCES "printing_houses"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "printing_house_persons" ADD CONSTRAINT "FK_8373dcea93d159b5520f588055e" FOREIGN KEY ("printing_house_id") REFERENCES "printing_houses"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "printing_house_documents" ADD CONSTRAINT "FK_3344de502882b3353a3a288ebf6" FOREIGN KEY ("printing_house_id") REFERENCES "printing_houses"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "printing_house_ratings" ADD CONSTRAINT "FK_8e90a2cb00e7938ee8a5347a4e3" FOREIGN KEY ("printing_house_id") REFERENCES "printing_houses"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "printing_house_ratings" ADD CONSTRAINT "FK_ad2e58e7b8afdf75cd28339d915" FOREIGN KEY ("rated_by_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "printing_houses" ADD CONSTRAINT "FK_3dd42fd919fdbd8939eb52dd7f3" FOREIGN KEY ("updated_by_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "printing_houses" DROP CONSTRAINT "FK_3dd42fd919fdbd8939eb52dd7f3"`);
        await queryRunner.query(`ALTER TABLE "printing_house_ratings" DROP CONSTRAINT "FK_ad2e58e7b8afdf75cd28339d915"`);
        await queryRunner.query(`ALTER TABLE "printing_house_ratings" DROP CONSTRAINT "FK_8e90a2cb00e7938ee8a5347a4e3"`);
        await queryRunner.query(`ALTER TABLE "printing_house_documents" DROP CONSTRAINT "FK_3344de502882b3353a3a288ebf6"`);
        await queryRunner.query(`ALTER TABLE "printing_house_persons" DROP CONSTRAINT "FK_8373dcea93d159b5520f588055e"`);
        await queryRunner.query(`ALTER TABLE "printing_house_contacts" DROP CONSTRAINT "FK_6e77a442df97a94dc824f35a704"`);
        await queryRunner.query(`DROP INDEX "public"."idx_printing_houses_code"`);
        await queryRunner.query(`DROP INDEX "public"."idx_printing_houses_company_name"`);
        await queryRunner.query(`DROP TABLE "printing_houses"`);
        await queryRunner.query(`DROP TABLE "printing_house_ratings"`);
        await queryRunner.query(`DROP TABLE "printing_house_documents"`);
        await queryRunner.query(`DROP TABLE "printing_house_persons"`);
        await queryRunner.query(`DROP TABLE "printing_house_contacts"`);
    }

}
