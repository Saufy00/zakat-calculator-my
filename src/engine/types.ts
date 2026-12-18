export const ZAKAT_RATE = 0.025
export const GOLD_NISAB_GRAMS = 85

export interface ZakatCategoryResult {
  taxableAmountRm: number
  isEligible: boolean
  zakatPayableRm: number
}

export interface PendapatanInput {
  method: 'gross' | 'net'
  annualSalaryRm: number
  bonusAndOtherRm: number
  deductionsRm: number
}

export interface SimpananInput {
  lowestBalanceRm: number
  interestPurificationRm: number
}

export interface EmasInput {
  storedGrams: number
  wornGrams: number
}

export interface EmasResult extends ZakatCategoryResult {
  storedZakatRm: number
  wornZakatRm: number
  excessWornGrams: number
}

export interface KwspInput {
  withdrawalAmountRm: number
}

export interface RateContext {
  nisabRm: number
  goldPricePerGramRm: number
  urufGrams: number
}

export interface ZakatSummary {
  pendapatan: ZakatCategoryResult
  simpanan: ZakatCategoryResult
  emas: EmasResult
  kwsp: ZakatCategoryResult
  totalAnnualZakatRm: number
  monthlyEquivalentRm: number
}
