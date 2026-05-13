import { MigrationInterface, QueryRunner } from "typeorm";

export class TasksGroup1715600000002 implements MigrationInterface {
    name = 'TasksGroup1715600000002'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "tasks" (
                "id" SERIAL NOT NULL,
                "title" varchar(255) NOT NULL,
                "description" text,
                "status" varchar(20) NOT NULL DEFAULT 'To-do',
                "tag" varchar(20),
                "priority" varchar(10) NOT NULL DEFAULT 'Medium',
                "assignee_id" integer,
                "created_by" integer,
                "deadline" TIMESTAMP,
                "is_deleted" boolean NOT NULL DEFAULT false,
                "deleted_at" TIMESTAMP,
                "created_at" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "PK_8d12ff38fcc62aaba2cab748738" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            CREATE TABLE "task_checklists" (
                "id" SERIAL NOT NULL,
                "task_id" integer,
                "content" text NOT NULL,
                "is_done" boolean NOT NULL DEFAULT false,
                "is_deleted" boolean NOT NULL DEFAULT false,
                "deleted_at" TIMESTAMP,
                CONSTRAINT "PK_2c04f9abf7f6a70e70ab89e0ff9" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks" ADD CONSTRAINT "FK_89ce9ad080dc24dc4bb434b953d" FOREIGN KEY ("assignee_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "tasks" ADD CONSTRAINT "FK_8a53e414c9f136be44d5c317a3a" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            ALTER TABLE "task_checklists" ADD CONSTRAINT "FK_1c6cc4cb0d8206d9d1b6cf07066" FOREIGN KEY ("task_id") REFERENCES "tasks"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
        await queryRunner.query(`
            CREATE INDEX "idx_tasks_kanban" ON "tasks" ("assignee_id", "status") WHERE is_deleted = false
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "task_checklists" DROP CONSTRAINT "FK_1c6cc4cb0d8206d9d1b6cf07066"`);
        await queryRunner.query(`ALTER TABLE "tasks" DROP CONSTRAINT "FK_8a53e414c9f136be44d5c317a3a"`);
        await queryRunner.query(`ALTER TABLE "tasks" DROP CONSTRAINT "FK_89ce9ad080dc24dc4bb434b953d"`);
        await queryRunner.query(`DROP INDEX "idx_tasks_kanban"`);
        await queryRunner.query(`DROP TABLE "task_checklists"`);
        await queryRunner.query(`DROP TABLE "tasks"`);
    }
}
