import { describe, expect, it } from 'vitest'
import { calculatePendapatan } from './pendapatan'
import { calculateSimpanan } from './simpanan'
import { calculateEmas } from './emas'
import { calculateKwsp } from './kwsp'
import { calculateCrypto } from './crypto'
import { calculateSummary } from './summary'
import type { RateContext } from './types'

const SELANGOR_RATES: RateContext = {
  nisabRm: 38748,
  goldPricePerGramRm: 455.86,
  urufGrams: 800,
}

describe('Zakat Pendapatan', () => {
  it('calculates 2.5% on gross annual income when >= Nisab', () => {
    const res = calculatePendapatan(
      {
        method: 'gross',
        annualSalaryRm: 60000,
        bonusAndOtherRm: 6000,
        deductionsRm: 20000,
      },
      SELANGOR_RATES,
    )
    expect(res.isEligible).toBe(true)
    expect(res.taxableAmountRm).toBe(66000)
    expect(res.zakatPayableRm).toBe(1650)
  })

  it('deducts Haddul Kifayah in net method and returns 0 when below Nisab', () => {
    const res = calculatePendapatan(
      {
        method: 'net',
        annualSalaryRm: 48000,
        bonusAndOtherRm: 0,
        deductionsRm: 20000,
      },
      SELANGOR_RATES,
    )
    expect(res.isEligible).toBe(false)
    expect(res.taxableAmountRm).toBe(28000)
    expect(res.zakatPayableRm).toBe(0)
  })

  it('clamps negative inputs to 0', () => {
    const res = calculatePendapatan(
      {
        method: 'gross',
        annualSalaryRm: -50000,
        bonusAndOtherRm: -1000,
        deductionsRm: -500,
      },
      SELANGOR_RATES,
    )
    expect(res.taxableAmountRm).toBe(0)
    expect(res.zakatPayableRm).toBe(0)
  })
})

describe('Zakat Simpanan', () => {
  it('subtracts interest purification before checking Nisab', () => {
    const res = calculateSimpanan(
      { balanceRm: 40000, interestPurificationRm: 2000 },
      SELANGOR_RATES,
    )
    expect(res.taxableAmountRm).toBe(38000)
    expect(res.isEligible).toBe(false)
    expect(res.zakatPayableRm).toBe(0)
  })

  it('calculates 2.5% when net savings >= Nisab', () => {
    const res = calculateSimpanan(
      { balanceRm: 50000, interestPurificationRm: 0 },
      SELANGOR_RATES,
    )
    expect(res.isEligible).toBe(true)
    expect(res.zakatPayableRm).toBe(1250)
  })
})

describe('Savings method per state', () => {
  it.each([
    ['closing', 'Bank savings (balance at end of haul)'],
    ['lowest', 'Bank savings (lowest balance during haul)'],
  ] as const)('names the %s balance in the breakdown', (savingsMethod, label) => {
    const res = calculateSimpanan(
      { balanceRm: 50000, interestPurificationRm: 0 },
      { ...SELANGOR_RATES, savingsMethod },
    )
    expect(res.trace.steps[0].labelEn).toBe(label)
    expect(res.zakatPayableRm).toBe(1250)
  })
})

describe('Zakat Emas', () => {
  it('returns 0 for stored gold under 85g and worn gold under Uruf', () => {
    const res = calculateEmas({ storedGrams: 84.9, wornGrams: 800 }, SELANGOR_RATES)
    expect(res.isEligible).toBe(false)
    expect(res.zakatPayableRm).toBe(0)
  })

  it('calculates 2.5% on stored gold >= 85g and worn gold exceeding Uruf', () => {
    const res = calculateEmas({ storedGrams: 100, wornGrams: 850 }, SELANGOR_RATES)
    // stored: 100 * 455.86 * 0.025 = 1139.65
    // worn excess: 50 * 455.86 * 0.025 = 569.825 -> 569.83
    expect(res.isEligible).toBe(true)
    expect(res.excessWornGrams).toBe(50)
    expect(res.storedZakatRm).toBe(1139.65)
    expect(res.wornZakatRm).toBe(569.83)
    expect(res.zakatPayableRm).toBe(1709.48)
  })

  it('taxes all worn gold when Uruf is 0', () => {
    const res = calculateEmas(
      { storedGrams: 0, wornGrams: 10 },
      { ...SELANGOR_RATES, urufGrams: 0, goldPricePerGramRm: 400 },
    )
    expect(res.excessWornGrams).toBe(10)
    expect(res.wornZakatRm).toBe(100)
  })
})

