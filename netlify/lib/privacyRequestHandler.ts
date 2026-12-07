import {
  privacyRequestSchema,
  type PrivacyRequestInput,
  type PrivacyRequestResponse,
  type ValidPrivacyRequest,
} from '../../src/shared/privacy'

export type PrivacySubmitResult = { ok: true } | { ok: false; error: 'rate_limited_phone' | 'rate_limited_ip' }

export type PrivacyRequestDeps = {
  verifyTurnstile: (token: string, ip: string | null) => Promise<boolean>
  submit: (input: { request: ValidPrivacyRequest; ipHash: string | null }) => Promise<PrivacySubmitResult>
  hashIp: (ip: string) => string
  log?: (message: string, error?: unknown) => void
}

const MAX_BODY_BYTES = 8 * 1024

function json(status: number, body: PrivacyRequestResponse): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  })
}

/** Recebe o pedido do titular: valida, confere o Turnstile, aplica limites e grava. */
export function createPrivacyRequestHandler(deps: PrivacyRequestDeps) {
  const log = deps.log ?? ((m, e) => console.error(m, e))

  return async (req: Request, ip: string | null): Promise<Response> => {
    if (req.method !== 'POST') return json(405, { ok: false, error: 'method_not_allowed' })
    if (Number(req.headers.get('content-length') ?? 0) > MAX_BODY_BYTES) {
      return json(413, { ok: false, error: 'payload_too_large' })
    }

    let raw: unknown
    try {
      const text = await req.text()
      if (text.length > MAX_BODY_BYTES) return json(413, { ok: false, error: 'payload_too_large' })
      raw = JSON.parse(text)
    } catch {
      return json(400, { ok: false, error: 'invalid' })
    }

    const parsed = privacyRequestSchema.safeParse(raw)
    if (!parsed.success) {
      const fields: Partial<Record<keyof PrivacyRequestInput, string>> = {}
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof PrivacyRequestInput | undefined
        if (key && !fields[key]) fields[key] = issue.message
      }
      return json(400, { ok: false, error: 'invalid', fields })
    }

    try {
      if (!(await deps.verifyTurnstile(parsed.data.turnstileToken, ip))) return json(403, { ok: false, error: 'captcha' })
      const result = await deps.submit({ request: parsed.data, ipHash: ip ? deps.hashIp(ip) : null })
      return result.ok ? json(200, { ok: true }) : json(429, { ok: false, error: 'rate_limited' })
    } catch (error) {
      log('privacy-request: falha ao gravar', error)
      return json(500, { ok: false, error: 'server_error' })
    }
  }
}
