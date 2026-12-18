# AGENTS.md — Zakat Calculator Malaysia

Single source of truth for repository rules and workflow.

## Platform Profile
- **Profile:** `web` (Static SPA — Vite + React + TypeScript + Tailwind CSS)
- **UI Prototype (Phase 3):** Follow `modern-web-guidance` first, then `impeccable`. Verify desktop (`1280px+`) and mobile (`375px`) flows, empty states, and validation states with the `browser` subagent (`Model: "flash"`).
- **`P5Gate` (Deterministic Gate):**
  - `pnpm lint`
  - `pnpm typecheck`
  - `pnpm test`
  - `gitleaks dir . --redact`
  - `pnpm audit --audit-level=high` (or `osv-scanner .`)
  - `semgrep --metrics=off --config p/owasp-top-ten --config p/secrets`
- **Conditional UI E2E (Phase 5):** `browser` subagent (`Model: "flash"`) against the running Vite preview server.

## Repo Rules
- Never develop directly on `main`; use feature/fix branches (`feat/<slug>`, `fix/<slug>`).
- Keep `src/engine/*` pure TypeScript with zero UI/DOM dependencies and 100% unit test coverage on zakat formulas.
- Never transmit user financial inputs over the network.
- All external state zakat portal URLs must be official `.gov.my` / official state zakat board domains and opened with `rel="noopener noreferrer"`.
- Never write or guess official state zakat URLs, subpaths, Nisab, or Uruf figures from memory. Always verify external URLs and rates against live official sources (`search_web`) before adding or updating them in `src/data/states.ts`, and prefer stable official root domains over fragile deep subpaths.
