import { clampPositive, roundRm } from './math'
import {
  ZAKAT_RATE,
  type KwspInput,
  type RateContext,
  type ZakatCategoryResult,
} from './types'

function fmt(n: number): string {
  return `RM${n.toLocaleString('ms-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export function calculateKwsp(
  input: KwspInput,
  rates: RateContext,
): ZakatCategoryResult {
  const taxableAmountRm = roundRm(clampPositive(input.withdrawalAmountRm))
  const nisab = clampPositive(rates.nisabRm)
  const isEligible = taxableAmountRm >= nisab && taxableAmountRm > 0
  const zakatPayableRm = isEligible ? roundRm(taxableAmountRm * ZAKAT_RATE) : 0

  return {
    taxableAmountRm,
    isEligible,
    zakatPayableRm,
    trace: {
      ruleMs: `Pengeluaran KWSP (milik sempurna) · Nisab ${fmt(nisab)}`,
      ruleEn: `EPF withdrawal (full ownership) · Nisab ${fmt(nisab)}`,
      steps: [
        {
          labelMs: 'Jumlah pengeluaran KWSP',
          labelEn: 'EPF withdrawal amount',
          value: fmt(taxableAmountRm),
        },
      ],
      verdictMs: isEligible
        ? `${fmt(taxableAmountRm)} ≥ Nisab (${fmt(nisab)}) → × 2.5% = ${fmt(zakatPayableRm)}`
        : `${fmt(taxableAmountRm)} < Nisab (${fmt(nisab)}) → Tidak wajib zakat (RM0.00)`,
      verdictEn: isEligible
        ? `${fmt(taxableAmountRm)} ≥ Nisab (${fmt(nisab)}) → × 2.5% = ${fmt(zakatPayableRm)}`
        : `${fmt(taxableAmountRm)} < Nisab (${fmt(nisab)}) → Below Nisab, not zakatable (RM0.00)`,
    },
  }
}
