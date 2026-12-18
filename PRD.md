# Product Requirements Document (PRD) — Zakat Calculator Malaysia

## 1. Purpose & Target Users
A fast, accurate, offline-capable web calculator for Malaysians to compute their annual personal zakat obligations across **Zakat Pendapatan (Income)**, **Zakat Simpanan (Savings)**, **Zakat Emas (Gold)**, and **Zakat KWSP / EPF**, using state-specific *Nisab*, *Uruf*, and *Haddul Kifayah* rates.

## 2. Core User Flows
1. **Select State & Language:** User picks their Malaysian state / Wilayah Persekutuan (defaults to Selangor / LZS) and toggles between **Bahasa Melayu** and **English** (persisted in `localStorage`).
2. **Review or Override Rates:** User sees the selected state's current *Nisab* (RM), gold *Uruf* (g), reference gold price (RM/g), `lastUpdated` date, and official source link, with an optional manual override if rates change mid-year.
3. **Calculate Zakat by Category (Tabbed / Multi-Section):**
   - **Zakat Pendapatan (Income):** Choose *Kaedah Tanpa Tolakan* (2.5% of gross annual income ≥ Nisab) or *Kaedah Dengan Tolakan* (gross annual income minus *Haddul Kifayah* deductions: self, spouse, children, parents, EPF/KWSP, Tabung Haji, etc.; 2.5% if net ≥ Nisab).
   - **Zakat Simpanan (Savings):** Enter lowest balance / end-of-haul balance across one or more accounts, optional interest/hibah purification deduction; 2.5% if eligible total ≥ Nisab.
   - **Zakat Emas (Gold):** Enter *Emas Disimpan* (stored gold, ≥ 85g Nisab) and *Emas Dipakai* (worn gold, taxed only on weight exceeding state *Uruf* or full weight per state rule) with editable RM/gram price.
   - **Zakat KWSP / EPF:** Enter eligible withdrawal amount; 2.5% if ≥ Nisab (with guidance note on full vs partial withdrawal and *haul*).
4. **Combined Summary & Action:**
   - View total annual zakat payable, monthly *potongan gaji* equivalent (`total / 12`), and LHDN 100% tax rebate note (Section 6A(3), Income Tax Act 1967).
   - Print / Save as PDF via clean print layout (`@media print`).
   - Click through to the selected state's official zakat payment portal.

## 3. Non-Functional Requirements
- **Live Rates with Offline Fallback:** Fetches current gold price (MYR/g) and state Nisab rates from a cached serverless `/api/rates` endpoint, falling back seamlessly to bundled state defaults if offline or unavailable.
- **Privacy:** Zero personal financial data leaves the user's device; no analytics tracking of financial inputs.
- **Responsive & Accessible:** Works cleanly on Mobile (`375px`), Tablet (`768px`), and Desktop (`1280px+`), WCAG 2.1 AA contrast and keyboard navigation.
- **Deterministic Accuracy:** All financial math uses safe decimal rounding (2 decimal places) with comprehensive unit tests.

## 4. Explicit Out of Scope (v1)
- User accounts, login, or cloud-saved calculation history.
- In-app payment gateway / FPX processing (users pay via official state portals).
- Zakat Perniagaan (Business), Zakat Saham (Shares), Zakat Pertanian, Zakat Ternakan, and Zakat Fitrah.
