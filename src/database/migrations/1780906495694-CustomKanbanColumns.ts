import { MigrationInterface, QueryRunner } from "typeorm";

export class CustomKanbanColumns1780906495694 implements MigrationInterface {
    name = 'CustomKanbanColumns1780906495694'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "task_workspaces" ADD "columns" jsonb`);
        await queryRunner.query(`DROP INDEX "public"."idx_tasks_kanban"`);
        await queryRunner.query(`ALTER TABLE "tasks" DROP COLUMN "status"`);
        await queryRunner.query(`ALTER TABLE "tasks" ADD "status" character varying(100) NOT NULL DEFAULT 'To-do'`);
        await queryRunner.query(`CREATE INDEX "idx_tasks_kanban" ON "tasks" ("status") WHERE is_deleted = false`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."idx_tasks_kanban"`);
        await queryRunner.query(`ALTER TABLE "tasks" DROP COLUMN "status"`);
        await queryRunner.query(`ALTER TABLE "tasks" ADD "status" character varying(20) NOT NULL DEFAULT 'To-do'`);
        await queryRunner.query(`CREATE INDEX "idx_tasks_kanban" ON "tasks" ("status") WHERE (is_deleted = false)`);
        await queryRunner.query(`ALTER TABLE "task_workspaces" DROP COLUMN "columns"`);
    }

}
