import { clampPositive, roundRm } from './math'
import {
  ZAKAT_RATE,
  type PendapatanInput,
  type RateContext,
  type TraceStep,
  type ZakatCategoryResult,
} from './types'

function fmt(n: number): string {
  return `RM${n.toLocaleString('ms-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export function calculatePendapatan(
  input: PendapatanInput,
  rates: RateContext,
): ZakatCategoryResult {
  const gross =
    clampPositive(input.annualSalaryRm) + clampPositive(input.bonusAndOtherRm)
  const deductions = clampPositive(input.deductionsRm)
  const taxableAmountRm = roundRm(
    input.method === 'gross' ? gross : Math.max(0, gross - deductions),
  )
  const nisab = clampPositive(rates.nisabRm)
  const isEligible = taxableAmountRm >= nisab && taxableAmountRm > 0
  const zakatPayableRm = isEligible ? roundRm(taxableAmountRm * ZAKAT_RATE) : 0

  const steps: TraceStep[] = [
    {
      labelMs: 'Jumlah pendapatan tahunan kasar',
      labelEn: 'Gross annual income',
      value: fmt(roundRm(gross)),
    },
  ]

  if (input.method === 'net') {
    steps.push({
      labelMs: 'Tolakan Haddul Kifayah & wajib',
      labelEn: 'Haddul Kifayah & allowable deductions',
      value: `− ${fmt(roundRm(deductions))}`,
    })
  }

  steps.push({
    labelMs: 'Pendapatan layak zakat',
    labelEn: 'Net assessable income',
    value: fmt(taxableAmountRm),
  })

  return {
    taxableAmountRm,
    isEligible,
    zakatPayableRm,
    trace: {
      ruleMs:
        input.method === 'net'
          ? `Kaedah Dengan Tolakan (Haddul Kifayah) · Nisab ${fmt(nisab)}`
          : `Kaedah Tanpa Tolakan (2.5% Kasar) · Nisab ${fmt(nisab)}`,
      ruleEn:
        input.method === 'net'
          ? `Net Method (Haddul Kifayah) · Nisab ${fmt(nisab)}`
          : `Gross Method (2.5% Gross) · Nisab ${fmt(nisab)}`,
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
