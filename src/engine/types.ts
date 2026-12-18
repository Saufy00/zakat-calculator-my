export const ZAKAT_RATE = 0.025
export const GOLD_NISAB_GRAMS = 85

export interface TraceStep {
  labelMs: string
  labelEn: string
  value: string
}

export interface CalculationTrace {
  ruleMs: string
  ruleEn: string
  steps: TraceStep[]
  verdictMs: string
  verdictEn: string
}

export interface ZakatCategoryResult {
  taxableAmountRm: number
  isEligible: boolean
  zakatPayableRm: number
  trace: CalculationTrace
}

export interface PendapatanInput {
  method: 'gross' | 'net'
  annualSalaryRm: number
  bonusAndOtherRm: number
  deductionsRm: number
}

export interface SimpananInput {
  /** Closing or lowest balance, according to the state's savings method. */
  balanceRm: number
  eWalletsRm?: number
  asbRm?: number
  tabungHajiRm?: number
  tabungHajiZakatPaid?: boolean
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
  taxableWornGrams: number
}

export interface KwspInput {
  withdrawalAmountRm: number
  account3BalanceRm?: number
}

export interface CryptoInput {
  marketValueRm: number
}

/** 'excess': zakat on weight above uruf. 'whole': on the full weight once uruf is passed. */
export type UrufMethod = 'excess' | 'whole'

/** Balance a state assesses: at the end of the haul, or the lowest during it. */
export type SavingsMethod = 'closing' | 'lowest'

export interface RateContext {
  nisabRm: number
  goldPricePerGramRm: number
  urufGrams: number
  urufMethod?: UrufMethod
  savingsMethod?: SavingsMethod
}

export interface ZakatSummary {
  pendapatan: ZakatCategoryResult
  simpanan: ZakatCategoryResult
  emas: EmasResult
  kwsp: ZakatCategoryResult
  crypto: ZakatCategoryResult
  totalAnnualZakatRm: number
  monthlyEquivalentRm: number
}
