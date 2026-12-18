import { clampPositive, roundRm } from './math'
import {
  ZAKAT_RATE,
  type RateContext,
  type SimpananInput,
  type ZakatCategoryResult,
} from './types'

export function calculateSimpanan(
  input: SimpananInput,
  rates: RateContext,
): ZakatCategoryResult {
  const balance = clampPositive(input.lowestBalanceRm)
  const purify = clampPositive(input.interestPurificationRm)
  const taxableAmountRm = Math.max(0, balance - purify)
  const nisab = clampPositive(rates.nisabRm)
  const isEligible = taxableAmountRm >= nisab && taxableAmountRm > 0
  const zakatPayableRm = isEligible ? roundRm(taxableAmountRm * ZAKAT_RATE) : 0

  return {
    taxableAmountRm: roundRm(taxableAmountRm),
    isEligible,
    zakatPayableRm,
  }
}
