export interface LiveRatesResponse {
  goldPricePerGramRm: number
  derivedNisabRm: number
  fetchedAt: string
  source: 'live' | 'fallback'
}

export async function fetchLiveRates(): Promise<LiveRatesResponse | null> {
  try {
    const res = await fetch('/api/rates', {
      headers: { Accept: 'application/json' },
    })
    if (!res.ok) return null
    const data: unknown = await res.json()
    if (
      typeof data === 'object' &&
      data !== null &&
      'goldPricePerGramRm' in data &&
      'derivedNisabRm' in data &&
      typeof (data as LiveRatesResponse).goldPricePerGramRm === 'number' &&
      typeof (data as LiveRatesResponse).derivedNisabRm === 'number' &&
      (data as LiveRatesResponse).goldPricePerGramRm > 0 &&
      (data as LiveRatesResponse).derivedNisabRm > 0
    ) {
      return data as LiveRatesResponse
    }
    return null
  } catch {
    return null
  }
}
