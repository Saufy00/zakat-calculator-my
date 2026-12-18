# Tasks — Zakat Calculator Malaysia

## Phase 1 & 2: Blueprints & Guardrails
- [x] Create `PRD.md`, `ARCHITECTURE.md`, `TASKS.md`, `AGENTS.md`
- [x] Run `security-scaffold` (`.gitleaks.toml`, `.pre-commit-config.yaml`, `.github/workflows/security.yml`, `.env.example`, `.gitignore`)
- [x] **Human Approval Gate #1:** User sign-off on `PRD.md` and `ARCHITECTURE.md`

## Phase 3: Code-First UI/UX Prototype
- [ ] Scaffold Vite + React + TypeScript + Tailwind CSS app on feature branch (`feat/mvp-zakat-calculator`)
- [ ] Build clickable bilingual UI prototype with mock data (desktop `1280px+` & mobile `375px`)
- [ ] Verify prototype in browser (`browser` subagent on `flash`)
- [ ] **Human Approval Gate #2:** User sign-off on mock UI

## Phase 4: TDD Implementation
- [ ] Lock `src/engine/types.ts` and `src/data/states.ts` contracts
- [ ] TDD: `pendapatan.ts` (gross & Haddul Kifayah methods)
- [ ] TDD: `simpanan.ts` (savings + purification)
- [ ] TDD: `emas.ts` (stored ≥ 85g & worn > state Uruf)
- [ ] TDD: `kwsp.ts` (EPF withdrawal)
- [ ] TDD: `summary.ts` (combined totals, monthly equivalent, LHDN rebate)
- [ ] Wire calculators, bilingual i18n (`BM`/`EN`), rate overrides, and `@media print` sheet

## Phase 5: Deterministic Gate & Adversarial QA
- [ ] Run `P5Gate` (lint, typecheck, Vitest, `gitleaks`, `osv-scanner`/`pnpm audit`, `semgrep`)
- [ ] Run parallel adversarial review (`Logic & Perf` + `Security`) & UI E2E check
- [ ] Human Comprehension Walkthrough & PR merge to `main`
