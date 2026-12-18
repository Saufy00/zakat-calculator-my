import { calculateCrypto } from './crypto'
import { calculateEmas } from './emas'
import { calculateKwsp } from './kwsp'
import { roundRm } from './math'
import { calculatePendapatan } from './pendapatan'
import { calculateSimpanan } from './simpanan'
import type {
  CryptoInput,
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
  crypto?: CryptoInput
}

export function calculateSummary(
  inputs: AllZakatInputs,
  rates: RateContext,
): ZakatSummary {
  const pendapatan = calculatePendapatan(inputs.pendapatan, rates)
  const simpanan = calculateSimpanan(inputs.simpanan, rates)
  const emas = calculateEmas(inputs.emas, rates)
  const kwsp = calculateKwsp(inputs.kwsp, rates)
  const crypto = calculateCrypto(inputs.crypto ?? { marketValueRm: 0 }, rates)

  const totalAnnualZakatRm = roundRm(
    pendapatan.zakatPayableRm +
      simpanan.zakatPayableRm +
      emas.zakatPayableRm +
      kwsp.zakatPayableRm +
      crypto.zakatPayableRm,
  )
  const monthlyEquivalentRm = roundRm(totalAnnualZakatRm / 12)

  return {
    pendapatan,
    simpanan,
    emas,
    kwsp,
    crypto,
    totalAnnualZakatRm,
    monthlyEquivalentRm,
  }
}
