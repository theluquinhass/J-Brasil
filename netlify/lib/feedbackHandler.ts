import { createHmac } from 'node:crypto'
import {
  CONSENT_TEXT_VERSION,
  feedbackRequestSchema,
  type FeedbackErrorCode,
  type FeedbackRequest,
  type FeedbackResponse,
  type ValidFeedback,
} from '../../src/shared/feedback'

export type SubmitResult =
  | { ok: true }
  | { ok: false; error: 'attendant_unavailable' | 'rate_limited_phone' | 'rate_limited_ip' }

export type FeedbackDeps = {
  verifyTurnstile: (token: string, ip: string | null) => Promise<boolean>
  submit: (input: {
    feedback: ValidFeedback
    consentVersion: string
    ipHash: string | null
    limitPerPhone: number
    limitPerIp: number
  }) => Promise<SubmitResult>
  hashIp: (ip: string) => string
  limitPerPhone: number
  limitPerIp: number
  log?: (message: string, error?: unknown) => void
}

const MAX_BODY_BYTES = 8 * 1024

function json(status: number, body: FeedbackResponse): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  })
}

const fail = (status: number, error: FeedbackErrorCode, fields?: Record<string, string>) =>
  json(status, { ok: false, error, ...(fields ? { fields } : {}) })

/** HMAC-SHA256 do IP com sal secreto: permite limitar envios sem guardar o IP. */
export function createIpHasher(salt: string) {
  return (ip: string) => createHmac('sha256', salt).update(ip).digest('hex')
}

export async function verifyTurnstileWithCloudflare(
  secret: string,
  token: string,
  ip: string | null,
  fetchImpl: typeof fetch = fetch,
): Promise<boolean> {
  const body = new URLSearchParams({ secret, response: token })
  if (ip) body.set('remoteip', ip)
  const res = await fetchImpl('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body,
    signal: AbortSignal.timeout(5000),
  })
  if (!res.ok) return false
  const data = (await res.json()) as { success?: boolean }
  return data.success === true
}

/**
 * Recebe o POST do formulário: valida, confere o Turnstile, aplica limites e grava.
 * As dependências entram por parâmetro para dar para testar sem rede nem banco.
 */
export function createFeedbackHandler(deps: FeedbackDeps) {
  const log = deps.log ?? ((m, e) => console.error(m, e))

  return async (req: Request, ip: string | null): Promise<Response> => {
    if (req.method !== 'POST') return fail(405, 'method_not_allowed')

    const length = Number(req.headers.get('content-length') ?? 0)
    if (length > MAX_BODY_BYTES) return fail(413, 'payload_too_large')

    let raw: unknown
    try {
      const text = await req.text()
      if (text.length > MAX_BODY_BYTES) return fail(413, 'payload_too_large')
      raw = JSON.parse(text)
    } catch {
      return fail(400, 'invalid')
    }

    const parsed = feedbackRequestSchema.safeParse(raw)
    if (!parsed.success) {
      const fields: Partial<Record<keyof FeedbackRequest, string>> = {}
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof FeedbackRequest | undefined
        if (key && !fields[key]) fields[key] = issue.message
      }
      return fail(400, 'invalid', fields)
    }

    try {
      const human = await deps.verifyTurnstile(parsed.data.turnstileToken, ip)
      if (!human) return fail(403, 'captcha')

      const result = await deps.submit({
        feedback: parsed.data,
        consentVersion: CONSENT_TEXT_VERSION,
        ipHash: ip ? deps.hashIp(ip) : null,
        limitPerPhone: deps.limitPerPhone,
        limitPerIp: deps.limitPerIp,
      })
      if (result.ok) return json(200, { ok: true })
      if (result.error === 'attendant_unavailable') return fail(409, 'attendant_unavailable')
      return fail(429, 'rate_limited')
    } catch (error) {
      log('feedback: falha ao gravar', error)
      return fail(500, 'server_error')
    }
  }
}
