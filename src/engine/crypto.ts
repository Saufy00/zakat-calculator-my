import { clampPositive, roundRm } from './math'
import {
  ZAKAT_RATE,
  type CryptoInput,
  type RateContext,
  type ZakatCategoryResult,
} from './types'

function fmt(n: number): string {
  return `RM${n.toLocaleString('ms-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export function calculateCrypto(
  input: CryptoInput,
  rates: RateContext,
): ZakatCategoryResult {
  const taxableAmountRm = roundRm(clampPositive(input.marketValueRm))
  const nisab = clampPositive(rates.nisabRm)
  const isEligible = taxableAmountRm >= nisab && taxableAmountRm > 0
  const zakatPayableRm = isEligible ? roundRm(taxableAmountRm * ZAKAT_RATE) : 0

  return {
    taxableAmountRm,
    isEligible,
    zakatPayableRm,
    trace: {
      ruleMs: `Aset digital / kripto patuh syariah (nilai pasaran semasa, cukup haul) · Nisab ${fmt(nisab)}`,
      ruleEn: `Shariah-compliant digital assets / crypto (current market value, full haul) · Nisab ${fmt(nisab)}`,
      steps: [
        {
          labelMs: 'Nilai pasaran semasa kripto (RM)',
          labelEn: 'Current crypto market value (RM)',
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
