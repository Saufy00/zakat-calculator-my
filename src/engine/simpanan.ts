import { clampPositive, roundRm } from './math'
import {
  ZAKAT_RATE,
  type RateContext,
  type SimpananInput,
  type TraceStep,
  type ZakatCategoryResult,
} from './types'

function fmt(n: number): string {
  return `RM${n.toLocaleString('ms-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export function calculateSimpanan(
  input: SimpananInput,
  rates: RateContext,
): ZakatCategoryResult {
  const bank = clampPositive(input.balanceRm)
  const eWallets = clampPositive(input.eWalletsRm ?? 0)
  const asb = clampPositive(input.asbRm ?? 0)
  const tabungHaji = clampPositive(input.tabungHajiRm ?? 0)
  const thPaid = input.tabungHajiZakatPaid ?? true
  const purify = clampPositive(input.interestPurificationRm)

  const eligibleTh = thPaid ? 0 : tabungHaji
  const grossLiquid = bank + eWallets + asb + eligibleTh
  const taxableAmountRm = roundRm(Math.max(0, grossLiquid - purify))
  const nisab = clampPositive(rates.nisabRm)
  const isEligible = taxableAmountRm >= nisab && taxableAmountRm > 0
  const zakatPayableRm = isEligible ? roundRm(taxableAmountRm * ZAKAT_RATE) : 0

  const isClosing = rates.savingsMethod === 'closing'
  const steps: TraceStep[] = [
    {
      labelMs: isClosing
        ? 'Simpanan bank (baki hujung haul)'
        : 'Simpanan bank (baki terendah dalam haul)',
      labelEn: isClosing
        ? 'Bank savings (balance at end of haul)'
        : 'Bank savings (lowest balance during haul)',
      value: fmt(roundRm(bank)),
    },
  ]

  if (eWallets > 0) {
    steps.push({
      labelMs: 'E-Dompet (TnG GO+, MAE, GrabPay, Boost)',
      labelEn: 'E-Wallets (TnG GO+, MAE, GrabPay, Boost)',
      value: fmt(roundRm(eWallets)),
    })
  }
  if (asb > 0) {
    steps.push({
      labelMs: 'ASB / Amanah Saham',
      labelEn: 'ASB / Unit Trust',
      value: fmt(roundRm(asb)),
    })
  }
  if (tabungHaji > 0) {
    steps.push({
      labelMs: thPaid
        ? 'Tabung Haji (dikecualikan — TH sudah bayar zakat)'
        : 'Tabung Haji (termasuk dalam kiraan)',
      labelEn: thPaid
        ? 'Tabung Haji (excluded — TH already paid zakat)'
        : 'Tabung Haji (included in calculation)',
      value: thPaid ? 'RM0.00' : fmt(roundRm(tabungHaji)),
    })
  }
  if (purify > 0) {
    steps.push({
      labelMs: 'Tolakan faedah tidak patuh syariah',
      labelEn: 'Non-shariah interest purification',
      value: `− ${fmt(roundRm(purify))}`,
    })
  }

  steps.push({
    labelMs: 'Jumlah simpanan cair layak zakat',
    labelEn: 'Net assessable liquid savings',
    value: fmt(taxableAmountRm),
  })

  return {
    taxableAmountRm,
    isEligible,
    zakatPayableRm,
    trace: {
      ruleMs: `Simpanan bank, e-dompet, ASB & TH (haul) · Nisab ${fmt(nisab)}`,
      ruleEn: `Bank savings, e-wallets, ASB & TH (haul) · Nisab ${fmt(nisab)}`,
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
