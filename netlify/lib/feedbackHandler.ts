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

/**
 * Confere se SUPABASE_SERVICE_ROLE_KEY é mesmo a chave SECRETA. Com a chave pública
 * (sb_publishable_… ou JWT com role "anon"), o banco nega a gravação e o formulário dá erro 500.
 */
export function assertServiceRoleKey(key: string): void {
  let role: string | null = null
  if (key.startsWith('sb_publishable_')) role = 'anon'
  else if (key.split('.').length === 3) {
    try {
      role = (JSON.parse(Buffer.from(key.split('.')[1], 'base64url').toString()) as { role?: string }).role ?? null
    } catch {
      role = null
    }
  }
  if (role === 'anon' || role === 'authenticated') {
    throw new Error(
      'SUPABASE_SERVICE_ROLE_KEY contém a chave PÚBLICA do Supabase. Use a chave secreta (sb_secret_… ou a service_role) em Project Settings → API Keys.',
    )
  }
}

/** HMAC-SHA256 do IP com sal secreto: permite limitar envios sem guardar o IP. */
export function createIpHasher(salt: string) {
  return (ip: string) => createHmac('sha256', salt).update(ip).digest('hex')
}

/**
 * Recebe o POST do formulário: valida, aplica os limites por telefone e por IP e grava.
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
