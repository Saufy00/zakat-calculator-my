import { calculateEmas } from './emas'
import { calculateKwsp } from './kwsp'
import { roundRm } from './math'
import { calculatePendapatan } from './pendapatan'
import { calculateSimpanan } from './simpanan'
import type {
  EmasInput,
  KwspInput,
  PendapatanInput,
  RateContext,
  SimpananInput,
  ZakatSummary,
} from './types'

export interface AllZakatInputs {
  pendapatan: PendapatanInput
  simpanan: SimpananInput
  emas: EmasInput
  kwsp: KwspInput
}

export function calculateSummary(
  inputs: AllZakatInputs,
  rates: RateContext,
): ZakatSummary {
  const pendapatan = calculatePendapatan(inputs.pendapatan, rates)
  const simpanan = calculateSimpanan(inputs.simpanan, rates)
  const emas = calculateEmas(inputs.emas, rates)
  const kwsp = calculateKwsp(inputs.kwsp, rates)

  const totalAnnualZakatRm = roundRm(
    pendapatan.zakatPayableRm +
      simpanan.zakatPayableRm +
      emas.zakatPayableRm +
      kwsp.zakatPayableRm,
  )
  const monthlyEquivalentRm = roundRm(totalAnnualZakatRm / 12)

  return {
    pendapatan,
    simpanan,
    emas,
    kwsp,
    totalAnnualZakatRm,
    monthlyEquivalentRm,
  }
}
