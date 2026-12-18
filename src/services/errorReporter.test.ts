import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  reportClientError,
  resetErrorReporterState,
  sanitizeErrorReport,
} from './errorReporter'

describe('errorReporter', () => {
  beforeEach(() => {
    resetErrorReporterState()
    vi.restoreAllMocks()
  })

  it('strips query strings and hashes and truncates long messages', () => {
    const longMsg = 'x'.repeat(500)
    const report = sanitizeErrorReport(
      new Error(longMsg),
      'react',
      '/calc?salary=99999#secret',
    )
    expect(report.route).toBe('/calc')
    expect(report.message.length).toBe(300)
    expect(report.source).toBe('react')
  })

  it('deduplicates identical errors and caps reports per session', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(null, { status: 202 }))

    const first = await reportClientError(new Error('Boom'), 'window')
    const dup = await reportClientError(new Error('Boom'), 'window')
    expect(first).toBe(true)
    expect(dup).toBe(false)
    expect(fetchMock).toHaveBeenCalledTimes(1)

    for (let i = 0; i < 10; i++) {
      await reportClientError(new Error(`Unique ${i}`), 'window')
    }
    // 1 initial + 4 more = 5 max per session
    expect(fetchMock).toHaveBeenCalledTimes(5)
  })
})
