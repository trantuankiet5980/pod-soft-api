require("ts-node/register");
require("tsconfig-paths/register");

const dataSource = require("../src/database/data-source").default;
const {
  RBAC_ACTION_CATALOG,
  RBAC_BASE_ACTION_KEYS,
  RBAC_FEATURE_CATALOG,
} = require("../src/modules/authorization/rbac/rbac-static-catalog");

async function main() {
  const strict = process.argv.includes("--strict");
  await dataSource.initialize();

  try {
    const issues = [];

    const actions = await dataSource.query(
      `SELECT "key", "bit_value" AS "bitValue", "type" FROM "rbac_actions"`,
    );
    const actionByKey = new Map(actions.map((action) => [action.key, action]));

    for (const expected of RBAC_ACTION_CATALOG) {
      const actual = actionByKey.get(expected.key);
      if (!actual) {
        issues.push(`missing action ${expected.key}`);
        continue;
      }
      if (Number(actual.bitValue) !== Number(expected.bitValue)) {
        issues.push(
          `action ${expected.key} bit mismatch: db=${actual.bitValue} catalog=${expected.bitValue}`,
        );
      }
    }

    const modules = await dataSource.query(
      `SELECT "id", "site", "key", "legacy_module" AS "legacyModule" FROM "rbac_modules"`,
    );
    const moduleBySiteKey = new Map(
      modules.map((module) => [`${module.site}:${module.key}`, module]),
    );

    const features = await dataSource.query(`
      SELECT
        m.site AS "site",
        m.key AS "moduleKey",
        f.id AS "featureId",
        f.key AS "featureKey",
        f.legacy_feature AS "legacyFeature"
      FROM "rbac_features" f
      INNER JOIN "rbac_modules" m ON m.id = f.module_id
    `);
    const featureByKey = new Map(
      features.map((feature) => [
        `${feature.site}:${feature.moduleKey}:${feature.featureKey}`,
        feature,
      ]),
    );

    for (const expected of RBAC_FEATURE_CATALOG) {
      const module = moduleBySiteKey.get(`${expected.site}:${expected.moduleKey}`);
      if (!module) {
        issues.push(`missing module ${expected.site}/${expected.moduleKey}`);
        continue;
      }
      if (Number(module.legacyModule) !== Number(expected.legacyModule)) {
        issues.push(
          `module ${expected.site}/${expected.moduleKey} legacy mismatch: db=${module.legacyModule} catalog=${expected.legacyModule}`,
        );
      }

      const feature = featureByKey.get(
        `${expected.site}:${expected.moduleKey}:${expected.featureKey}`,
      );
      if (!feature) {
        issues.push(
          `missing feature ${expected.site}/${expected.moduleKey}/${expected.featureKey}`,
        );
        continue;
      }
      if (Number(feature.legacyFeature) !== Number(expected.legacyFeature)) {
        issues.push(
          `feature ${expected.site}/${expected.moduleKey}/${expected.featureKey} legacy mismatch: db=${feature.legacyFeature} catalog=${expected.legacyFeature}`,
        );
      }
    }

    const featureActions = await dataSource.query(`
      SELECT
        m.site AS "site",
        m.key AS "moduleKey",
        f.key AS "featureKey",
        a.key AS "actionKey"
      FROM "rbac_feature_actions" fa
      INNER JOIN "rbac_features" f ON f.id = fa.feature_id
      INNER JOIN "rbac_modules" m ON m.id = f.module_id
      INNER JOIN "rbac_actions" a ON a.id = fa.action_id
    `);
    const featureActionKeys = new Set(
      featureActions.map(
        (row) => `${row.site}:${row.moduleKey}:${row.featureKey}:${row.actionKey}`,
      ),
    );

    for (const feature of RBAC_FEATURE_CATALOG) {
      for (const actionKey of RBAC_BASE_ACTION_KEYS) {
        const key = `${feature.site}:${feature.moduleKey}:${feature.featureKey}:${actionKey}`;
        if (!featureActionKeys.has(key)) {
          issues.push(`missing feature action ${key}`);
        }
      }
    }

    if (issues.length > 0) {
      console.log("RBAC dry-run found issues:");
      for (const issue of issues) {
        console.log(`- ${issue}`);
      }
      if (strict) {
        process.exitCode = 1;
      }
      return;
    }

    console.log("RBAC dry-run OK: dynamic catalog matches static enum bridge.");
  } finally {
    await dataSource.destroy();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
