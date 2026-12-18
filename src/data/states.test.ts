import { describe, expect, it } from 'vitest'
import { AVAILABLE_STATES, MALAYSIA_STATES, UNCONFIRMED_STATES } from './states'
import { calculateEmas } from '../engine/emas'

const state = (id: string) => MALAYSIA_STATES.find((s) => s.id === id)!
const wornZakat = (id: string, wornGrams: number) =>
  calculateEmas({ storedGrams: 0, wornGrams }, state(id)).zakatPayableRm

describe('State zakat data', () => {
  it.each(MALAYSIA_STATES)('$id gold price matches nisab / 85g', (s) => {
    expect(Math.abs(s.nisabRm - s.goldPricePerGramRm * 85)).toBeLessThan(1)
  })

  it('applies the Federal Territories 800g Uruf to the full weight', () => {
    expect(state('wp')).toMatchObject({ urufGrams: 800, urufMethod: 'whole' })
    expect(wornZakat('wp', 500)).toBe(0)
    expect(wornZakat('wp', 900)).toBe(8998.88)
  })

  it('uses the Kelantan 2026 nisab and 600g Uruf', () => {
    expect(state('kelantan')).toMatchObject({ nisabRm: 37401, urufGrams: 600 })
    expect(wornZakat('kelantan', 10)).toBe(0)
    expect(wornZakat('kelantan', 700)).toBe(1100.03)
  })

  it.each([
    ['johor', 500, 1040.74],
    ['penang', 258, 2571.68],
    ['perak', 600, 1331.15],
    ['kedah', 300, 966.8],
    ['terengganu', 900, 721.01],
    ['perlis', 100, 863.23],
  ])('charges %s worn gold of %dg by the published method', (id, grams, zakat) => {
    expect(wornZakat(id, grams)).toBe(zakat)
  })

  it.each([
    ['johor', 425],
    ['penang', 250],
    ['perak', 500],
    ['kedah', 200],
    ['terengganu', 850],
    ['perlis', 85],
  ])('exempts %s worn gold at the %dg threshold', (id, grams) => {
    expect(wornZakat(id, grams)).toBe(0)
  })

  it('offers only states with a confirmed nisab', () => {
    expect(UNCONFIRMED_STATES.map((s) => s.id)).toEqual([
      'kedah',
      'pahang',
      'negeri-sembilan',
      'perlis',
      'sabah',
    ])
    expect(AVAILABLE_STATES).toHaveLength(9)
  })

  it('uses the closing balance only where the zakat board does', () => {
    const closing = AVAILABLE_STATES.filter((s) => s.savingsMethod === 'closing')
    const lowest = AVAILABLE_STATES.filter((s) => s.savingsMethod === 'lowest')
    expect(closing.map((s) => s.id)).toEqual(['selangor', 'wp'])
    expect(closing.length + lowest.length).toBe(AVAILABLE_STATES.length)
  })
})
