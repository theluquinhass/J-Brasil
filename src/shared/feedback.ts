// Regras do envio de feedback, compartilhadas entre o site (src/) e a Netlify Function (netlify/).
import { parsePhoneNumberFromString } from 'libphonenumber-js/min'
import { z } from 'zod'

/** Texto exato da caixa de aceite. Mudou o texto? Mude a versão: o banco guarda qual versão foi aceita. */
export const CONSENT_TEXT =
  'Tenho 18 anos ou mais e aceito receber, no WhatsApp do Posto J Brasil, stories com produtos e estoque. Posso sair quando quiser.'
export const CONSENT_TEXT_VERSION = '2026-12-07'

export const NAME_MAX = 80
export const MESSAGE_MAX = 500

/**
 * Celular brasileiro → E.164 (+55DD9XXXXXXXX). Aceita com ou sem +55, espaços, parênteses e traço.
 * Retorna null para fixo, número estrangeiro ou inválido (o contato precisa ter WhatsApp).
 */
export function normalizeBrMobile(input: string): string | null {
  const phone = parsePhoneNumberFromString(input, 'BR')
  if (!phone || phone.country !== 'BR' || !phone.isValid()) return null
  // Celular no Brasil: DDD + 9 + 8 dígitos.
  if (!/^[1-9]{2}9\d{8}$/.test(phone.nationalNumber)) return null
  return phone.number
}

/** Máscara de digitação: (84) 91234-5678. */
export function formatBrPhoneInput(raw: string): string {
  let d = raw.replace(/\D/g, '')
  if (d.length > 11 && d.startsWith('55')) d = d.slice(2)
  d = d.slice(0, 11)
  if (d.length <= 2) return d.length ? `(${d}` : ''
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
}

export const feedbackRequestSchema = z.object({
  name: z.string().trim().min(2, 'Informe seu nome.').max(NAME_MAX, 'Nome muito longo.'),
  phone: z
    .string()
    .max(30)
    .refine((v) => normalizeBrMobile(v) !== null, 'Informe um celular válido com DDD.')
    .transform((v) => normalizeBrMobile(v) as string),
  consent: z.boolean(),
  attendantId: z.uuid('Escolha o frentista.'),
  rating: z.number().int().min(1, 'Escolha de 1 a 5 estrelas.').max(5, 'Escolha de 1 a 5 estrelas.'),
  message: z.string().trim().max(MESSAGE_MAX, `Use no máximo ${MESSAGE_MAX} caracteres.`).default(''),
  turnstileToken: z.string().min(1, 'Confirme que você não é um robô.').max(2048),
})

export type FeedbackRequest = z.input<typeof feedbackRequestSchema>
export type ValidFeedback = z.output<typeof feedbackRequestSchema>

/** Códigos de erro que a função devolve no corpo { error }. */
export type FeedbackErrorCode =
  | 'invalid'
  | 'captcha'
  | 'attendant_unavailable'
  | 'rate_limited'
  | 'method_not_allowed'
  | 'payload_too_large'
  | 'server_error'

export type FeedbackResponse =
  | { ok: true }
  | { ok: false; error: FeedbackErrorCode; fields?: Partial<Record<keyof FeedbackRequest, string>> }
