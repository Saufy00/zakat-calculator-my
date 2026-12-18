import { clampPositive, roundRm } from './math'

export const LUNAR_YEAR_DAYS = 354

export interface BalanceSnapshot {
  id: string
  dateIso: string // YYYY-MM-DD
  balanceRm: number
  note?: string
}

export type HaulStatus = 'empty' | 'reset_required' | 'in_progress' | 'due'

export interface HaulEvaluation {
  status: HaulStatus
  startDateIso: string | null
  haulEndDateIso: string | null
  daysElapsed: number
  daysRemaining: number
  progressPercent: number
  lowestBalanceRm: number | null
  /** Most recent balance logged within the haul. */
  closingBalanceRm: number | null
  closingDateIso: string | null
  dippedBelowNisab: boolean
  dipDateIso: string | null
  snapshotCount: number
}

function parseIsoDateUtc(iso: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  if (!match) return null
  const y = Number(match[1])
  const m = Number(match[2])
  const d = Number(match[3])
  return Date.UTC(y, m - 1, d)
}

function formatUtcIso(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10)
}

export function evaluateHaul(
  startDateIso: string | null,
  snapshots: BalanceSnapshot[],
  nisabRm: number,
  todayIso: string,
): HaulEvaluation {
  const startMs = startDateIso ? parseIsoDateUtc(startDateIso) : null
  const todayMs = parseIsoDateUtc(todayIso)

  if (startMs === null || todayMs === null) {
    return {
      status: 'empty',
      startDateIso: null,
      haulEndDateIso: null,
      daysElapsed: 0,
      daysRemaining: LUNAR_YEAR_DAYS,
      progressPercent: 0,
      lowestBalanceRm: null,
      closingBalanceRm: null,
      closingDateIso: null,
      dippedBelowNisab: false,
      dipDateIso: null,
      snapshotCount: 0,
    }
  }

  const msPerDay = 86_400_000
  const haulEndMs = startMs + LUNAR_YEAR_DAYS * msPerDay
  const daysElapsed = Math.max(0, Math.floor((todayMs - startMs) / msPerDay))
  const daysRemaining = Math.max(0, LUNAR_YEAR_DAYS - daysElapsed)
  const progressPercent = Math.min(
    100,
    Math.round((daysElapsed / LUNAR_YEAR_DAYS) * 100),
  )

  const nisab = clampPositive(nisabRm)
  // Balances after the haul ends belong to the next haul, and future-dated
  // entries have not happened yet. Neither may change this result.
  const lastMs = Math.min(haulEndMs, todayMs)
  const validSnapshots = snapshots
    .filter((s) => {
      const t = parseIsoDateUtc(s.dateIso)
      return t !== null && t >= startMs && t <= lastMs
    })
    .sort((a, b) => a.dateIso.localeCompare(b.dateIso))

  let lowestBalanceRm: number | null = null
  let dippedBelowNisab = false
  let dipDateIso: string | null = null

  for (const snap of validSnapshots) {
    const val = roundRm(clampPositive(snap.balanceRm))
    if (lowestBalanceRm === null || val < lowestBalanceRm) {
      lowestBalanceRm = val
    }
    if (val < nisab && !dippedBelowNisab) {
      dippedBelowNisab = true
      dipDateIso = snap.dateIso
    }
  }

  const closing = validSnapshots.at(-1)

  let status: HaulStatus = 'in_progress'
  if (dippedBelowNisab) {
    status = 'reset_required'
  } else if (daysElapsed >= LUNAR_YEAR_DAYS) {
    status = 'due'
  }

  return {
    status,
    startDateIso,
    haulEndDateIso: formatUtcIso(haulEndMs),
    daysElapsed,
    daysRemaining,
    progressPercent,
    lowestBalanceRm,
    closingBalanceRm: closing ? roundRm(clampPositive(closing.balanceRm)) : null,
    closingDateIso: closing?.dateIso ?? null,
    dippedBelowNisab,
    dipDateIso,
    snapshotCount: validSnapshots.length,
  }
}
