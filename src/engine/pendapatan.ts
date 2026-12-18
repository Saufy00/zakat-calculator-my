import { clampPositive, roundRm } from './math'
import {
  ZAKAT_RATE,
  type PendapatanInput,
  type RateContext,
  type ZakatCategoryResult,
} from './types'

export function calculatePendapatan(
  input: PendapatanInput,
  rates: RateContext,
): ZakatCategoryResult {
  const gross =
    clampPositive(input.annualSalaryRm) + clampPositive(input.bonusAndOtherRm)
  const deductions = clampPositive(input.deductionsRm)
  const taxableAmountRm =
    input.method === 'gross' ? gross : Math.max(0, gross - deductions)
  const nisab = clampPositive(rates.nisabRm)
  const isEligible = taxableAmountRm >= nisab && taxableAmountRm > 0
  const zakatPayableRm = isEligible ? roundRm(taxableAmountRm * ZAKAT_RATE) : 0

  return {
    taxableAmountRm: roundRm(taxableAmountRm),
    isEligible,
    zakatPayableRm,
  }
}
