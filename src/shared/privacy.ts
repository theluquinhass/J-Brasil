// Pedido do titular (LGPD art. 18): sair da lista do WhatsApp ou excluir os dados.
import { z } from 'zod'
import { MESSAGE_MAX, NAME_MAX, normalizeBrMobile } from './feedback'

export const PRIVACY_KINDS = {
  optout: 'Sair da lista do WhatsApp',
  delete: 'Excluir todos os meus dados',
} as const
export type PrivacyKind = keyof typeof PRIVACY_KINDS

export const privacyRequestSchema = z.object({
  name: z.string().trim().min(2, 'Informe seu nome.').max(NAME_MAX, 'Nome muito longo.'),
  phone: z
    .string()
    .max(30)
    .refine((v) => normalizeBrMobile(v) !== null, 'Informe o celular com DDD usado na avaliação.')
    .transform((v) => normalizeBrMobile(v) as string),
  kind: z.enum(['optout', 'delete'], 'Escolha o tipo de pedido.'),
  message: z.string().trim().max(MESSAGE_MAX, `Use no máximo ${MESSAGE_MAX} caracteres.`).default(''),
  turnstileToken: z.string().min(1, 'Confirme que você não é um robô.').max(2048),
})

export type PrivacyRequestInput = z.input<typeof privacyRequestSchema>
export type ValidPrivacyRequest = z.output<typeof privacyRequestSchema>

export type PrivacyRequestResponse =
  | { ok: true }
  | {
      ok: false
      error: 'invalid' | 'captcha' | 'rate_limited' | 'method_not_allowed' | 'payload_too_large' | 'server_error'
      fields?: Partial<Record<keyof PrivacyRequestInput, string>>
    }
