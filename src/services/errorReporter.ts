export interface SanitizedErrorReport {
  message: string
  stack: string
  route: string
  source: 'react' | 'window' | 'promise'
  timestamp: string
}

const MAX_MESSAGE_LEN = 300
const MAX_STACK_LEN = 1200
const MAX_REPORTS_PER_SESSION = 5

let sentCount = 0
const seenFingerprints = new Set<string>()

export function resetErrorReporterState(): void {
  sentCount = 0
  seenFingerprints.clear()
}

export function sanitizeErrorReport(
  err: unknown,
  source: SanitizedErrorReport['source'],
  pathname?: string,
): SanitizedErrorReport {
  const rawMessage =
    err instanceof Error
      ? err.message
      : typeof err === 'string'
        ? err
        : 'Unknown client error'

  const rawStack = err instanceof Error && typeof err.stack === 'string' ? err.stack : ''

  // Strip query strings / hashes from route to avoid leaking any URL params
  const cleanRoute = (pathname ?? (typeof window !== 'undefined' ? window.location.pathname : '/'))
    .split('?')[0]
    .split('#')[0]
    .slice(0, 120)

  return {
    message: rawMessage.slice(0, MAX_MESSAGE_LEN),
    stack: rawStack.slice(0, MAX_STACK_LEN),
    route: cleanRoute || '/',
    source,
    timestamp: new Date().toISOString(),
  }
}

export async function reportClientError(
  err: unknown,
  source: SanitizedErrorReport['source'],
): Promise<boolean> {
  if (sentCount >= MAX_REPORTS_PER_SESSION) return false

  const payload = sanitizeErrorReport(err, source)
  const fingerprint = `${payload.source}:${payload.message}`
  if (seenFingerprints.has(fingerprint)) return false

  seenFingerprints.add(fingerprint)
  sentCount += 1

  try {
    await fetch('/api/report-error', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true,
    })
    return true
  } catch {
    return false
  }
}

export function installGlobalErrorHandlers(): void {
  if (typeof window === 'undefined') return

  window.addEventListener('error', (event) => {
    void reportClientError(event.error ?? event.message, 'window')
  })

  window.addEventListener('unhandledrejection', (event) => {
    void reportClientError(event.reason, 'promise')
  })
}
