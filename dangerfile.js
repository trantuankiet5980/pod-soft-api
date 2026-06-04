// =============================================================================
// dangerfile.js — Automated MR Review Rules for ops-manager-backend
// Stack: NestJS 10 · TypeORM · TypeScript · PostgreSQL
// Triggered by: GitLab CI on every Merge Request
// =============================================================================

const { danger, warn, fail, message, markdown } = require("danger");
const fs = require("fs");
const { analyzeCoverage } = require("./scripts/check-rbac-coverage");

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
const ALL_FILES = danger.git.modified_files.concat(danger.git.created_files);
const CREATED_FILES = danger.git.created_files;
const MODIFIED_FILES = danger.git.modified_files;
const DELETED_FILES = danger.git.deleted_files;

const srcFiles = ALL_FILES.filter((f) => f.startsWith("src/") && f.endsWith(".ts"));
const testFiles = ALL_FILES.filter((f) => f.endsWith(".spec.ts"));
const dtoFiles = ALL_FILES.filter((f) => f.includes("/dto/") && f.endsWith(".ts"));
const entityFiles = ALL_FILES.filter((f) => f.includes("/entities/") && f.endsWith(".ts"));
const controllerFiles = ALL_FILES.filter((f) => f.endsWith(".controller.ts"));
const serviceFiles = ALL_FILES.filter((f) => f.endsWith(".service.ts"));
const moduleFiles = ALL_FILES.filter((f) => f.endsWith(".module.ts"));

// Read raw diff lines (added only)
async function getAddedLines(filePath) {
  try {
    const diff = await danger.git.diffForFile(filePath);
    if (!diff) return [];
    return diff.added.split("\n").filter(Boolean);
  } catch (_) {
    return [];
  }
}

function getFileContent(filePath) {
  try {
    return fs.readFileSync(filePath, "utf8");
  } catch (_) {
    return "";
  }
}

// Rule 0.2 — MR title must follow Conventional Commits format
const conventionalCommitRegex =
  /^(feat|fix|refactor|style|docs|chore|test|perf|ci|build|revert)(\([a-z0-9-]+\))?!?: .+/i;

if (danger.gitlab) {
  const mrTitle = danger.gitlab.mr.title || '';
  if (!conventionalCommitRegex.test(mrTitle)) {
    fail(
      '**[MR Meta] MR title does not follow Conventional Commits format**\n\n' +
      `Current title: \`${mrTitle}\`\n\nExpected format: \`<type>(<scope>): <short description>\`\n\n` +
      'Examples:\n' +
      '- `feat(cash-flow): add CashDistributionChart DTO`\n' +
      '- `fix(auth): handle 401 token refresh loop`\n' +
      '- `refactor(order-manager): extract KpiCard API client`\n\n' +
      '> 📖 Reference: [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/)'
    );
  }
}

// ---------------------------------------------------------------------------
// RULE 3 — PR size warning (> 1000 lines changed)
// ---------------------------------------------------------------------------
const totalChanges = (danger.gitlab && danger.gitlab.mr && danger.gitlab.mr.changes_count)
  ? parseInt(danger.gitlab.mr.changes_count, 10)
  : 0;

if (totalChanges > 1000) {
  warn(
    `**[MR-003] Large MR detected (${totalChanges} lines changed).**\n\n` +
    "MRs this large are difficult to review thoroughly and tend to introduce more bugs.\n" +
    "Consider splitting it into smaller, focused MRs.\n\n" +
    "> 📖 Reference: [Small MRs reduce bugs (Google Engineering)](https://google.github.io/eng-practices/review/developer/small-cls.html)"
  );
}

// ---------------------------------------------------------------------------
// RULE 4 — New src files must have a matching *.spec.ts test file
// ---------------------------------------------------------------------------
const newSrcFiles = CREATED_FILES.filter(
  (f) => f.startsWith("src/") && f.endsWith(".ts") && !f.endsWith(".spec.ts")
);

newSrcFiles.forEach((f) => {
  const specPath = f.replace(/\.ts$/, ".spec.ts");
  const hasSpec = ALL_FILES.includes(specPath);
  if (!hasSpec) {
    warn(
      `**[MR-004] Missing test file for new source file.**\n\n` +
      `File \`${f}\` was added but no corresponding test file \`${specPath}\` was found in this MR.\n\n` +
      "Every new service, controller, or utility should have a unit test.\n\n" +
      "> 📖 Reference: [NestJS Testing Guide](https://docs.nestjs.com/fundamentals/testing)"
    );
  }
});

