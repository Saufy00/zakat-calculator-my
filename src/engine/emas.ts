import { clampPositive, roundRm } from './math'
import {
  GOLD_NISAB_GRAMS,
  ZAKAT_RATE,
  type EmasInput,
  type EmasResult,
  type RateContext,
} from './types'

export function calculateEmas(input: EmasInput, rates: RateContext): EmasResult {
  const storedGrams = clampPositive(input.storedGrams)
  const wornGrams = clampPositive(input.wornGrams)
  const goldPrice = clampPositive(rates.goldPricePerGramRm)
  const uruf = clampPositive(rates.urufGrams)

  const storedEligible = storedGrams >= GOLD_NISAB_GRAMS
  const storedValue = storedEligible ? storedGrams * goldPrice : 0
  const storedZakatRm = storedEligible ? roundRm(storedValue * ZAKAT_RATE) : 0

  const excessWornGrams = uruf > 0 ? Math.max(0, wornGrams - uruf) : wornGrams
  const wornValue = excessWornGrams > 0 ? excessWornGrams * goldPrice : 0
  const wornZakatRm = excessWornGrams > 0 ? roundRm(wornValue * ZAKAT_RATE) : 0

  const taxableAmountRm = roundRm(storedValue + wornValue)
  const zakatPayableRm = roundRm(storedZakatRm + wornZakatRm)

  return {
    taxableAmountRm,
    isEligible: zakatPayableRm > 0,
    zakatPayableRm,
    storedZakatRm,
    wornZakatRm,
    excessWornGrams: roundRm(excessWornGrams),
  }
}
