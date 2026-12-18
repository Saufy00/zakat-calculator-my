/**
 * Cloudflare Pages Function: POST /api/report-error
 * Receives sanitized, PII-free client error reports, validates schema & size,
 * logs structured JSON to Cloudflare Pages Function Logs, and optionally
 * forwards to ERROR_WEBHOOK_URL if configured in Cloudflare Secrets.
 */

interface Env {
  ERROR_WEBHOOK_URL?: string
}

const MAX_BODY_BYTES = 4096
const ALLOWED_SOURCES = new Set(['react', 'window', 'promise'])

export const onRequestPost = async (context: {
  request: Request
  env: Env
}): Promise<Response> => {
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
  }

  try {
    const rawText = await context.request.text()
    if (rawText.length > MAX_BODY_BYTES) {
      return new Response(JSON.stringify({ ok: false, error: 'Payload too large' }), {
        status: 413,
        headers,
      })
    }

    const parsed: unknown = JSON.parse(rawText)
    if (typeof parsed !== 'object' || parsed === null) {
      return new Response(JSON.stringify({ ok: false, error: 'Invalid payload' }), {
        status: 400,
        headers,
      })
    }

    const data = parsed as Record<string, unknown>
    const message = typeof data.message === 'string' ? data.message.slice(0, 300) : ''
    const stack = typeof data.stack === 'string' ? data.stack.slice(0, 1200) : ''
    const route = typeof data.route === 'string' ? data.route.slice(0, 120) : '/'
    const source =
      typeof data.source === 'string' && ALLOWED_SOURCES.has(data.source)
        ? data.source
        : 'window'

    if (!message) {
      return new Response(JSON.stringify({ ok: false, error: 'Missing message' }), {
        status: 400,
        headers,
      })
    }

    const logEntry = {
      level: 'error',
      event: 'client_error',
      source,
      route,
      message,
      stack,
      timestamp: new Date().toISOString(),
    }

    // Structured log visible in Cloudflare Dashboard -> Pages -> Functions -> Real-time Logs
    console.error(JSON.stringify(logEntry))

    // Optional webhook alert (e.g., Discord/Slack/Telegram) if configured via Cloudflare Secret
    if (context.env.ERROR_WEBHOOK_URL) {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 3000)
      try {
        await fetch(context.env.ERROR_WEBHOOK_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            content: `[Zakat Calculator MY] (${source}) ${route}: ${message}`,
          }),
          signal: controller.signal,
        })
      } catch {
        // Never fail client response if webhook fails
      } finally {
        clearTimeout(timer)
      }
    }

    return new Response(JSON.stringify({ ok: true }), { status: 202, headers })
  } catch {
    return new Response(JSON.stringify({ ok: false, error: 'Invalid request' }), {
      status: 400,
      headers,
    })
  }
}
