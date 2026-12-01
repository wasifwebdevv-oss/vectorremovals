# Vectoremovals Workspace Guidelines

## Git & Deployment Workflow
- **Commit locally, ask before pushing:** After verifying builds or fixes, stage and commit changes locally for clean version history, then **ask the user for explicit approval before running `git push`** (especially to `main`, which triggers live Hostinger deployments).
- Never force-push or overwrite remote history without explicit confirmation.

## Windows Commands & Prisma Build Rules
- PowerShell `ExecutionPolicy` blocks `npm.ps1` and `npx.ps1` on this machine — always use `npm.cmd` and `npx.cmd`.
- On Windows, stop any running local `npm.cmd run dev` process before running `npm.cmd run build` or `npx.cmd prisma generate` to avoid `EPERM` file-lock errors on `query_engine-windows.dll.node`.

## Database & Runtime Schema Sync
- Whenever modifying `prisma/schema.prisma`, update `SQLITE_DDL_STATEMENTS` in `src/server/db/prisma.ts` to match so fresh Hostinger SQLite containers auto-initialize cleanly via `ensureDatabaseReady()`.
