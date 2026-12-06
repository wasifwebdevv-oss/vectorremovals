# Vectoremovals Workspace Guidelines

## Fast Local Iteration & Git Workflow
- **Keep `npm.cmd run dev` running during iterative edits:** Rely on Next.js Fast Refresh for UI/code feedback and use `npx.cmd tsc --noEmit` for fast type-checking instead of stopping `dev` and running a full `npm.cmd run build` on every prompt.
- **Batch commits; ask before pushing:** During active local iteration, leave changes uncommitted until the user asks to build/commit (or a milestone is ready for deployment). Always **ask the user for explicit approval before running `git push`** (especially to `main`, which triggers live Hostinger deployments).
- Never force-push or overwrite remote history without explicit confirmation.

## Windows Commands & Prisma Build Rules
- PowerShell `ExecutionPolicy` blocks `npm.ps1` and `npx.ps1` on this machine — always use `npm.cmd` and `npx.cmd`.
- On Windows, whenever running a full `npm.cmd run build` or `npx.cmd prisma generate` (e.g., before committing/deploying), stop any running local `npm.cmd run dev` process first to avoid `EPERM` file-lock errors on `query_engine-windows.dll.node`.

## Database & Runtime Schema Sync
- Whenever modifying `prisma/schema.prisma`, update `MYSQL_DDL_STATEMENTS` in `src/server/db/prisma.ts` to match so fresh Hostinger MySQL databases auto-initialize cleanly via `ensureDatabaseReady()`.
- **Never wipe admin/customer data during QA or deploys:** `/api/admin/database/reset` is locked off in production/MySQL. Local QA scripts must snapshot and restore `.local-dev-store.json` rather than calling `/api/admin/database/reset`.