describe('Worn gold method per state', () => {
  it('taxes the full weight once Uruf is passed when the method is whole', () => {
    const rates: RateContext = {
      nisabRm: 33996,
      goldPricePerGramRm: 400,
      urufGrams: 800,
      urufMethod: 'whole',
    }
    expect(calculateEmas({ storedGrams: 0, wornGrams: 900 }, rates).zakatPayableRm).toBe(9000)
    expect(calculateEmas({ storedGrams: 0, wornGrams: 800 }, rates).zakatPayableRm).toBe(0)
  })
})

describe('Zakat KWSP', () => {
  it('calculates 2.5% when withdrawal >= Nisab', () => {
    const res = calculateKwsp({ withdrawalAmountRm: 40000 }, SELANGOR_RATES)
    expect(res.isEligible).toBe(true)
    expect(res.zakatPayableRm).toBe(1000)
  })

  it('returns 0 when withdrawal < Nisab', () => {
    const res = calculateKwsp({ withdrawalAmountRm: 10000 }, SELANGOR_RATES)
    expect(res.isEligible).toBe(false)
    expect(res.zakatPayableRm).toBe(0)
  })

  it('includes EPF Account 3 (Akaun Fleksibel) in eligible total', () => {
    const res = calculateKwsp(
      { withdrawalAmountRm: 20000, account3BalanceRm: 20000 },
      SELANGOR_RATES,
    )
    expect(res.isEligible).toBe(true)
    expect(res.taxableAmountRm).toBe(40000)
    expect(res.zakatPayableRm).toBe(1000)
  })
})

describe('Modern Malaysian Assets (E-Wallets, ASB, Tabung Haji, Crypto)', () => {
  it('combines bank, e-wallets, and ASB, and excludes Tabung Haji when already paid', () => {
    const res = calculateSimpanan(
      {
        balanceRm: 20000,
        eWalletsRm: 5000,
        asbRm: 15000,
        tabungHajiRm: 30000,
        tabungHajiZakatPaid: true,
        interestPurificationRm: 0,
      },
      SELANGOR_RATES,
    )
    expect(res.taxableAmountRm).toBe(40000)
    expect(res.isEligible).toBe(true)
    expect(res.zakatPayableRm).toBe(1000)
  })

  it('includes Tabung Haji when user unchecks TH already paid', () => {
    const res = calculateSimpanan(
      {
        balanceRm: 10000,
        tabungHajiRm: 30000,
        tabungHajiZakatPaid: false,
        interestPurificationRm: 0,
      },
      SELANGOR_RATES,
    )
    expect(res.taxableAmountRm).toBe(40000)
    expect(res.zakatPayableRm).toBe(1000)
  })

  it('calculates 2.5% on crypto >= Nisab and 0 below Nisab', () => {
    expect(
      calculateCrypto({ marketValueRm: 50000 }, SELANGOR_RATES).zakatPayableRm,
    ).toBe(1250)
    expect(
      calculateCrypto({ marketValueRm: 10000 }, SELANGOR_RATES).zakatPayableRm,
    ).toBe(0)
  })
})

describe('Zakat Summary', () => {
  it('aggregates all categories and computes monthly equivalent', () => {
    const summary = calculateSummary(
      {
        pendapatan: {
          method: 'gross',
          annualSalaryRm: 60000,
          bonusAndOtherRm: 0,
          deductionsRm: 0,
        },
        simpanan: { balanceRm: 40000, interestPurificationRm: 0 },
        emas: { storedGrams: 0, wornGrams: 0 },
        kwsp: { withdrawalAmountRm: 0 },
      },
      SELANGOR_RATES,
    )
    // 1500 + 1000 = 2500 -> monthly 208.33
    expect(summary.totalAnnualZakatRm).toBe(2500)
    expect(summary.monthlyEquivalentRm).toBe(208.33)
    expect(summary.pendapatan.trace.verdictEn).toContain('× 2.5%')
    expect(summary.emas.trace.verdictEn).toContain('RM0.00')
  })
})
