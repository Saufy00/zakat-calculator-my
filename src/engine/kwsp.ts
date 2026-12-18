import { clampPositive, roundRm } from './math'
import {
  ZAKAT_RATE,
  type KwspInput,
  type RateContext,
  type TraceStep,
  type ZakatCategoryResult,
} from './types'

function fmt(n: number): string {
  return `RM${n.toLocaleString('ms-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export function calculateKwsp(
  input: KwspInput,
  rates: RateContext,
): ZakatCategoryResult {
  const withdrawal = clampPositive(input.withdrawalAmountRm)
  const account3 = clampPositive(input.account3BalanceRm ?? 0)
  const taxableAmountRm = roundRm(withdrawal + account3)
  const nisab = clampPositive(rates.nisabRm)
  const isEligible = taxableAmountRm >= nisab && taxableAmountRm > 0
  const zakatPayableRm = isEligible ? roundRm(taxableAmountRm * ZAKAT_RATE) : 0

  const steps: TraceStep[] = [
    {
      labelMs: 'Pengeluaran KWSP (Akaun 1 / 2)',
      labelEn: 'EPF withdrawal (Account 1 / 2)',
      value: fmt(roundRm(withdrawal)),
    },
  ]

  if (account3 > 0) {
    steps.push({
      labelMs: 'Baki KWSP Akaun Fleksibel (Akaun 3 — milik sempurna)',
      labelEn: 'EPF Flexible Account (Account 3 — full ownership)',
      value: fmt(roundRm(account3)),
    })
  }

  return {
    taxableAmountRm,
    isEligible,
    zakatPayableRm,
    trace: {
      ruleMs: `KWSP pengeluaran & Akaun Fleksibel (Akaun 3) · Nisab ${fmt(nisab)}`,
      ruleEn: `EPF withdrawals & Flexible Account (Account 3) · Nisab ${fmt(nisab)}`,
      steps,
      verdictMs: isEligible
        ? `${fmt(taxableAmountRm)} ≥ Nisab (${fmt(nisab)}) → × 2.5% = ${fmt(zakatPayableRm)}`
        : `${fmt(taxableAmountRm)} < Nisab (${fmt(nisab)}) → Tidak wajib zakat (RM0.00)`,
      verdictEn: isEligible
        ? `${fmt(taxableAmountRm)} ≥ Nisab (${fmt(nisab)}) → × 2.5% = ${fmt(zakatPayableRm)}`
        : `${fmt(taxableAmountRm)} < Nisab (${fmt(nisab)}) → Below Nisab, not zakatable (RM0.00)`,
    },
  }
}
