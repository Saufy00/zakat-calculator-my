/**
 * Serverless endpoint (Vercel Function / standard Web Request-Response compatible)
 * Fetches live gold price in MYR/gram from allow-listed public market feeds
 * and derives the 85g gold Nisab baseline, with 6-hour edge caching.
 *
 * Security:
 * - Zero user-supplied URLs (hardcoded allow-list only -> no SSRF).
 * - Zero secrets required for public spot feeds.
 * - Strict output validation and bounded timeouts (4s).
 */

const TROY_OUNCE_TO_GRAMS = 31.1034768
const GOLD_NISAB_GRAMS = 85

// Hardcoded allow-listed public endpoints
const GOLD_USD_URL = 'https://api.gold-api.com/price/XAU'
const FX_MYR_URL = 'https://open.er-api.com/v6/latest/USD'

export interface LiveRatesPayload {
  goldPricePerGramRm: number
  derivedNisabRm: number
  fetchedAt: string
  source: 'live' | 'fallback'
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100
}

async function fetchJsonWithTimeout(url: string, timeoutMs = 4000): Promise<unknown> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    })
    if (!res.ok) {
      throw new Error(`Upstream HTTP ${res.status}`)
    }
    return await res.json()
  } finally {
    clearTimeout(timer)
  }
}

export async function GET(): Promise<Response> {
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'public, s-maxage=21600, stale-while-revalidate=86400',
    'X-Content-Type-Options': 'nosniff',
  }

  try {
    const [goldRaw, fxRaw] = await Promise.all([
      fetchJsonWithTimeout(GOLD_USD_URL),
      fetchJsonWithTimeout(FX_MYR_URL),
    ])

    const goldUsdPerOz =
      typeof goldRaw === 'object' &&
      goldRaw !== null &&
      'price' in goldRaw &&
      typeof (goldRaw as { price: unknown }).price === 'number'
        ? (goldRaw as { price: number }).price
        : NaN

    const usdToMyr =
      typeof fxRaw === 'object' &&
      fxRaw !== null &&
      'rates' in fxRaw &&
      typeof (fxRaw as { rates: Record<string, unknown> }).rates?.MYR === 'number'
        ? ((fxRaw as { rates: Record<string, number> }).rates.MYR)
        : NaN

    if (!Number.isFinite(goldUsdPerOz) || goldUsdPerOz <= 0 || !Number.isFinite(usdToMyr) || usdToMyr <= 0) {
      throw new Error('Invalid upstream market payload')
    }

    const goldPricePerGramRm = round2((goldUsdPerOz / TROY_OUNCE_TO_GRAMS) * usdToMyr)
    const derivedNisabRm = round2(goldPricePerGramRm * GOLD_NISAB_GRAMS)

    const body: LiveRatesPayload = {
      goldPricePerGramRm,
      derivedNisabRm,
      fetchedAt: new Date().toISOString(),
      source: 'live',
    }

    return new Response(JSON.stringify(body), { status: 200, headers })
  } catch {
    const fallback: LiveRatesPayload = {
      goldPricePerGramRm: 455.86,
      derivedNisabRm: 38748,
      fetchedAt: new Date().toISOString(),
      source: 'fallback',
    }
    return new Response(JSON.stringify(fallback), { status: 200, headers })
  }
}