// ---------------------------------------------------------------------------
// RULE 5 — Controller files must have @ApiTags, @ApiBearerAuth, @ApiOperation
// ---------------------------------------------------------------------------
(async () => {
  for (const file of controllerFiles) {
    const content = getFileContent(file);

    const checks = [
      {
        decorator: "@ApiTags",
        ruleId: "MR-005a",
        doc: "https://docs.nestjs.com/openapi/decorators",
        msg: "Every controller **must** be decorated with `@ApiTags(...)` to group its endpoints in Swagger.",
      },
      {
        decorator: "@ApiBearerAuth",
        ruleId: "MR-005b",
        doc: "https://docs.nestjs.com/openapi/security",
        msg: "Every controller **must** include `@ApiBearerAuth()` because all endpoints require JWT authentication.",
      },
    ];

    checks.forEach(({ decorator, ruleId, doc, msg }) => {
      if (content && !content.includes(decorator)) {
        warn(
          `**[${ruleId}] Missing \`${decorator}\` in \`${file}\`.**\n\n` +
          `${msg}\n\n` +
          `> 📖 Reference: [NestJS Swagger](${doc})`
        );
      }
    });
  }

  // ---------------------------------------------------------------------------
  // RULE 6 — DTO files must use class-validator decorators
  // ---------------------------------------------------------------------------
  for (const file of dtoFiles) {
    const addedLines = await getAddedLines(file);
    const content = addedLines.join("\n");

    if (
      content &&
      content.includes("class ") &&
      !content.includes("@IsString") &&
      !content.includes("@IsInt") &&
      !content.includes("@IsNumber") &&
      !content.includes("@IsNotEmpty") &&
      !content.includes("@IsOptional") &&
      !content.includes("@IsEnum") &&
      !content.includes("@IsBoolean") &&
      !content.includes("@IsDate")
    ) {
      warn(
        `**[MR-006] DTO \`${file}\` is missing class-validator decorators.**\n\n` +
        "All DTO properties must be decorated with class-validator annotations\n" +
        "(`@IsString`, `@IsInt`, `@IsNotEmpty`, `@IsOptional`, etc.) to ensure runtime validation.\n\n" +
        "> 📖 Reference: [class-validator docs](https://github.com/typestack/class-validator#readme)"
      );
    }

    if (
      content &&
      content.includes("class ") &&
      !content.includes("@ApiProperty") &&
      !content.includes("@ApiPropertyOptional")
    ) {
      warn(
        `**[MR-006b] DTO \`${file}\` is missing @ApiProperty decorators.**\n\n` +
        "All DTO properties should be decorated with `@ApiProperty` or `@ApiPropertyOptional`\n" +
        "to keep Swagger documentation up to date.\n\n" +
        "> 📖 Reference: [NestJS Swagger DTO](https://docs.nestjs.com/openapi/types-and-parameters)"
      );
    }
  }

  // ---------------------------------------------------------------------------
  // RULE 7 — Entity files: soft-delete pattern must be consistent
  //          Entities should use `isDeleted` + `deletedAt` (not TypeORM's @DeleteDateColumn alone)
  // ---------------------------------------------------------------------------
  for (const file of entityFiles) {
    const addedLines = await getAddedLines(file);
    const content = addedLines.join("\n");

    if (content && content.includes("@Entity(") && !content.includes("isDeleted")) {
      warn(
        `**[MR-007] Entity \`${file}\` may be missing the soft-delete pattern.**\n\n` +
        "This project uses a consistent soft-delete pattern:\n" +
        "```ts\n" +
        "@Column({ name: 'is_deleted', default: false })\n" +
        "isDeleted: boolean;\n\n" +
        "@DeleteDateColumn({ name: 'deleted_at' })\n" +
        "deletedAt: Date;\n" +
        "```\n" +
        "Make sure all new entities follow this convention.\n\n" +
        "> 📖 Reference: [TypeORM Soft Delete](https://typeorm.io/delete-query-builder#soft-delete)"
      );
    }

    // Entities must have @CreateDateColumn
    if (content && content.includes("@Entity(") && !content.includes("@CreateDateColumn")) {
      warn(
        `**[MR-007b] Entity \`${file}\` is missing \`@CreateDateColumn\`.**\n\n` +
        "All entities should track their creation time:\n" +
        "```ts\n" +
        "@CreateDateColumn({ name: 'created_at' })\n" +
        "createdAt: Date;\n" +
        "```\n\n" +
        "> 📖 Reference: [TypeORM Special Columns](https://typeorm.io/entities#special-columns)"
      );
    }
  }

  // ---------------------------------------------------------------------------
  // RULE 8 — Service files must throw NotFoundException (not raw errors)
  //          for not-found cases, consistent with existing findOneOrFail pattern
  // ---------------------------------------------------------------------------
  for (const file of serviceFiles) {
    const addedLines = await getAddedLines(file);
    const content = addedLines.join("\n");

    if (
      content &&
      (content.includes("findOne(") || content.includes("findOneBy(")) &&
      !content.includes("NotFoundException") &&
      !content.includes("findOneOrFail")
    ) {
      warn(
        `**[MR-008] Service \`${file}\` may not handle not-found cases properly.**\n\n` +
        "When fetching a single entity, always throw `NotFoundException` if the record is not found.\n" +
        "Follow the existing `findOneOrFail` pattern used across the codebase:\n" +
        "```ts\n" +
        "const item = await this.repo.findOne({ where: { id } });\n" +
        "if (!item) throw new NotFoundException(`Item #${id} not found`);\n" +
        "```\n\n" +
        "> 📖 Reference: [NestJS Exception Filters](https://docs.nestjs.com/exception-filters)"
      );
    }
  }

  // ---------------------------------------------------------------------------
  // RULE 9 — No console.log in production source code (src/)
  // ---------------------------------------------------------------------------
  for (const file of srcFiles.filter((f) => !f.endsWith(".spec.ts"))) {
    const addedLines = await getAddedLines(file);
    const hasConsoleLog = addedLines.some((line) =>
      /console\.(log|debug|info|warn|error)\(/.test(line)
    );

    if (hasConsoleLog) {
      warn(
        `**[MR-009] \`console.log\` (or similar) found in \`${file}\`.**\n\n` +
        "Production code should not use \`console.*\` statements. Use NestJS Logger instead:\n" +
        "```ts\n" +
        "import { Logger } from '@nestjs/common';\n" +
        "private readonly logger = new Logger(YourService.name);\n" +
        "this.logger.log('message');\n" +
        "```\n\n" +
        "> 📖 Reference: [NestJS Logger](https://docs.nestjs.com/techniques/logger)"
      );
    }
  }

  // ---------------------------------------------------------------------------
  // RULE 10 — .env file must not be committed
  // ---------------------------------------------------------------------------
  if (ALL_FILES.includes(".env") || MODIFIED_FILES.includes(".env")) {
    fail(
      "**[MR-010] 🚨 `.env` file detected in this MR.**\n\n" +
      "The `.env` file **must never be committed** to the repository.\n" +
      "It contains secrets (DB credentials, JWT keys, etc.) that could be exposed.\n\n" +
      "Steps to fix:\n" +
      "1. Remove `.env` from this commit: `git rm --cached .env`\n" +
      "2. Ensure `.env` is listed in `.gitignore`\n" +
      "3. Update `.env.example` if a new variable was added\n\n" +
      "> 📖 Reference: [12-Factor App: Config](https://12factor.net/config)"
    );
  }

  // ---------------------------------------------------------------------------
  // RULE 11 — If .env.example is NOT updated when new env vars are needed
  //           (heuristic: check if any src file added process.env references)
  // ---------------------------------------------------------------------------
  let newEnvUsages = [];
  for (const file of srcFiles.filter((f) => !f.endsWith(".spec.ts"))) {
    const addedLines = await getAddedLines(file);
    const envLines = addedLines.filter((line) => /process\.env\.\w+/.test(line));
    if (envLines.length > 0) newEnvUsages.push({ file, envLines });
  }

  if (newEnvUsages.length > 0 && !ALL_FILES.includes(".env.example")) {
    warn(
      "**[MR-011] New `process.env` usage detected but `.env.example` was not updated.**\n\n" +
      "When adding new environment variables, always document them in `.env.example`.\n\n" +
      "Files with new `process.env` usage:\n" +
      newEnvUsages.map((u) => `- \`${u.file}\``).join("\n") + "\n\n" +
      "> 📖 Reference: [12-Factor App: Config](https://12factor.net/config)"
    );
  }

  // ---------------------------------------------------------------------------
  // RULE 12 — package.json changes should also update package-lock.json
  // ---------------------------------------------------------------------------
  async function packageDependencyChanged() {
    if (!MODIFIED_FILES.includes("package.json")) return false;

    const diff = await danger.git.diffForFile("package.json");
    if (!diff) return false;

    const dependencySections = [
      "dependencies",
      "devDependencies",
      "peerDependencies",
      "optionalDependencies",
      "bundledDependencies",
      "overrides",
    ];
    const changedText = `${diff.added || ""}\n${diff.removed || ""}`;

    if (
      dependencySections.some((section) =>
        new RegExp(`"${section}"\\s*:`).test(changedText),
      )
    ) {
      return true;
    }

    const packageJson = JSON.parse(getFileContent("package.json") || "{}");
    const currentDependencyNames = new Set(
      dependencySections.flatMap((section) =>
        Object.keys(packageJson[section] || {}),
      ),
    );

    return changedText.split("\n").some((line) => {
      const keyMatch = line.match(/^\s*"([^"]+)"\s*:/);
      if (!keyMatch) return false;

      const key = keyMatch[1];
      const looksLikeVersionSpec =
        /^\s*"[^"]+"\s*:\s*"(?:[\^~<>=]?\d|npm:|file:|link:|workspace:|git\+|github:|https?:|latest|next)/.test(
          line,
        );

      return currentDependencyNames.has(key) || looksLikeVersionSpec;
    });
  }

  if (
    (await packageDependencyChanged()) &&
    !MODIFIED_FILES.includes("package-lock.json")
  ) {
    warn(
      "**[MR-012] `package.json` dependencies changed but `package-lock.json` was not.**\n\n" +
      "When changing dependencies, always commit the updated lockfile.\n" +
      "Run `npm install` after modifying `package.json`.\n\n" +
      "> 📖 Reference: [npm lockfile docs](https://docs.npmjs.com/cli/v10/configuring-npm/package-lock-json)"
    );
  }

  // ---------------------------------------------------------------------------
  // RULE 13 — Migration files should be present if entities were modified
  // ---------------------------------------------------------------------------
  const entityModified = entityFiles.length > 0;
  const hasMigration = ALL_FILES.some((f) => f.includes("migrations/") || f.includes("migration/"));

  if (entityModified && !hasMigration) {
    warn(
      "**[MR-013] Entity file(s) changed but no migration file was found.**\n\n" +
      "If you changed an entity's columns or structure, a TypeORM migration is required:\n" +
      "```bash\n" +
      "npm run migration:generate -- src/database/migrations/YourMigrationName\n" +
      "```\n\n" +
      "Modified entities:\n" +
      entityFiles.map((f) => `- \`${f}\``).join("\n") + "\n\n" +
      "> ⚠️ Note: If `synchronize: true` is intentional for this environment, you may ignore this warning.\n\n" +
      "> 📖 Reference: [TypeORM Migrations](https://typeorm.io/migrations)"
    );
  }

  // ---------------------------------------------------------------------------
  // RULE 14 — Dockerfile or docker-compose changes need manual QA note
  // ---------------------------------------------------------------------------
  const dockerChanged =
    ALL_FILES.includes("Dockerfile") ||
    ALL_FILES.includes("docker-compose.yml");

  if (dockerChanged) {
    message(
      "**[MR-014] ℹ️ Docker configuration was modified.**\n\n" +
      "Please verify the following before merging:\n" +
      "- [ ] Docker image builds successfully: `docker build -t pod-crm-api .`\n" +
      "- [ ] Container starts and app responds on the expected port\n" +
      "- [ ] `docker-compose up` works end-to-end\n\n" +
      "> 📖 Reference: [Dockerfile best practices](https://docs.docker.com/develop/develop-images/dockerfile_best-practices/)"
    );
  }

  // ---------------------------------------------------------------------------
  // RULE 15 — GitLab CI config changes must be validated
  // ---------------------------------------------------------------------------
  if (ALL_FILES.includes(".gitlab-ci.yml")) {
    message(
      "**[MR-015] ℹ️ `.gitlab-ci.yml` was modified.**\n\n" +
      "Please validate the pipeline configuration:\n" +
      "- [ ] Lint it with: `gitlab-ci-lint` or check via GitLab UI → CI/CD → Editor\n" +
      "- [ ] All stages (`build`, `test`, `deploy`) still work as expected\n\n" +
      "> 📖 Reference: [GitLab CI YAML reference](https://docs.gitlab.com/ee/ci/yaml/)"
    );
  }

  // ---------------------------------------------------------------------------
  // RULE 16 — Prevent SQL Injection / Raw Queries
  // ---------------------------------------------------------------------------
  const dbAccessFiles = ALL_FILES.filter((f) => f.endsWith(".service.ts") || f.endsWith(".repository.ts"));
  for (const file of dbAccessFiles) {
    const addedLines = await getAddedLines(file);
    const hasRawQuery = addedLines.some((line) => line.includes(".query(") && (line.includes("+") || line.includes("${")));

    if (hasRawQuery) {
      fail(
        `**[MR-016] 🚨 Potential SQL Injection detected in \`${file}\`.**\n\n` +
        "You are using raw `.query()` with string concatenation or template literals.\n" +
        "**ALWAYS** use parameterized queries or TypeORM's \`QueryBuilder\` to prevent SQL injection.\n\n" +
        "> 📖 Reference: [TypeORM Query Builder](https://typeorm.io/select-query-builder)"
      );
    }
  }

  // ---------------------------------------------------------------------------
  // RULE 17 — Enforce ConfigService over process.env
  // ---------------------------------------------------------------------------
  const logicFiles = ALL_FILES.filter((f) => f.endsWith(".service.ts") || f.endsWith(".controller.ts"));
  for (const file of logicFiles) {
    const addedLines = await getAddedLines(file);
    const hasProcessEnv = addedLines.some((line) => line.includes("process.env"));

    if (hasProcessEnv) {
      warn(
        `**[MR-017] \`process.env\` used directly in \`${file}\`.**\n\n` +
        "Please use NestJS \`ConfigService.getOrThrow()\` instead of accessing \`process.env\` directly in application logic.\n" +
        "This ensures type safety and fail-fast behavior if a variable is missing.\n\n" +
        "> 📖 Reference: [NestJS Configuration](https://docs.nestjs.com/techniques/configuration)"
      );
    }
  }

  // ---------------------------------------------------------------------------
  // RULE 18 — Prevent DDOS by enforcing Pagination on list endpoints
  // ---------------------------------------------------------------------------
  for (const file of controllerFiles) {
    const addedLines = await getAddedLines(file);
    const content = addedLines.join("\n");

    if (content.includes("@Get()") && !content.includes("@Query(")) {
      warn(
        `**[MR-018] Potential missing pagination in \`${file}\`.**\n\n` +
        "A `@Get()` endpoint was added without a `@Query()` decorator.\n" +
        "If this endpoint returns a list of items, it **MUST** implement pagination to prevent DDOS and performance issues.\n" +
        "If it returns a single item, use `@Get(':id')` instead.\n\n" +
        "> 📖 Reference: [NestJS Controllers](https://docs.nestjs.com/controllers)"
      );
    }
  }

  // ---------------------------------------------------------------------------
  // RULE 19 - Protected controller endpoints must declare explicit RBAC
  // ---------------------------------------------------------------------------
  if (controllerFiles.length > 0) {
    const coverage = analyzeCoverage({ includeFiles: controllerFiles });

    if (coverage.unapprovedMissingPermission.length > 0) {
      fail(
        "**[MR-019] Protected endpoint(s) missing RBAC permission decorator.**\n\n" +
        "Every non-public controller endpoint must declare one of:\n" +
        "- `@RequireAdminPermission(...)`\n" +
        "- `@RequireStaffPermission(...)`\n" +
        "- `@RequirePermissions(...)`\n" +
        "- `@AuthenticatedOnly()` for intentionally session-only endpoints\n" +
        "- `@Public()` for intentionally public endpoints\n\n" +
        "Missing endpoints:\n" +
        coverage.unapprovedMissingPermission.map((endpoint) => `- \`${endpoint.id}\``).join("\n") +
        "\n\nRun `npm run rbac:scan` locally for the full report."
      );
    }

    if (coverage.allowedMissingPermission.length > 0) {
      warn(
        "**[MR-019a] This MR touches legacy endpoint(s) still missing RBAC decorators.**\n\n" +
        "These endpoints are currently allowlisted so the pipeline can stay green, but they should be fixed during RBAC Phase 1 cleanup:\n" +
        coverage.allowedMissingPermission.map((endpoint) => `- \`${endpoint.id}\``).join("\n")
      );
    }
  }

  // ---------------------------------------------------------------------------
  // Summary table
  // ---------------------------------------------------------------------------
  markdown(`
---
### 🤖 Danger Review Summary

| Category | Files Touched |
|---|---|
| Source (src/) | ${srcFiles.length} |
| Controllers | ${controllerFiles.length} |
| Services | ${serviceFiles.length} |
| DTOs | ${dtoFiles.length} |
| Entities | ${entityFiles.length} |
| Tests | ${testFiles.length} |
| Modules | ${moduleFiles.length} |

> Rules enforced by [Danger JS](https://danger.systems/js/) · Project: **ops-manager-backend (pod-crm-api)**
  `);
})();
