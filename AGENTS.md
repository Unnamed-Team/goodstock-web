# General Guidelines for AI Coding Assistants (Web)

This document establishes general coding standards, UI/UX rules, and contribution workflows for AI coding assistants working on the web frontend.

---

## General Development Rules

1. **No Code Comments**:
   - Comments inside code are strictly prohibited unless explicitly requested by the user.
   - Write self-explanatory code using descriptive naming, clean structure, and explicit types instead.

2. **Mobile-First Responsive Design**:
   - Always design and style for small screens first, then adapt layouts progressively for larger viewports.
   - Interactive elements must maintain a minimum touch target size of 48px by 48px.
   - Complex filter panels and modal actions should use bottom drawers or mobile-friendly sheets on small viewports.

3. **No Direct Config File Edits for Dependencies**:
   - Never edit dependency manifests or lockfiles manually to add or update packages.
   - Always use the project's package manager CLI commands.

4. **Strict Typing**:
   - Prefer `type` aliases over `interface` declarations.
   - `any` is strictly prohibited; use `unknown` or proper generics instead.
   - Explicitly type component props, API responses, hooks, and event handlers.

5. **No Hardcoded Values & Real Data Integration**:
   - Hardcoded values, dummy/mock items, synthetic UI fallbacks, and hardcoded external URLs are strictly prohibited across components, hooks, services, and state management unless explicitly requested by the user.
   - Sample or testing data must live in backend seeds or dedicated test fixture files.
   - UI views must consume real backend API responses, handle loading and error states gracefully, and render clean empty states when no data is returned.

6. **Generated API Types & Backend-First Flow**:
   - Exclusively consume types generated from the backend API contract; never manually duplicate or reimplement backend domain types or DTOs in frontend code.
   - Backend-First Requirement: if a new UI feature requires data, fields, or operations that do not yet exist, implement and expose them in the backend first, synchronize the generated client types, and only then integrate them in the frontend.

7. **Conventional Commits, Branching & Pull Requests**:
   - All git commit messages must strictly follow the Conventional Commits specification (`feat`, `fix`, `chore`, `refactor`, `test`, `docs`).
   - Commit messages must be concise, single-line only, and omit any extended body description.
   - Every change, new feature, or bug fix must be developed in a dedicated branch (e.g., `feat/<name>`, `fix/<name>`) and submitted via a **Pull Request** for review before being merged into `main`. Direct pushes to `main` are prohibited.

8. **Verification Before Committing**:
   - Do not leave background build or watch processes running during verification.
   - Before committing or opening a Pull Request, run the full project formatter/linter, static typechecker, and automated test suite across the entire repository (never targeting only individual files) and verify all checks pass.
