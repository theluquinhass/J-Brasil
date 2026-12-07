// POST /api/feedback — única porta de gravação do feedback (Fase 3).
// A chave service_role vive só aqui, nas variáveis de ambiente do Netlify.
import type { Config, Context } from '@netlify/functions'
import { createClient } from '@supabase/supabase-js'
import type { Database } from '../../src/lib/database.types'
import {
  createFeedbackHandler,
  createIpHasher,
  verifyTurnstileWithCloudflare,
  type SubmitResult,
} from '../lib/feedbackHandler'

function requireEnv(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`Variável de ambiente ausente: ${name}`)
  return value
}

function positiveInt(name: string, fallback: number): number {
  const n = Number(process.env[name])
  return Number.isInteger(n) && n > 0 ? n : fallback
}

let handler: ReturnType<typeof createFeedbackHandler> | null = null

function getHandler() {
  if (handler) return handler
  const supabase = createClient<Database>(requireEnv('SUPABASE_URL'), requireEnv('SUPABASE_SERVICE_ROLE_KEY'), {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const turnstileSecret = requireEnv('TURNSTILE_SECRET_KEY')

  handler = createFeedbackHandler({
    verifyTurnstile: (token, ip) => verifyTurnstileWithCloudflare(turnstileSecret, token, ip),
    hashIp: createIpHasher(requireEnv('IP_HASH_SALT')),
    limitPerPhone: positiveInt('FEEDBACK_LIMIT_PER_PHONE', 3),
    limitPerIp: positiveInt('FEEDBACK_LIMIT_PER_IP', 3),
    submit: async ({ feedback, consentVersion, ipHash, limitPerPhone, limitPerIp }) => {
      const { data, error } = await supabase.rpc('submit_feedback', {
        p_name: feedback.name,
        p_phone_e164: feedback.phone,
        p_consent: feedback.consent,
        p_consent_version: feedback.consent ? consentVersion : null,
        p_attendant_id: feedback.attendantId,
        p_rating: feedback.rating,
        p_message: feedback.message || null,
        p_ip_hash: ipHash,
        p_limit_per_phone: limitPerPhone,
        p_limit_per_ip: limitPerIp,
      })
      if (error) throw error
      return data as SubmitResult
    },
  })
  return handler
}

export default async (req: Request, context: Context) => {
  // x-nf-client-connection-ip é o header de IP que a Netlify garante em produção.
  const ip = req.headers.get('x-nf-client-connection-ip') ?? context.ip ?? null
  try {
    return await getHandler()(req, ip)
  } catch (error) {
    console.error('feedback: configuração inválida', error)
    return Response.json({ ok: false, error: 'server_error' }, { status: 500 })
  }
}

export const config: Config = {
  path: '/api/feedback',
  method: 'POST',
}
