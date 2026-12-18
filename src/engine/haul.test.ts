import { describe, expect, it } from 'vitest'
import { evaluateHaul, LUNAR_YEAR_DAYS } from './haul'

describe('Haul Tracker Engine', () => {
  it('returns empty status when no start date is set', () => {
    const res = evaluateHaul(null, [], 38748, '2026-12-18')
    expect(res.status).toBe('empty')
    expect(res.daysRemaining).toBe(LUNAR_YEAR_DAYS)
  })

  it('tracks in-progress haul and finds lowest balance across snapshots', () => {
    const res = evaluateHaul(
      '2026-06-01',
      [
        { id: '1', dateIso: '2026-06-01', balanceRm: 42000 },
        { id: '2', dateIso: '2026-09-01', balanceRm: 39500 },
        { id: '3', dateIso: '2026-12-01', balanceRm: 51000 },
      ],
      38748,
      '2026-12-18',
    )
    expect(res.status).toBe('in_progress')
    expect(res.lowestBalanceRm).toBe(39500)
    expect(res.dippedBelowNisab).toBe(false)
    expect(res.daysElapsed).toBe(200)
    expect(res.daysRemaining).toBe(154)
  })

  it('flags reset_required if any snapshot dips below Nisab', () => {
    const res = evaluateHaul(
      '2026-01-01',
      [
        { id: '1', dateIso: '2026-01-01', balanceRm: 45000 },
        { id: '2', dateIso: '2026-05-15', balanceRm: 30000 },
        { id: '3', dateIso: '2026-12-01', balanceRm: 50000 },
      ],
      38748,
      '2026-12-18',
    )
    expect(res.status).toBe('reset_required')
    expect(res.dippedBelowNisab).toBe(true)
    expect(res.dipDateIso).toBe('2026-05-15')
  })

  it('marks haul as due after 354 lunar days with no dip below Nisab', () => {
    const res = evaluateHaul(
      '2025-12-20',
      [{ id: '1', dateIso: '2025-12-20', balanceRm: 45000 }],
      38748,
      '2026-12-18',
    )
    expect(res.status).toBe('due')
    expect(res.daysRemaining).toBe(0)
    expect(res.progressPercent).toBe(100)
  })

  it('ignores balances logged after the haul ends', () => {
    const res = evaluateHaul(
      '2025-12-01',
      [
        { id: '1', dateIso: '2025-12-01', balanceRm: 45000 },
        { id: '2', dateIso: '2026-11-20', balanceRm: 80000 },
        { id: '3', dateIso: '2026-12-10', balanceRm: 5000 },
      ],
      38748,
      '2026-12-18',
    )
    expect(res.haulEndDateIso).toBe('2026-11-20')
    expect(res.status).toBe('due')
    expect(res.lowestBalanceRm).toBe(45000)
    expect(res.closingBalanceRm).toBe(80000)
    expect(res.closingDateIso).toBe('2026-11-20')
  })

  it('ignores future-dated balances', () => {
    const res = evaluateHaul(
      '2026-12-01',
      [{ id: '1', dateIso: '2027-05-01', balanceRm: 5 }],
      38748,
      '2026-12-18',
    )
    expect(res.status).toBe('in_progress')
    expect(res.closingBalanceRm).toBeNull()
  })
})
