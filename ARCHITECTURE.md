# Architecture — Zakat Calculator Malaysia

## 1. Tech Stack & Rationale
- **Framework:** Vite + React 19 + TypeScript (strict mode) — fast static SPA with zero server/SSR overhead for an offline-capable client-side calculator.
- **Styling:** Tailwind CSS v4 — utility-first responsive design and clean `@media print` styling.
- **Testing:** Vitest + React Testing Library — fast deterministic unit tests for all zakat formulas and UI components.
- **Linting / Formatting:** ESLint + TypeScript `tsc --noEmit`.
- **Package Manager:** `pnpm` (with committed `pnpm-lock.yaml`).

## 2. Folder Layout
```text
zakat-calculator-my/
├── .agents/state/          # Gitignored session state
├── .github/workflows/      # CI security workflow (gitleaks, semgrep, audit)
├── public/                 # Static assets & favicon
├── src/
│   ├── data/
│   │   ├── states.ts       # Curated 14 states + WP Nisab, Uruf, Haddul Kifayah, portal URLs
│   │   └── i18n.ts         # Bilingual BM / EN dictionary
│   ├── engine/
│   │   ├── types.ts        # Shared calculation input/output contracts
│   │   ├── pendapatan.ts   # Zakat Pendapatan (gross & Haddul Kifayah)
│   │   ├── simpanan.ts     # Zakat Simpanan (savings + optional purification)
│   │   ├── emas.ts         # Zakat Emas (stored >= 85g, worn > state Uruf)
│   │   ├── kwsp.ts         # Zakat KWSP / EPF
│   │   └── summary.ts      # Combined totals, monthly deduction, LHDN rebate note
│   ├── components/
│   │   ├── Header.tsx      # State selector, BM/EN toggle, rate override bar
│   │   ├── calculators/    # PendapatanForm, SimpananForm, EmasForm, KwspForm
│   │   ├── SummaryCard.tsx # Sticky/printable total breakdown & official portal CTA
│   │   └── PrintSheet.tsx  # Print-only clean breakdown layout
│   ├── App.tsx
│   └── main.tsx
├── PRD.md
├── ARCHITECTURE.md
├── TASKS.md
└── AGENTS.md
```

## 3. Core Contracts & Invariants
- **Pure Engine:** `src/engine/*` has zero React or DOM imports. Every calculator function is pure (`(input, stateConfig) => ZakatResult`) and rejects negative numbers (clamped/validated to `>= 0`).
- **Rounding:** Currency outputs are rounded to 2 decimal places (`Math.round(val * 100) / 100`) only at final display/result boundaries; rate is strictly `0.025` (2.5%).
- **State Data Transparency:** Every state entry in `src/data/states.ts` includes `nisabRm`, `goldPricePerGramRm`, `urufGrams`, `haddulKifayah`, `lastUpdated` (ISO date), `sourceUrl`, and `paymentPortalUrl`.
- **Security Boundaries:** Static client-side app with no backend, no secrets, no user PII transmission, and strict CSP/security headers documented for deployment. All external portal links use `rel="noopener noreferrer"` and `target="_blank"`.
