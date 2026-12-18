export function clampPositive(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 0
}

export function roundRm(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}
