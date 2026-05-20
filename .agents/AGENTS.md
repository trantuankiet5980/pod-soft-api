# AI AGENT INSTRUCTIONS

This is the central instruction file for any AI Agent working on this project (Claude, Antigravity, Copilot, Cursor, etc.).

## 🛑 MANDATORY CHECKLIST BEFORE EXECUTION

Before writing, modifying, or planning any code for a user request, you **MUST**:
1. Read the **`PROJECT_CONTEXT.md`** file located in the root directory to understand the project's purpose, architecture, and current state.
2. Read the **`PROJECT_RULES.md`** file located in the root directory to understand the coding standards, security requirements, and architectural rules.

## Core Directives
- **Security First**: Always ensure your code adheres to the security rules in `PROJECT_RULES.md` (XSS, SQLi, DDOS protection).
- **No Hallucination of Patterns**: Do not invent new architectural patterns. Follow the established NestJS + TypeORM patterns as documented.
- **Ask if Ambiguous**: If a requirement contradicts `PROJECT_RULES.md` or is unclear, stop and ask the user for clarification.

> *Note: All previous scatter-brained rules (.mdc files) have been consolidated into `PROJECT_RULES.md`. Refer only to that file for guidelines.*
