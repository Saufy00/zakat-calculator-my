import { clampPositive, roundRm } from './math'
import {
  ZAKAT_RATE,
  type KwspInput,
  type RateContext,
  type ZakatCategoryResult,
} from './types'

export function calculateKwsp(
  input: KwspInput,
  rates: RateContext,
): ZakatCategoryResult {
  const taxableAmountRm = clampPositive(input.withdrawalAmountRm)
  const nisab = clampPositive(rates.nisabRm)
  const isEligible = taxableAmountRm >= nisab && taxableAmountRm > 0
  const zakatPayableRm = isEligible ? roundRm(taxableAmountRm * ZAKAT_RATE) : 0

  return {
    taxableAmountRm: roundRm(taxableAmountRm),
    isEligible,
    zakatPayableRm,
  }
}
