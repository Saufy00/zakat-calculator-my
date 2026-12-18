import { describe, expect, it } from 'vitest'
import { MALAYSIA_STATES } from './states'

describe('MALAYSIA_STATES rate integrity guardrails', () => {
  it('contains all 14 Malaysian jurisdictions with unique IDs', () => {
    expect(MALAYSIA_STATES.length).toBe(14)
    const ids = new Set(MALAYSIA_STATES.map((s) => s.id))
    expect(ids.size).toBe(14)
  })

  it('enforces sane Nisab, gold price, Uruf, HTTPS official URLs, and ISO dates', () => {
    for (const state of MALAYSIA_STATES) {
      expect(state.nisabRm).toBeGreaterThanOrEqual(20000)
      expect(state.nisabRm).toBeLessThanOrEqual(80000)
      expect(state.goldPricePerGramRm).toBeGreaterThan(150)
      expect(state.urufGrams).toBeGreaterThanOrEqual(0)
      expect(state.urufGrams).toBeLessThanOrEqual(1000)
      expect(state.sourceUrl).toMatch(/^https:\/\//)
      expect(state.paymentPortalUrl).toMatch(/^https:\/\//)
      expect(state.lastUpdated).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    }
  })

  it('matches verified 2026 official Uruf rates across audited states', () => {
    const byId = Object.fromEntries(MALAYSIA_STATES.map((s) => [s.id, s]))
    expect(byId.selangor.urufGrams).toBe(800)
    expect(byId.wp.urufGrams).toBe(800)
    expect(byId.johor.urufGrams).toBe(425)
    expect(byId.penang.urufGrams).toBe(250)
    expect(byId.perak.urufGrams).toBe(500)
    expect(byId.kedah.urufGrams).toBe(200)
    expect(byId.kelantan.urufGrams).toBe(600)
    expect(byId.terengganu.urufGrams).toBe(850)
    expect(byId.pahang.urufGrams).toBe(500)
    expect(byId['negeri-sembilan'].urufGrams).toBe(200)
    expect(byId.melaka.urufGrams).toBe(180)
    expect(byId.perlis.urufGrams).toBe(85)
    expect(byId.sabah.urufGrams).toBe(152)
    expect(byId.sarawak.urufGrams).toBe(90)
  })
})
