import { MigrationInterface, QueryRunner } from "typeorm";

export class AddChatRbacAndNavItem20260608100000 implements MigrationInterface {
  name = "AddChatRbacAndNavItem20260608100000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    // ── 1. Seed RBAC module: communication ──────────────────────────────
    await queryRunner.query(
      `
        INSERT INTO "rbac_modules" ("site", "key", "label", "legacy_module", "is_active")
        VALUES (1, 'communication', 'Communication', 8, true)
        ON CONFLICT ("site", "key") DO UPDATE
        SET "label" = EXCLUDED."label",
            "legacy_module" = EXCLUDED."legacy_module",
            "is_active" = true,
            "updated_at" = now()
      `,
    );

    // ── 2. Seed RBAC feature: direct-message ────────────────────────────
    await queryRunner.query(
      `
        INSERT INTO "rbac_features" ("module_id", "key", "label", "legacy_feature", "is_active")
        SELECT m.id, 'direct-message', 'Direct Message', 21, true
        FROM "rbac_modules" m
        WHERE m.site = 1 AND m.key = 'communication'
        ON CONFLICT ("module_id", "key") DO UPDATE
        SET "label" = EXCLUDED."label",
            "legacy_feature" = EXCLUDED."legacy_feature",
            "is_active" = true,
            "updated_at" = now()
      `,
    );

    // ── 3. Seed feature actions (view, create) ──────────────────────────
    for (const actionKey of ["view", "create"]) {
      await queryRunner.query(
        `
          INSERT INTO "rbac_feature_actions" ("feature_id", "action_id")
          SELECT f.id, a.id
          FROM "rbac_modules" m
          INNER JOIN "rbac_features" f ON f.module_id = m.id
          INNER JOIN "rbac_actions" a ON a.key = $1
          WHERE m.site = 1 AND m.key = 'communication' AND f.key = 'direct-message'
          ON CONFLICT ("feature_id", "action_id") DO NOTHING
        `,
        [actionKey],
      );
    }

    // ── 4. Seed legacy permissions ──────────────────────────────────────
    // site=1 (Admin), module=8 (COMMUNICATION), feature=21 (DIRECT_MESSAGE)
    for (const action of [1, 2]) {
      // VIEW=1, CREATE=2
      const desc =
        action === 1
          ? "Admin Communication (Direct Message) — View"
          : "Admin Communication (Direct Message) — Create";
      await queryRunner.query(
        `
          INSERT INTO "permissions" ("site", "module", "feature", "action", "description")
          VALUES (1, 8, 21, $1, $2)
          ON CONFLICT ("site", "module", "feature", "action") DO NOTHING
        `,
        [action, desc],
      );
    }

    // ── 5. Seed nav_items entry ─────────────────────────────────────────
    await queryRunner.query(
      `
        INSERT INTO "nav_items" ("key", "label", "href", "icon", "view", "section_key", "position", "is_deleted")
        VALUES ('communication', 'Chat', '/manager/chat', 'MessageCircle', 'manager', 'overview', 2, false)
        ON CONFLICT ("key") DO UPDATE
        SET "label" = EXCLUDED."label",
            "href" = EXCLUDED."href",
            "icon" = EXCLUDED."icon",
            "view" = EXCLUDED."view",
            "section_key" = EXCLUDED."section_key",
            "is_deleted" = false,
            "updated_at" = now()
      `,
    );

    // ── 6. Fix sequences after seeding ──────────────────────────────────
    for (const table of ["rbac_modules", "rbac_features", "rbac_feature_actions", "permissions"]) {
      await queryRunner.query(
        `SELECT setval(pg_get_serial_sequence('"${table}"', 'id'), COALESCE(MAX(id), 1)) FROM "${table}"`,
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Remove nav item
    await queryRunner.query(
      `UPDATE "nav_items" SET "is_deleted" = true, "deleted_at" = now() WHERE "key" = 'communication'`,
    );

    // Remove feature actions
    await queryRunner.query(
      `
        DELETE FROM "rbac_feature_actions"
        WHERE "feature_id" IN (
          SELECT f.id FROM "rbac_features" f
          INNER JOIN "rbac_modules" m ON m.id = f.module_id
          WHERE m.site = 1 AND m.key = 'communication' AND f.key = 'direct-message'
        )
      `,
    );

    // Remove role permissions for this feature
    await queryRunner.query(
      `
        DELETE FROM "rbac_role_permissions"
        WHERE "module_id" IN (SELECT id FROM "rbac_modules" WHERE site = 1 AND key = 'communication')
      `,
    );

    // Remove feature
    await queryRunner.query(
      `
        DELETE FROM "rbac_features"
        WHERE "module_id" IN (SELECT id FROM "rbac_modules" WHERE site = 1 AND key = 'communication')
      `,
    );

    // Remove module
    await queryRunner.query(
      `DELETE FROM "rbac_modules" WHERE site = 1 AND key = 'communication'`,
    );

    // Remove legacy permissions
    await queryRunner.query(
      `DELETE FROM "permissions" WHERE site = 1 AND module = 8 AND feature = 21`,
    );
  }
}
