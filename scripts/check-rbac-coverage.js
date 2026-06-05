#!/usr/bin/env node

const fs = require("fs");
const path = require("path");
const ts = require("typescript");

const ROOT = process.cwd();
const SRC_ROOT = path.join(ROOT, "src");
const ALLOWLIST_PATH = path.join(__dirname, "rbac-permission-scan.allowlist.json");

const HTTP_DECORATORS = new Set([
  "Get",
  "Post",
  "Put",
  "Patch",
  "Delete",
  "All",
  "Options",
  "Head",
]);

const PERMISSION_DECORATORS = new Set([
  "RequirePermissions",
  "RequireAdminPermission",
  "RequireStaffPermission",
  "RequireRbacPermission",
]);

function toPosix(filePath) {
  return filePath.split(path.sep).join("/");
}

function readJson(filePath, fallback) {
  if (!fs.existsSync(filePath)) return fallback;
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function walk(dir, predicate, files = []) {
  if (!fs.existsSync(dir)) return files;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "node_modules" || entry.name === "dist") continue;
      walk(fullPath, predicate, files);
      continue;
    }
    if (predicate(fullPath)) files.push(fullPath);
  }
  return files;
}

function getDecorators(node) {
  if (ts.canHaveDecorators && ts.canHaveDecorators(node)) {
    return ts.getDecorators(node) || [];
  }
  return node.decorators ? Array.from(node.decorators) : [];
}

function getDecoratorCall(decorator) {
  const expression = decorator.expression;
  if (ts.isCallExpression(expression)) return expression;
  if (ts.isIdentifier(expression)) {
    return {
      expression,
      arguments: [],
    };
  }
  return null;
}

function getDecoratorName(decorator) {
  const call = getDecoratorCall(decorator);
  if (!call) return null;
  const expression = call.expression;
  if (ts.isIdentifier(expression)) return expression.text;
  if (ts.isPropertyAccessExpression(expression)) return expression.name.text;
  return null;
}

function hasDecorator(node, names) {
  return getDecorators(node).some((decorator) => {
    const name = getDecoratorName(decorator);
    return name ? names.has(name) : false;
  });
}

