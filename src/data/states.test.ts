import { describe, expect, it } from 'vitest'
import { MALAYSIA_STATES } from './states'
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
})
