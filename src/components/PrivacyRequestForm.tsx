import { useState, type FormEvent } from 'react'
import { formatBrPhoneInput, MESSAGE_MAX } from '../shared/feedback'
import { PRIVACY_KINDS, privacyRequestSchema, type PrivacyKind, type PrivacyRequestResponse } from '../shared/privacy'
import Turnstile from './Turnstile'

const TURNSTILE_SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined
const inputClass =
  'mt-1 w-full rounded-xl border border-neutral-300 bg-white px-4 py-3 focus:border-brand-green-600 focus:outline-none focus:ring-2 focus:ring-brand-green-600/30'

/** Formulário do titular: sair da lista do WhatsApp ou excluir os dados. Grava via /api/privacy-request. */
export default function PrivacyRequestForm() {
  const [kind, setKind] = useState<PrivacyKind>('optout')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [message, setMessage] = useState('')
  const [token, setToken] = useState<string | null>(null)
  const [turnstileKey, setTurnstileKey] = useState(0)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)

  if (!TURNSTILE_SITE_KEY) {
    return <p className="text-neutral-700">O formulário está temporariamente indisponível. Use o contato acima.</p>
  }
  if (sent) {
    return (
      <p role="status" className="rounded-xl bg-brand-green-50 p-4 font-semibold text-brand-green-900">
        Recebemos seu pedido. O posto vai atender e confirmar pelo seu WhatsApp em até 15 dias.
      </p>
    )
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setSubmitError(null)
    const payload = { name, phone, kind, message, turnstileToken: token ?? '' }
    const local = privacyRequestSchema.safeParse(payload)
    if (!local.success) {
      const errs: Record<string, string> = {}
      for (const issue of local.error.issues) errs[String(issue.path[0])] ??= issue.message
      setErrors(errs)
      return
    }
    setErrors({})
    setSending(true)
    try {
      const res = await fetch('/api/privacy-request', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = (await res.json().catch(() => ({ ok: false, error: 'server_error' }))) as PrivacyRequestResponse
      if (data.ok) {
        setSent(true)
        return
      }
      if (data.fields) setErrors(data.fields)
      setSubmitError(
        data.error === 'rate_limited'
          ? 'Já recebemos pedidos deste número hoje. Aguarde o retorno do posto.'
          : data.error === 'captcha'
            ? 'Não conseguimos confirmar que você não é um robô. Tente de novo.'
            : 'Não foi possível enviar agora. Tente de novo em instantes.',
      )
    } catch {
      setSubmitError('Sem conexão. Confira a internet e tente de novo.')
    } finally {
      setSending(false)
      setToken(null)
      setTurnstileKey((k) => k + 1)
    }
  }

  const err = (k: string) => errors[k] && <span className="mt-1 block text-sm font-semibold text-red-700">{errors[k]}</span>

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <fieldset className="space-y-2">
        <legend className="font-semibold">O que você quer?</legend>
        {(Object.keys(PRIVACY_KINDS) as PrivacyKind[]).map((k) => (
          <label key={k} className="flex cursor-pointer items-center gap-3 rounded-xl bg-brand-green-50 p-3">
            <input type="radio" name="kind" checked={kind === k} onChange={() => setKind(k)} className="size-5 accent-brand-green-700" />
            {PRIVACY_KINDS[k]}
          </label>
        ))}
        {err('kind')}
      </fieldset>
      <label className="block">
        <span className="font-semibold">Seu nome</span>
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} autoComplete="name" className={inputClass} />
        {err('name')}
      </label>
      <label className="block">
        <span className="font-semibold">Celular usado na avaliação</span>
        <input
          value={phone}
          onChange={(e) => setPhone(formatBrPhoneInput(e.target.value))}
          inputMode="tel"
          autoComplete="tel-national"
          placeholder="(84) 9XXXX-XXXX"
          className={inputClass}
        />
        {err('phone')}
      </label>
      <label className="block">
        <span className="font-semibold">Mensagem (opcional)</span>
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value.slice(0, MESSAGE_MAX))}
          rows={3}
          className={`${inputClass} resize-none`}
        />
      </label>
      <Turnstile key={turnstileKey} siteKey={TURNSTILE_SITE_KEY} onToken={setToken} />
      {submitError && (
        <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">
          {submitError}
        </p>
      )}
      <button
        type="submit"
        disabled={sending || !token}
        className="w-full rounded-xl bg-brand-green-800 px-5 py-4 font-semibold text-white hover:bg-brand-green-900 disabled:opacity-50"
      >
        {sending ? 'Enviando…' : 'Enviar pedido'}
      </button>
      <p className="text-xs text-neutral-500">
        Para proteger você, o posto confirma o pedido pelo WhatsApp do número informado antes de excluir qualquer dado.
      </p>
    </form>
  )
}
