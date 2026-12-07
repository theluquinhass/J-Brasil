// POST /api/privacy-request — pedido do titular (sair da lista ou excluir dados). Fase 5.
import type { Config, Context } from '@netlify/functions'
import { createClient } from '@supabase/supabase-js'
import type { Database } from '../../src/lib/database.types'
import { createIpHasher, verifyTurnstileWithCloudflare } from '../lib/feedbackHandler'
import { createPrivacyRequestHandler, type PrivacySubmitResult } from '../lib/privacyRequestHandler'

function requireEnv(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`Variável de ambiente ausente: ${name}`)
  return value
}

let handler: ReturnType<typeof createPrivacyRequestHandler> | null = null

function getHandler() {
  if (handler) return handler
  const supabase = createClient<Database>(requireEnv('SUPABASE_URL'), requireEnv('SUPABASE_SERVICE_ROLE_KEY'), {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const turnstileSecret = requireEnv('TURNSTILE_SECRET_KEY')
  handler = createPrivacyRequestHandler({
    verifyTurnstile: (token, ip) => verifyTurnstileWithCloudflare(turnstileSecret, token, ip),
    hashIp: createIpHasher(requireEnv('IP_HASH_SALT')),
    submit: async ({ request, ipHash }) => {
      const { data, error } = await supabase.rpc('submit_privacy_request', {
        p_name: request.name,
        p_phone_e164: request.phone,
        p_kind: request.kind,
        p_message: request.message || null,
        p_ip_hash: ipHash,
      })
      if (error) throw error
      return data as PrivacySubmitResult
    },
  })
  return handler
}

export default async (req: Request, context: Context) => {
  const ip = req.headers.get('x-nf-client-connection-ip') ?? context.ip ?? null
  try {
    return await getHandler()(req, ip)
  } catch (error) {
    console.error('privacy-request: configuração inválida', error)
    return Response.json({ ok: false, error: 'server_error' }, { status: 500 })
  }
}

export const config: Config = {
  path: '/api/privacy-request',
  method: 'POST',
}
