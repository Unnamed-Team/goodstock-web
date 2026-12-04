# General Guidelines for AI Coding Assistants (Web)

This document establishes general coding standards, UI/UX rules, and contribution workflows for AI coding assistants working on the web frontend.

---

## General Development Rules

1. **No Code Comments**:
   - Comments inside code are strictly prohibited unless explicitly requested by the user.
   - Write self-explanatory code using descriptive naming, clean structure, and explicit types instead.

2. **No Direct Config File Edits for Dependencies**:
   - Never edit dependency manifests or lockfiles manually to add or update packages.
   - Always use the project's package manager CLI commands.

3. **Strict Typing**:
   - Prefer `type` aliases over `interface` declarations.
   - `any` is strictly prohibited; use `unknown` or proper generics instead.
   - Explicitly type component props, API responses, hooks, and event handlers.

4. **No Hardcoded Values & Real Data Integration**:
   - Hardcoded values, dummy/mock items, synthetic UI fallbacks, and hardcoded external URLs are strictly prohibited across components, hooks, services, and state management unless explicitly requested by the user.
   - Sample or testing data must live in backend seeds or dedicated test fixture files.
   - UI views must consume real backend API responses, handle loading and error states gracefully, and render clean empty states when no data is returned.

5. **Generated OpenAPI Types & Layer Order (`DB -> Backend -> OpenAPI -> Frontend`)**:
   - Respect the mandatory implementation order: **1. DB -> 2. Backend -> 3. OpenAPI -> 4. Frontend**. Never design or mock frontend contracts ahead of upstream layers.
   - Exclusively consume API types generated from OpenAPI (`src/gen/openapi.d.ts` via `ApiSchemas` and `openapi-fetch`); never re-create `contracts.ts` or manually duplicate backend DTOs, error shapes, or endpoint URLs in frontend code.
   - If a UI feature requires new fields, states, or endpoints, implement DB -> Backend -> OpenAPI (`just sync-contracts`) first, and only then integrate them in `web/`.

6. **Conventional Commits, Branching & Pull Requests**:
   - All git commit messages must strictly follow the Conventional Commits specification (`feat`, `fix`, `chore`, `refactor`, `test`, `docs`).
   - Commit messages must be concise, single-line only, and omit any extended body description.
   - Every change, new feature, or bug fix must be developed in a dedicated branch (e.g., `feat/<name>`, `fix/<name>`) and submitted via a **Pull Request** for review before being merged into `main`. Direct pushes to `main` are prohibited.

7. **Verification Before Committing**:
   - Do not leave background build or watch processes running during verification.
   - Before committing or opening a Pull Request, run the full project formatter/linter, static typechecker, and automated test suite across the entire repository (never targeting only individual files) and verify all checks pass.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