function getDecoratorArgText(node, decoratorName, sourceFile) {
  const decorator = getDecorators(node).find((candidate) => getDecoratorName(candidate) === decoratorName);
  if (!decorator) return "";
  const call = getDecoratorCall(decorator);
  if (!call || !call.arguments || call.arguments.length === 0) return "";

  const firstArg = call.arguments[0];
  if (ts.isStringLiteralLike(firstArg)) return firstArg.text;
  return firstArg.getText(sourceFile).replace(/^["'`]|["'`]$/g, "");
}

function getMethodName(node, sourceFile) {
  if (!node.name) return "<anonymous>";
  return node.name.getText(sourceFile);
}

function joinRoutes(controllerPath, endpointPath) {
  const cleanController = String(controllerPath || "").replace(/^\/+|\/+$/g, "");
  const cleanEndpoint = String(endpointPath || "").replace(/^\/+|\/+$/g, "");
  const joined = [cleanController, cleanEndpoint].filter(Boolean).join("/");
  return `/${joined}`;
}

function getEndpointId(endpoint) {
  return `${endpoint.file}#${endpoint.className}.${endpoint.methodName} ${endpoint.httpMethod} ${endpoint.route}`;
}

function scanControllers(options = {}) {
  const includeFiles = options.includeFiles
    ? new Set(options.includeFiles.map((file) => toPosix(path.relative(ROOT, path.resolve(ROOT, file)))))
    : null;

  const controllerFiles = walk(
    SRC_ROOT,
    (file) => file.endsWith(".controller.ts") && (!includeFiles || includeFiles.has(toPosix(path.relative(ROOT, file)))),
  );

  const endpoints = [];

  for (const filePath of controllerFiles) {
    const sourceText = fs.readFileSync(filePath, "utf8");
    const sourceFile = ts.createSourceFile(filePath, sourceText, ts.ScriptTarget.Latest, true);
    const relativeFile = toPosix(path.relative(ROOT, filePath));

    function visit(node) {
      if (!ts.isClassDeclaration(node)) {
        ts.forEachChild(node, visit);
        return;
      }

      const classDecorators = getDecorators(node);
      const hasController = classDecorators.some((decorator) => getDecoratorName(decorator) === "Controller");
      if (!hasController) return;

      const controllerPath = getDecoratorArgText(node, "Controller", sourceFile);
      const className = node.name ? node.name.text : "<anonymous>";
      const classIsPublic = hasDecorator(node, new Set(["Public"]));
      const classIsAuthenticatedOnly = hasDecorator(node, new Set(["AuthenticatedOnly"]));
      const classHasPermission = hasDecorator(node, PERMISSION_DECORATORS);

      for (const member of node.members) {
        if (!ts.isMethodDeclaration(member)) continue;

        const routeDecorator = getDecorators(member).find((decorator) => {
          const name = getDecoratorName(decorator);
          return name ? HTTP_DECORATORS.has(name) : false;
        });
        if (!routeDecorator) continue;

        const httpMethod = getDecoratorName(routeDecorator).toUpperCase();
        const methodPath = getDecoratorArgText(member, getDecoratorName(routeDecorator), sourceFile);
        const methodIsPublic = hasDecorator(member, new Set(["Public"]));
        const methodIsAuthenticatedOnly = hasDecorator(member, new Set(["AuthenticatedOnly"]));
        const methodHasPermission = hasDecorator(member, PERMISSION_DECORATORS);

        const endpoint = {
          file: relativeFile,
          className,
          methodName: getMethodName(member, sourceFile),
          httpMethod,
          route: joinRoutes(controllerPath, methodPath),
          hasPermission: classHasPermission || methodHasPermission,
          isPublic: classIsPublic || methodIsPublic,
          isAuthenticatedOnly: classIsAuthenticatedOnly || methodIsAuthenticatedOnly,
        };
        endpoint.id = getEndpointId(endpoint);
        endpoints.push(endpoint);
      }
    }

    ts.forEachChild(sourceFile, visit);
  }

  return endpoints.sort((a, b) => a.id.localeCompare(b.id));
}

function loadAllowlist() {
  const payload = readJson(ALLOWLIST_PATH, { allowedMissingPermissionEndpoints: [] });
  return new Set(payload.allowedMissingPermissionEndpoints || []);
}

function analyzeCoverage(options = {}) {
  const endpoints = scanControllers(options);
  const allowlist = loadAllowlist();

  const missingPermission = endpoints.filter(
    (endpoint) => !endpoint.hasPermission && !endpoint.isPublic && !endpoint.isAuthenticatedOnly,
  );
  const unapprovedMissingPermission = missingPermission.filter((endpoint) => !allowlist.has(endpoint.id));
  const allowedMissingPermission = missingPermission.filter((endpoint) => allowlist.has(endpoint.id));
  const staleAllowlistEntries = [...allowlist].filter((id) => !missingPermission.some((endpoint) => endpoint.id === id));

  return {
    endpoints,
    missingPermission,
    unapprovedMissingPermission,
    allowedMissingPermission,
    staleAllowlistEntries,
  };
}

function renderMarkdownReport(result) {
  const lines = [
    "# RBAC Permission Coverage Report",
    "",
    `Generated at: ${new Date().toISOString()}`,
    "",
    `- Total endpoints scanned: ${result.endpoints.length}`,
    `- Public endpoints: ${result.endpoints.filter((endpoint) => endpoint.isPublic).length}`,
    `- Authenticated-only endpoints: ${result.endpoints.filter((endpoint) => endpoint.isAuthenticatedOnly).length}`,
    `- Protected endpoints with explicit permission: ${result.endpoints.filter((endpoint) => endpoint.hasPermission && !endpoint.isPublic).length}`,
    `- Legacy allowlisted gaps: ${result.allowedMissingPermission.length}`,
    `- Unapproved gaps: ${result.unapprovedMissingPermission.length}`,
    `- Stale allowlist entries: ${result.staleAllowlistEntries.length}`,
    "",
  ];

  if (result.unapprovedMissingPermission.length > 0) {
    lines.push("## Unapproved Missing Permission Decorators", "");
    for (const endpoint of result.unapprovedMissingPermission) {
      lines.push(`- \`${endpoint.id}\``);
    }
    lines.push("");
  }

  if (result.allowedMissingPermission.length > 0) {
    lines.push("## Legacy Allowlisted Gaps", "");
    for (const endpoint of result.allowedMissingPermission) {
      lines.push(`- \`${endpoint.id}\``);
    }
    lines.push("");
  }

  if (result.staleAllowlistEntries.length > 0) {
    lines.push("## Stale Allowlist Entries", "");
    for (const id of result.staleAllowlistEntries) {
      lines.push(`- \`${id}\``);
    }
    lines.push("");
  }

  return `${lines.join("\n")}\n`;
}

function parseArgs(argv) {
  const args = {
    reportPath: null,
    failOnStaleAllowlist: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--report") {
      args.reportPath = argv[i + 1];
      i += 1;
    } else if (arg === "--fail-on-stale-allowlist") {
      args.failOnStaleAllowlist = true;
    }
  }

  return args;
}

function runCli() {
  const args = parseArgs(process.argv.slice(2));
  const result = analyzeCoverage();
  const report = renderMarkdownReport(result);

  if (args.reportPath) {
    const fullReportPath = path.resolve(ROOT, args.reportPath);
    fs.mkdirSync(path.dirname(fullReportPath), { recursive: true });
    fs.writeFileSync(fullReportPath, report);
    console.log(`RBAC coverage report written to ${path.relative(ROOT, fullReportPath)}`);
  }

  if (result.unapprovedMissingPermission.length > 0) {
    console.error(report);
    process.exitCode = 1;
    return;
  }

  if (args.failOnStaleAllowlist && result.staleAllowlistEntries.length > 0) {
    console.error(report);
    process.exitCode = 1;
    return;
  }

  console.log(
    `RBAC permission coverage OK: ${result.endpoints.length} endpoints, ` +
      `${result.allowedMissingPermission.length} legacy allowlisted gaps.`,
  );
}

module.exports = {
  analyzeCoverage,
  renderMarkdownReport,
  scanControllers,
};

if (require.main === module) {
  runCli();
}
