import { clampPositive, roundRm } from './math'
import {
  GOLD_NISAB_GRAMS,
  ZAKAT_RATE,
  type EmasInput,
  type EmasResult,
  type RateContext,
} from './types'

function fmt(n: number): string {
  return `RM${n.toLocaleString('ms-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export function calculateEmas(input: EmasInput, rates: RateContext): EmasResult {
  const storedGrams = clampPositive(input.storedGrams)
  const wornGrams = clampPositive(input.wornGrams)
  const goldPrice = clampPositive(rates.goldPricePerGramRm)
  const uruf = clampPositive(rates.urufGrams)

  const storedEligible = storedGrams >= GOLD_NISAB_GRAMS
  const storedValue = storedEligible ? storedGrams * goldPrice : 0
  const storedZakatRm = storedEligible ? roundRm(storedValue * ZAKAT_RATE) : 0

  const excessWornGrams = roundRm(
    uruf > 0 ? Math.max(0, wornGrams - uruf) : wornGrams,
  )
  const isWhole = rates.urufMethod === 'whole'
  const taxableWornGrams =
    excessWornGrams > 0 ? (isWhole ? wornGrams : excessWornGrams) : 0
  const wornValue = taxableWornGrams * goldPrice
  const wornZakatRm = roundRm(wornValue * ZAKAT_RATE)

  const taxableAmountRm = roundRm(storedValue + wornValue)
  const zakatPayableRm = roundRm(storedZakatRm + wornZakatRm)
  const isEligible = zakatPayableRm > 0

  return {
    taxableAmountRm,
    isEligible,
    zakatPayableRm,
    storedZakatRm,
    wornZakatRm,
    excessWornGrams,
    taxableWornGrams,
    trace: {
      ruleMs: `Emas disimpan ≥ 85g · Emas dipakai > Uruf ${uruf}g · ${fmt(goldPrice)}/g`,
      ruleEn: `Stored gold ≥ 85g · Worn gold > Uruf ${uruf}g · ${fmt(goldPrice)}/g`,
      steps: [
        {
          labelMs: `Emas disimpan (${storedGrams}g vs had 85g)`,
          labelEn: `Stored gold (${storedGrams}g vs 85g Nisab)`,
          value: fmt(storedZakatRm),
        },
        {
          labelMs: isWhole
            ? `Emas dipakai (${wornGrams}g, Uruf ${uruf}g; ${taxableWornGrams}g dikenakan zakat)`
            : `Emas dipakai (${wornGrams}g − Uruf ${uruf}g = ${excessWornGrams}g lebihan)`,
          labelEn: isWhole
            ? `Worn gold (${wornGrams}g, Uruf ${uruf}g; ${taxableWornGrams}g zakatable)`
            : `Worn gold (${wornGrams}g − Uruf ${uruf}g = ${excessWornGrams}g excess)`,
          value: fmt(wornZakatRm),
        },
      ],
      verdictMs: isEligible
        ? `Jumlah zakat emas = ${fmt(storedZakatRm)} + ${fmt(wornZakatRm)} = ${fmt(zakatPayableRm)}`
        : `Emas disimpan < 85g dan emas dipakai ≤ Uruf (${uruf}g) → RM0.00`,
      verdictEn: isEligible
        ? `Total gold zakat = ${fmt(storedZakatRm)} + ${fmt(wornZakatRm)} = ${fmt(zakatPayableRm)}`
        : `Stored gold < 85g and worn gold ≤ Uruf (${uruf}g) → RM0.00`,
    },
  }
}
