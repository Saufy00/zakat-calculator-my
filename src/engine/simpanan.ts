import { clampPositive, roundRm } from './math'
import {
  ZAKAT_RATE,
  type RateContext,
  type SimpananInput,
  type ZakatCategoryResult,
} from './types'

function fmt(n: number): string {
  return `RM${n.toLocaleString('ms-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export function calculateSimpanan(
  input: SimpananInput,
  rates: RateContext,
): ZakatCategoryResult {
  const balance = clampPositive(input.lowestBalanceRm)
  const purify = clampPositive(input.interestPurificationRm)
  const taxableAmountRm = roundRm(Math.max(0, balance - purify))
  const nisab = clampPositive(rates.nisabRm)
  const isEligible = taxableAmountRm >= nisab && taxableAmountRm > 0
  const zakatPayableRm = isEligible ? roundRm(taxableAmountRm * ZAKAT_RATE) : 0

  return {
    taxableAmountRm,
    isEligible,
    zakatPayableRm,
    trace: {
      ruleMs: `Baki terendah setahun (haul) · Nisab ${fmt(nisab)}`,
      ruleEn: `Lowest annual balance (haul) · Nisab ${fmt(nisab)}`,
      steps: [
        {
          labelMs: 'Baki terendah setahun',
          labelEn: 'Lowest annual balance',
          value: fmt(roundRm(balance)),
        },
        ...(purify > 0
          ? [
              {
                labelMs: 'Tolakan faedah tidak patuh syariah',
                labelEn: 'Non-shariah interest purification',
                value: `− ${fmt(roundRm(purify))}`,
              },
            ]
          : []),
        {
          labelMs: 'Baki bersih layak zakat',
          labelEn: 'Net assessable savings',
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
