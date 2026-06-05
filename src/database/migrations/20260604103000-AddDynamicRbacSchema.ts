import { MigrationInterface, QueryRunner } from "typeorm";
import {
  RBAC_ACTION_CATALOG,
  RBAC_BASE_ACTION_KEYS,
  RBAC_FEATURE_CATALOG,
} from "../../modules/authorization/rbac/rbac-static-catalog";

export class AddDynamicRbacSchema20260604103000 implements MigrationInterface {
  name = "AddDynamicRbacSchema20260604103000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "system_configs" (
        "id" SERIAL NOT NULL,
        "key" character varying(120) NOT NULL,
        "value" text NOT NULL,
        "description" character varying(255),
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_system_configs" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`CREATE UNIQUE INDEX IF NOT EXISTS "idx_system_configs_key" ON "system_configs" ("key")`);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "rbac_actions" (
        "id" SERIAL NOT NULL,
        "key" character varying(80) NOT NULL,
        "label" character varying(120) NOT NULL,
        "bit_value" integer NOT NULL,
        "type" character varying(20) NOT NULL,
        "is_active" boolean NOT NULL DEFAULT true,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_rbac_actions" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`CREATE UNIQUE INDEX IF NOT EXISTS "idx_rbac_actions_key" ON "rbac_actions" ("key")`);
    await queryRunner.query(`CREATE UNIQUE INDEX IF NOT EXISTS "idx_rbac_actions_bit_value" ON "rbac_actions" ("bit_value")`);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "rbac_modules" (
        "id" SERIAL NOT NULL,
        "site" integer NOT NULL,
        "key" character varying(100) NOT NULL,
        "label" character varying(160) NOT NULL,
        "legacy_module" integer,
        "is_active" boolean NOT NULL DEFAULT true,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_rbac_modules" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`CREATE UNIQUE INDEX IF NOT EXISTS "idx_rbac_modules_site_key" ON "rbac_modules" ("site", "key")`);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "rbac_features" (
        "id" SERIAL NOT NULL,
        "module_id" integer NOT NULL,
        "key" character varying(120) NOT NULL,
        "label" character varying(160) NOT NULL,
        "legacy_feature" integer,
        "is_active" boolean NOT NULL DEFAULT true,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_rbac_features" PRIMARY KEY ("id"),
        CONSTRAINT "FK_rbac_features_module" FOREIGN KEY ("module_id") REFERENCES "rbac_modules"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(`CREATE UNIQUE INDEX IF NOT EXISTS "idx_rbac_features_module_key" ON "rbac_features" ("module_id", "key")`);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "rbac_feature_actions" (
        "id" SERIAL NOT NULL,
        "feature_id" integer NOT NULL,
        "action_id" integer NOT NULL,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_rbac_feature_actions" PRIMARY KEY ("id"),
        CONSTRAINT "FK_rbac_feature_actions_feature" FOREIGN KEY ("feature_id") REFERENCES "rbac_features"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_rbac_feature_actions_action" FOREIGN KEY ("action_id") REFERENCES "rbac_actions"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(`CREATE UNIQUE INDEX IF NOT EXISTS "idx_rbac_feature_actions_feature_action" ON "rbac_feature_actions" ("feature_id", "action_id")`);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "rbac_feature_aliases" (
        "id" SERIAL NOT NULL,
        "module_id" integer NOT NULL,
        "feature_id" integer NOT NULL,
        "alias_key" character varying(120) NOT NULL,
        "reason" character varying(255) NOT NULL,
        "created_by_id" integer,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_rbac_feature_aliases" PRIMARY KEY ("id"),
        CONSTRAINT "FK_rbac_feature_aliases_module" FOREIGN KEY ("module_id") REFERENCES "rbac_modules"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_rbac_feature_aliases_feature" FOREIGN KEY ("feature_id") REFERENCES "rbac_features"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_rbac_feature_aliases_created_by" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE NO ACTION
      )
    `);
    await queryRunner.query(`CREATE UNIQUE INDEX IF NOT EXISTS "idx_rbac_feature_aliases_module_alias" ON "rbac_feature_aliases" ("module_id", "alias_key")`);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "rbac_role_permissions" (
        "id" SERIAL NOT NULL,
        "role_id" integer NOT NULL,
        "module_id" integer NOT NULL,
        "feature_id" integer NOT NULL,
        "action_bit" integer NOT NULL DEFAULT 0,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_rbac_role_permissions" PRIMARY KEY ("id"),
        CONSTRAINT "FK_rbac_role_permissions_role" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_rbac_role_permissions_module" FOREIGN KEY ("module_id") REFERENCES "rbac_modules"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_rbac_role_permissions_feature" FOREIGN KEY ("feature_id") REFERENCES "rbac_features"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(`CREATE UNIQUE INDEX IF NOT EXISTS "idx_rbac_role_permissions_role_feature" ON "rbac_role_permissions" ("role_id", "module_id", "feature_id")`);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "rbac_audit_logs" (
        "id" SERIAL NOT NULL,
        "user_id" integer,
        "action" character varying(80) NOT NULL,
        "entity_type" character varying(80) NOT NULL,
        "entity_id" character varying(80),
        "old_value" jsonb,
        "new_value" jsonb,
        "reason" character varying(500) NOT NULL,
        "ip_address" character varying(45),
        "user_agent" character varying(255),
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_rbac_audit_logs" PRIMARY KEY ("id"),
        CONSTRAINT "FK_rbac_audit_logs_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION
      )
    `);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_rbac_audit_logs_created_at" ON "rbac_audit_logs" ("created_at")`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_rbac_audit_logs_entity" ON "rbac_audit_logs" ("entity_type", "entity_id")`);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "rbac_resolver_mismatches" (
        "id" SERIAL NOT NULL,
        "user_id" integer,
        "mode" character varying(20) NOT NULL,
        "legacy_allowed" boolean NOT NULL,
        "dynamic_allowed" boolean NOT NULL,
        "method" character varying(16),
        "path" character varying(500),
        "required_permissions" jsonb NOT NULL,
        "alert_status" character varying(20) NOT NULL DEFAULT 'pending',
        "alert_error" text,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_rbac_resolver_mismatches" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "idx_rbac_resolver_mismatches_created_at" ON "rbac_resolver_mismatches" ("created_at")`);

    await this.seedActions(queryRunner);
    await this.seedModulesAndFeatures(queryRunner);
    await this.seedBaseFeatureActions(queryRunner);
    await this.seedResolverMode(queryRunner);
    await this.seedDynamicRolePermissions(queryRunner);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "rbac_resolver_mismatches"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "rbac_audit_logs"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "rbac_role_permissions"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "rbac_feature_aliases"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "rbac_feature_actions"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "rbac_features"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "rbac_modules"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "rbac_actions"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "system_configs"`);
  }

  private async seedActions(queryRunner: QueryRunner): Promise<void> {
    for (const action of RBAC_ACTION_CATALOG) {
      await queryRunner.query(
        `
          INSERT INTO "rbac_actions" ("key", "label", "bit_value", "type", "is_active")
          VALUES ($1, $2, $3, $4, true)
          ON CONFLICT ("key") DO UPDATE
          SET "label" = EXCLUDED."label",
              "bit_value" = EXCLUDED."bit_value",
              "type" = EXCLUDED."type",
              "is_active" = true,
              "updated_at" = now()
        `,
        [action.key, action.label, action.bitValue, action.type],
      );
    }
  }

  private async seedModulesAndFeatures(queryRunner: QueryRunner): Promise<void> {
    const moduleKeys = new Set<string>();
    for (const item of RBAC_FEATURE_CATALOG) {
      const moduleKey = `${item.site}:${item.moduleKey}`;
      if (!moduleKeys.has(moduleKey)) {
        moduleKeys.add(moduleKey);
        await queryRunner.query(
          `
            INSERT INTO "rbac_modules" ("site", "key", "label", "legacy_module", "is_active")
            VALUES ($1, $2, $3, $4, true)
            ON CONFLICT ("site", "key") DO UPDATE
            SET "label" = EXCLUDED."label",
                "legacy_module" = EXCLUDED."legacy_module",
                "is_active" = true,
                "updated_at" = now()
          `,
          [item.site, item.moduleKey, item.moduleLabel, item.legacyModule],
        );
      }

      await queryRunner.query(
        `
          INSERT INTO "rbac_features" ("module_id", "key", "label", "legacy_feature", "is_active")
          SELECT m.id, $3, $4, $5, true
          FROM "rbac_modules" m
          WHERE m.site = $1 AND m.key = $2
          ON CONFLICT ("module_id", "key") DO UPDATE
          SET "label" = EXCLUDED."label",
              "legacy_feature" = EXCLUDED."legacy_feature",
              "is_active" = true,
              "updated_at" = now()
        `,
        [
          item.site,
          item.moduleKey,
          item.featureKey,
          item.featureLabel,
          item.legacyFeature,
        ],
      );
    }
  }

  private async seedBaseFeatureActions(queryRunner: QueryRunner): Promise<void> {
    for (const item of RBAC_FEATURE_CATALOG) {
      for (const actionKey of RBAC_BASE_ACTION_KEYS) {
        await queryRunner.query(
          `
            INSERT INTO "rbac_feature_actions" ("feature_id", "action_id")
            SELECT f.id, a.id
            FROM "rbac_modules" m
            INNER JOIN "rbac_features" f ON f.module_id = m.id
            INNER JOIN "rbac_actions" a ON a.key = $4
            WHERE m.site = $1 AND m.key = $2 AND f.key = $3
            ON CONFLICT ("feature_id", "action_id") DO NOTHING
          `,
          [item.site, item.moduleKey, item.featureKey, actionKey],
        );
      }
    }
  }

  private async seedResolverMode(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `
        INSERT INTO "system_configs" ("key", "value", "description")
        VALUES ('rbac_resolver_mode', 'legacy', 'RBAC resolver mode: legacy, dual, or dynamic')
        ON CONFLICT ("key") DO NOTHING
      `,
    );
  }

  private async seedDynamicRolePermissions(queryRunner: QueryRunner): Promise<void> {
    for (const item of RBAC_FEATURE_CATALOG) {
      const rows: Array<{ role_id: number; action_bit: number }> =
        await queryRunner.query(
          `
            SELECT rp.role_id, COALESCE(BIT_OR(p.action), 0)::int AS action_bit
            FROM "role_permissions" rp
            INNER JOIN "permissions" p ON p.id = rp.permission_id
            WHERE p.site = $1 AND p.module = $2 AND p.feature = $3
            GROUP BY rp.role_id
          `,
          [item.site, item.legacyModule, item.legacyFeature],
        );

      for (const row of rows) {
        await queryRunner.query(
          `
            INSERT INTO "rbac_role_permissions" ("role_id", "module_id", "feature_id", "action_bit")
            SELECT $1, m.id, f.id, $5
            FROM "rbac_modules" m
            INNER JOIN "rbac_features" f ON f.module_id = m.id
            WHERE m.site = $2 AND m.key = $3 AND f.key = $4
            ON CONFLICT ("role_id", "module_id", "feature_id") DO UPDATE
            SET "action_bit" = EXCLUDED."action_bit",
                "updated_at" = now()
          `,
          [row.role_id, item.site, item.moduleKey, item.featureKey, row.action_bit],
        );
      }
    }
  }
}
