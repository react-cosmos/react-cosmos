# AGENTS.md

Guidance for agents when working in this monorepo.

Never commit without an explicit prompt — the user reviews changes before they land. The exception is when the user hands over a whole initiative to an orchestrator. It and the agents it starts can then commit and push to branches they created, and open draft PRs. Merging, marking a PR as ready, and pushing to any other branch still need an explicit prompt.

Never add a `Co-Authored-By` line or any other tool attribution to commit messages.

## Architecture

See [docs/pages/docs/dev/architecture.md](docs/pages/docs/dev/architecture.md) for the three-part breakdown of React Cosmos (Server, UI, Renderer) and how they communicate. Keep it in mind when making changes — the boundaries between these parts are load-bearing.

## Playbook

[PLAYBOOK.md](PLAYBOOK.md) describes how the maintainer judges designs and changes. Read it before you design a feature, split it into PRs, review a change or orchestrate other agents. Skip it if you only build one slice of a design that's already settled.

## Plans

Plans live in `plans/` and are numbered, e.g. `0002-reset-fixtures.md`. A new plan gets the next number. Keep a plan up to date until its work is merged. After that it's a snapshot in time, so don't update it when the code changes.

## Dependencies

All npm dependencies are pinned to exact versions (no `^` or `~` prefix). When adding or upgrading a package, use `npm install --save-exact <pkg>` (or `-E`) so the `package.json` entry is an exact version.

## Build & test commands

Use the npm scripts, not raw `tsc` / `vitest` — the scripts wrap custom build orchestration (see `scripts/build.ts`) and shared config that the raw tools don't know about.

- **Build one package**: `npm run build <pkg>` — e.g. `npm run build react-cosmos-core`. Accepts shorthand (`plugin-webpack` → `react-cosmos-plugin-webpack`).
- **Build all packages**: `npm run build` (serial, in dependency order).
- **Clear builds**: `npm run build:clear`.
- **Type-check**: `npm run check-types`.
- **Lint**: `npm run lint`.
- **Format**: `npm run format` (writes) or `npm run format:check` (CI mode).
- **Run tests**: `npm run test:run <filter>` — e.g. `npm run test:run react-cosmos-core`. Without a filter runs the full suite.
- **Watch tests**: `npm run test`.
- **E2E**: `npm run test:e2e` (Playwright).

## Worktrees

A new worktree has no `node_modules` and no builds. Run `npm ci` and then `npm run build` in it before anything else.

Commands can appear to work without this. A worktree nested in the main checkout (e.g. `.claude/worktrees/`) resolves dependencies from the main checkout's `node_modules`, so cross-package imports load the main checkout's `react-cosmos-*` code instead of the worktree's.

## Test output

Tests must not print to the terminal. When the code under test logs something expected (e.g. `[Cosmos] No Vite config found, using default settings`), wrap the call in `mockConsole` from `react-cosmos/vitest.js` and declare each message with `expectLog` — this both swallows the log and asserts it was printed. See `packages/react-cosmos-plugin-vite/src/indexHtml/createIndexHtml.test.ts` for an example.

Vitest hides console output from passing tests when it detects an agent, so check for stray logs with `npm run test:run -- <filter> --reporter=default` and look for `stdout |` / `stderr |` blocks.

## Canary versions

Every push to `main` publishes a canary one patch ahead of the last release (e.g. `7.5.2-canary-<sha>`). A PR that starts a minor or a major sets `nextVersion` in the root `package.json` (e.g. `"nextVersion": "8.0.0"`), and canaries are published under that version from then on. The field can stay after the release, because a version that's already released is ignored.

## Cross-package source linking

`npm run src` rewrites the root shim files (`packages/*/{index,client,vitest}.{js,d.ts}`) to point at `./src/…` so cross-package edits resolve without rebuilding and so cross-package test coverage is measured against source. CI runs it before `check-types`, `lint`, and `test:run` — source-mode must type-check cleanly, not just dist-mode.

`npm run dist` flips them back. Always run this before committing; the repo's committed state is dist-mode.
