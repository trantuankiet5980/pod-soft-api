import { MigrationInterface, QueryRunner } from "typeorm";

export class AddTaskManagementEntities1780889522965 implements MigrationInterface {
    name = 'AddTaskManagementEntities1780889522965'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "task_workspaces" ("id" SERIAL NOT NULL, "name" character varying(255) NOT NULL, "description" text, "prefix" character varying(20) NOT NULL, "task_counter" integer NOT NULL DEFAULT '0', "department_id" integer, "group_id" integer, "created_by_id" integer NOT NULL, "is_deleted" boolean NOT NULL DEFAULT false, "deleted_at" TIMESTAMP, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_5a4b5c806b04647a233dc8b4302" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "task_priorities" ("id" SERIAL NOT NULL, "name" character varying(50) NOT NULL, "color" character varying(20) NOT NULL, "icon" character varying(50), "level" integer NOT NULL, "is_default" boolean NOT NULL DEFAULT false, "is_deleted" boolean NOT NULL DEFAULT false, "deleted_at" TIMESTAMP, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_aa148974939142ee75716ee34e3" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "task_labels" ("id" SERIAL NOT NULL, "name" character varying(100) NOT NULL, "color" character varying(20) NOT NULL, "workspace_id" integer NOT NULL, "is_deleted" boolean NOT NULL DEFAULT false, "deleted_at" TIMESTAMP, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_72402f2c22ceabc2e73b718c321" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "task_comments" ("id" SERIAL NOT NULL, "content" text NOT NULL, "task_id" integer NOT NULL, "author_id" integer NOT NULL, "is_deleted" boolean NOT NULL DEFAULT false, "deleted_at" TIMESTAMP, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_83b99b0b03db29d4cafcb579b77" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "task_attachments" ("id" SERIAL NOT NULL, "file_name" character varying(255) NOT NULL, "file_url" text NOT NULL, "public_id" character varying(255) NOT NULL, "file_type" character varying(50) NOT NULL, "file_size" integer, "task_id" integer NOT NULL, "uploaded_by_id" integer NOT NULL, "is_deleted" boolean NOT NULL DEFAULT false, "deleted_at" TIMESTAMP, "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_34eb9e5133310a488eaba0be28a" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "task_activities" ("id" SERIAL NOT NULL, "action" character varying(100) NOT NULL, "description" text NOT NULL, "task_id" integer NOT NULL, "user_id" integer NOT NULL, "metadata" jsonb, "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_b7b39b92ce3a5cd42cf81a0dd3a" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "task_workspace_members" ("workspace_id" integer NOT NULL, "user_id" integer NOT NULL, CONSTRAINT "PK_41bace3ac681ffa8b1eaade14b5" PRIMARY KEY ("workspace_id", "user_id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_bdb49e826d01f22e6ff608076c" ON "task_workspace_members" ("workspace_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_7737ab6b512b3fa95d9138951d" ON "task_workspace_members" ("user_id") `);
        await queryRunner.query(`CREATE TABLE "task_task_labels" ("task_id" integer NOT NULL, "label_id" integer NOT NULL, CONSTRAINT "PK_412107e4de55c975067b34e95a6" PRIMARY KEY ("task_id", "label_id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_dd66f9843c3405956c9cb6c1cb" ON "task_task_labels" ("task_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_d6322239cbbeb9942ff4ddff82" ON "task_task_labels" ("label_id") `);
        await queryRunner.query(`ALTER TABLE "tasks" ADD "workspace_id" integer`);
        await queryRunner.query(`ALTER TABLE "tasks" ADD "task_code" character varying(50)`);
        await queryRunner.query(`ALTER TABLE "tasks" ADD CONSTRAINT "UQ_2a18b972050e6c282b8b2d43b85" UNIQUE ("task_code")`);
        await queryRunner.query(`ALTER TABLE "tasks" ADD "priority_id" integer`);
        
        // --- DATA MIGRATION ---
        
        // 1. Seed Priorities
        await queryRunner.query(`
            INSERT INTO "task_priorities" ("name", "color", "level", "is_default") VALUES
            ('Urgent', '#ef4444', 4, false),
            ('High', '#f97316', 3, false),
            ('Medium', '#3b82f6', 2, true),
            ('Low', '#10b981', 1, false);
        `);
        
        // 2. Map existing priority
        await queryRunner.query(`
            UPDATE "tasks"
            SET "priority_id" = (SELECT id FROM task_priorities WHERE name = "tasks"."priority" LIMIT 1)
        `);
        
        // 3. Drop old priority
        await queryRunner.query(`ALTER TABLE "tasks" DROP COLUMN "priority"`);
        
        // 4. Seed Default Workspace
        await queryRunner.query(`
            INSERT INTO "task_workspaces" ("name", "prefix", "task_counter", "created_by_id")
            VALUES ('Default Workspace', 'TSK', 0, COALESCE((SELECT id FROM users LIMIT 1), 1));
        `);
        
        // 5. Map workspace_id and task_code
        await queryRunner.query(`
            UPDATE "tasks" 
            SET "workspace_id" = (SELECT id FROM task_workspaces WHERE name = 'Default Workspace' LIMIT 1),
                "task_code" = 'TSK-' || LPAD(id::text, 4, '0')
        `);
        
        // 6. Set NOT NULL
        await queryRunner.query(`ALTER TABLE "tasks" ALTER COLUMN "workspace_id" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "tasks" ALTER COLUMN "task_code" SET NOT NULL`);
        
        // ----------------------
        await queryRunner.query(`ALTER TABLE "tasks" ADD "position" integer NOT NULL DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "tasks" ADD "start_date" TIMESTAMP`);
        await queryRunner.query(`ALTER TABLE "tasks" ADD "updated_at" TIMESTAMP NOT NULL DEFAULT now()`);
        await queryRunner.query(`ALTER TABLE "task_workspaces" ADD CONSTRAINT "FK_44b88fdd6b52a3e81c1a128a2f8" FOREIGN KEY ("department_id") REFERENCES "departments"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "task_workspaces" ADD CONSTRAINT "FK_9e198af2c1f801dcf445e809e71" FOREIGN KEY ("group_id") REFERENCES "groups"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "task_workspaces" ADD CONSTRAINT "FK_d5283afca735fd14c732288a971" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "task_labels" ADD CONSTRAINT "FK_f2dd6dec3cd26a84cb6c737e7c6" FOREIGN KEY ("workspace_id") REFERENCES "task_workspaces"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "task_comments" ADD CONSTRAINT "FK_ba9e465cfc707006e60aae59946" FOREIGN KEY ("task_id") REFERENCES "tasks"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "task_comments" ADD CONSTRAINT "FK_76901a920ba9ec5be8dbd64d747" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "task_attachments" ADD CONSTRAINT "FK_8c07320adec50a39744a4a301d3" FOREIGN KEY ("task_id") REFERENCES "tasks"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "task_attachments" ADD CONSTRAINT "FK_f59ecd8397edd6feb02aec389b2" FOREIGN KEY ("uploaded_by_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "task_activities" ADD CONSTRAINT "FK_6c16dbc1f4693fc90f1a7f87a96" FOREIGN KEY ("task_id") REFERENCES "tasks"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "task_activities" ADD CONSTRAINT "FK_abbe268557f0c4fd08d21e7248b" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "tasks" ADD CONSTRAINT "FK_5cb6ca4667dfa947871694da959" FOREIGN KEY ("workspace_id") REFERENCES "task_workspaces"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "tasks" ADD CONSTRAINT "FK_5d1c8f7898b5b84ad5ce08fcff8" FOREIGN KEY ("priority_id") REFERENCES "task_priorities"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "task_workspace_members" ADD CONSTRAINT "FK_bdb49e826d01f22e6ff608076cf" FOREIGN KEY ("workspace_id") REFERENCES "task_workspaces"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "task_workspace_members" ADD CONSTRAINT "FK_7737ab6b512b3fa95d9138951da" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "task_task_labels" ADD CONSTRAINT "FK_dd66f9843c3405956c9cb6c1cb3" FOREIGN KEY ("task_id") REFERENCES "tasks"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "task_task_labels" ADD CONSTRAINT "FK_d6322239cbbeb9942ff4ddff824" FOREIGN KEY ("label_id") REFERENCES "task_labels"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "task_task_labels" DROP CONSTRAINT "FK_d6322239cbbeb9942ff4ddff824"`);
        await queryRunner.query(`ALTER TABLE "task_task_labels" DROP CONSTRAINT "FK_dd66f9843c3405956c9cb6c1cb3"`);
        await queryRunner.query(`ALTER TABLE "task_workspace_members" DROP CONSTRAINT "FK_7737ab6b512b3fa95d9138951da"`);
        await queryRunner.query(`ALTER TABLE "task_workspace_members" DROP CONSTRAINT "FK_bdb49e826d01f22e6ff608076cf"`);
        await queryRunner.query(`ALTER TABLE "tasks" DROP CONSTRAINT "FK_5d1c8f7898b5b84ad5ce08fcff8"`);
        await queryRunner.query(`ALTER TABLE "tasks" DROP CONSTRAINT "FK_5cb6ca4667dfa947871694da959"`);
        await queryRunner.query(`ALTER TABLE "task_activities" DROP CONSTRAINT "FK_abbe268557f0c4fd08d21e7248b"`);
        await queryRunner.query(`ALTER TABLE "task_activities" DROP CONSTRAINT "FK_6c16dbc1f4693fc90f1a7f87a96"`);
        await queryRunner.query(`ALTER TABLE "task_attachments" DROP CONSTRAINT "FK_f59ecd8397edd6feb02aec389b2"`);
        await queryRunner.query(`ALTER TABLE "task_attachments" DROP CONSTRAINT "FK_8c07320adec50a39744a4a301d3"`);
        await queryRunner.query(`ALTER TABLE "task_comments" DROP CONSTRAINT "FK_76901a920ba9ec5be8dbd64d747"`);
        await queryRunner.query(`ALTER TABLE "task_comments" DROP CONSTRAINT "FK_ba9e465cfc707006e60aae59946"`);
        await queryRunner.query(`ALTER TABLE "task_labels" DROP CONSTRAINT "FK_f2dd6dec3cd26a84cb6c737e7c6"`);
        await queryRunner.query(`ALTER TABLE "task_workspaces" DROP CONSTRAINT "FK_d5283afca735fd14c732288a971"`);
        await queryRunner.query(`ALTER TABLE "task_workspaces" DROP CONSTRAINT "FK_9e198af2c1f801dcf445e809e71"`);
        await queryRunner.query(`ALTER TABLE "task_workspaces" DROP CONSTRAINT "FK_44b88fdd6b52a3e81c1a128a2f8"`);
        await queryRunner.query(`ALTER TABLE "tasks" DROP COLUMN "updated_at"`);
        await queryRunner.query(`ALTER TABLE "tasks" DROP COLUMN "start_date"`);
        await queryRunner.query(`ALTER TABLE "tasks" DROP COLUMN "position"`);
        await queryRunner.query(`ALTER TABLE "tasks" DROP COLUMN "priority_id"`);
        await queryRunner.query(`ALTER TABLE "tasks" DROP CONSTRAINT "UQ_2a18b972050e6c282b8b2d43b85"`);
        await queryRunner.query(`ALTER TABLE "tasks" DROP COLUMN "task_code"`);
        await queryRunner.query(`ALTER TABLE "tasks" DROP COLUMN "workspace_id"`);
        await queryRunner.query(`ALTER TABLE "tasks" ADD "priority" character varying(10) NOT NULL DEFAULT 'Medium'`);
        await queryRunner.query(`DROP INDEX "public"."IDX_d6322239cbbeb9942ff4ddff82"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_dd66f9843c3405956c9cb6c1cb"`);
        await queryRunner.query(`DROP TABLE "task_task_labels"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_7737ab6b512b3fa95d9138951d"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_bdb49e826d01f22e6ff608076c"`);
        await queryRunner.query(`DROP TABLE "task_workspace_members"`);
        await queryRunner.query(`DROP TABLE "task_activities"`);
        await queryRunner.query(`DROP TABLE "task_attachments"`);
        await queryRunner.query(`DROP TABLE "task_comments"`);
        await queryRunner.query(`DROP TABLE "task_labels"`);
        await queryRunner.query(`DROP TABLE "task_priorities"`);
        await queryRunner.query(`DROP TABLE "task_workspaces"`);
    }

}
