import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router'
import AttendantAvatar from '../components/AttendantAvatar'
import { StarIcon, WhatsAppIcon } from '../components/Icons'
import Turnstile from '../components/Turnstile'
import type { AttendantRow } from '../lib/database.types'
import { useStationSettings } from '../lib/settings-context'
import type { LiveSettings } from '../lib/stationSettings'
import { supabase } from '../lib/supabase'
import { buildVCard, downloadTextFile } from '../lib/vcard'
import {
  CONSENT_TEXT,
  feedbackRequestSchema,
  formatBrPhoneInput,
  MESSAGE_MAX,
  normalizeBrMobile,
  type FeedbackResponse,
} from '../shared/feedback'

type Attendant = Pick<AttendantRow, 'id' | 'display_name' | 'photo_path'>
type Step = 'contact' | 'attendant' | 'rating' | 'done'

const TURNSTILE_SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined
const RATING_LABELS = ['Péssimo', 'Ruim', 'Regular', 'Bom', 'Ótimo']

const inputClass =
  'mt-1 w-full rounded-xl border border-neutral-300 bg-white px-4 py-3.5 text-lg focus:border-brand-green-600 focus:outline-none focus:ring-2 focus:ring-brand-green-600/30'
const primaryButton =
  'w-full rounded-xl bg-brand-green-800 px-5 py-4 text-lg font-semibold text-white hover:bg-brand-green-900 disabled:opacity-50'

const ERROR_MESSAGES: Record<string, string> = {
  captcha: 'Não conseguimos confirmar que você não é um robô. Tente de novo.',
  attendant_unavailable: 'Esse frentista não está mais disponível. Escolha outro.',
  rate_limited: 'Recebemos várias avaliações deste número hoje. Tente de novo amanhã.',
  invalid: 'Confira os dados e tente de novo.',
}

function useActiveAttendants() {
  const [state, setState] = useState<{ list: Attendant[] | null; error: boolean }>({ list: null, error: false })
  useEffect(() => {
    if (!supabase) return
    supabase
      .from('attendants')
      .select('id, display_name, photo_path')
      .eq('active', true)
      .order('display_name')
      .then(({ data, error }) => setState({ list: data ?? [], error: Boolean(error) }))
  }, [])
  return state
}

function stationVCard(settings: LiveSettings): string | null {
  if (!settings.whatsappNumber) return null
  const a = settings.address
  return buildVCard({
    fullName: settings.stationName,
    org: `Auto ${settings.stationName}`,
    phones: [`+${settings.whatsappNumber}`],
    address: { street: `${a.street}, ${a.district}`, city: a.city, region: a.state, postalCode: a.postalCode, country: 'Brasil' },
  })
}

function Shell({ step, children }: { step: Step; children: ReactNode }) {
  const index = { contact: 1, attendant: 2, rating: 3, done: 3 }[step]
  return (
    <main className="mx-auto max-w-xl px-4 py-6">
      {step !== 'done' && (
        <div className="mb-6">
          <p className="text-sm font-semibold text-brand-green-700">Passo {index} de 3</p>
          <div className="mt-2 flex gap-1.5" aria-hidden="true">
            {[1, 2, 3].map((i) => (
              <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= index ? 'bg-brand-green-700' : 'bg-neutral-200'}`} />
            ))}
          </div>
        </div>
      )}
      {children}
    </main>
  )
}

function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="mt-4 w-full py-3 font-semibold text-brand-green-700">
      Voltar
    </button>
  )
}

export default function Avaliar() {
  const settings = useStationSettings()
  const attendants = useActiveAttendants()
  const [step, setStep] = useState<Step>('contact')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [consent, setConsent] = useState(false)
  const [attendantId, setAttendantId] = useState<string | null>(null)
  const [rating, setRating] = useState(0)
  const [message, setMessage] = useState('')
  const [token, setToken] = useState<string | null>(null)
  const [turnstileKey, setTurnstileKey] = useState(0)
  const [turnstileFailed, setTurnstileFailed] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [step])

  if (!supabase || !TURNSTILE_SITE_KEY) {
    return (
      <Shell step="done">
        <h1 className="font-display text-3xl uppercase text-brand-green-800">Avaliar o atendimento</h1>
        <p className="mt-3 text-neutral-700">A avaliação está temporariamente indisponível. Tente de novo mais tarde.</p>
      </Shell>
    )
  }

  function submitContact(e: FormEvent) {
    e.preventDefault()
    const errors: Record<string, string> = {}
    if (name.trim().length < 2) errors.name = 'Informe seu nome.'
    if (!normalizeBrMobile(phone)) errors.phone = 'Informe um celular válido com DDD.'
    setFieldErrors(errors)
    if (Object.keys(errors).length === 0) setStep('attendant')
  }

  async function submitFeedback(e: FormEvent) {
    e.preventDefault()
    setSubmitError(null)
    const payload = { name, phone, consent, attendantId, rating, message, turnstileToken: token ?? '' }
    const local = feedbackRequestSchema.safeParse(payload)
    if (!local.success) {
      const errors: Record<string, string> = {}
      for (const issue of local.error.issues) errors[String(issue.path[0])] ??= issue.message
      setFieldErrors(errors)
      if (errors.name || errors.phone) setStep('contact')
      else if (errors.attendantId) setStep('attendant')
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = (await res.json().catch(() => ({ ok: false, error: 'server_error' }))) as FeedbackResponse
      if (data.ok) {
        setStep('done')
        return
      }
      if (data.error === 'attendant_unavailable') {
        setAttendantId(null)
        setStep('attendant')
      }
      if (data.fields) setFieldErrors(data.fields)
      setSubmitError(ERROR_MESSAGES[data.error] ?? 'Não foi possível enviar agora. Tente de novo em instantes.')
    } catch {
      setSubmitError('Sem conexão. Confira a internet e tente de novo.')
    } finally {
      setSubmitting(false)
      // O token do Turnstile vale para um envio só.
      setToken(null)
      setTurnstileKey((k) => k + 1)
    }
  }

  if (step === 'contact') {
    return (
      <Shell step={step}>
        <h1 className="font-display text-3xl uppercase leading-tight text-brand-green-800">Como foi o seu atendimento?</h1>
        <p className="mt-2 text-neutral-700">Leva menos de um minuto.</p>
        <form onSubmit={submitContact} noValidate className="mt-6 space-y-5">
          <label className="block">
            <span className="font-semibold">Seu nome</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="given-name"
              maxLength={80}
              aria-invalid={Boolean(fieldErrors.name)}
              className={inputClass}
            />
            {fieldErrors.name && <span className="mt-1 block text-sm font-semibold text-red-700">{fieldErrors.name}</span>}
          </label>
          <label className="block">
            <span className="font-semibold">Seu celular (WhatsApp)</span>
            <input
              value={phone}
              onChange={(e) => setPhone(formatBrPhoneInput(e.target.value))}
              inputMode="tel"
              autoComplete="tel-national"
              placeholder="(84) 9XXXX-XXXX"
              aria-invalid={Boolean(fieldErrors.phone)}
              className={inputClass}
            />
            {fieldErrors.phone && <span className="mt-1 block text-sm font-semibold text-red-700">{fieldErrors.phone}</span>}
          </label>
          <label className="flex cursor-pointer gap-3 rounded-xl bg-brand-green-50 p-4">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5 size-6 shrink-0 accent-brand-green-700"
            />
            <span className="text-sm leading-relaxed text-neutral-800">
              {CONSENT_TEXT} <span className="text-neutral-500">(opcional)</span>
            </span>
          </label>
          <p className="text-xs text-neutral-500">
            Seus dados são usados como explica a{' '}
            <Link to="/privacidade" className="underline">
              política de privacidade
            </Link>
            .
          </p>
          <button type="submit" className={primaryButton}>
            Continuar
          </button>
        </form>
      </Shell>
    )
  }

  if (step === 'attendant') {
    return (
      <Shell step={step}>
        <h1 className="font-display text-2xl uppercase leading-tight text-brand-green-800">Quem te atendeu?</h1>
        <p className="mt-2 text-neutral-700">Toque na foto do frentista.</p>
        {submitError && step === 'attendant' && (
          <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">
            {submitError}
          </p>
        )}
        {attendants.list === null && <p className="mt-6 text-neutral-500">Carregando…</p>}
        {attendants.error && <p className="mt-6 text-red-700">Não foi possível carregar a equipe. Recarregue a página.</p>}
        {attendants.list?.length === 0 && !attendants.error && (
          <p className="mt-6 text-neutral-700">Nenhum frentista disponível para avaliação no momento.</p>
        )}
        {attendants.list && attendants.list.length > 0 && (
          <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {attendants.list.map((a) => {
              const selected = a.id === attendantId
              return (
                <li key={a.id}>
                  <button
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      setAttendantId(a.id)
                      setSubmitError(null)
                      setStep('rating')
                    }}
                    className={`w-full rounded-2xl p-2 text-center ring-2 transition ${
                      selected ? 'bg-brand-yellow-300 ring-brand-green-700' : 'bg-brand-green-50 ring-transparent hover:ring-brand-green-600/40'
                    }`}
                  >
                    <AttendantAvatar name={a.display_name} photoPath={a.photo_path} className="aspect-square w-full" />
                    <span className="mt-2 block text-lg font-semibold">{a.display_name}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
        <BackButton onClick={() => setStep('contact')} />
      </Shell>
    )
  }

  if (step === 'rating') {
    const attendant = attendants.list?.find((a) => a.id === attendantId)
    return (
      <Shell step={step}>
        <div className="flex items-center gap-3">
          {attendant && <AttendantAvatar name={attendant.display_name} photoPath={attendant.photo_path} className="size-14" />}
          <h1 className="font-display text-2xl uppercase leading-tight text-brand-green-800">
            Como foi o atendimento{attendant ? ` de ${attendant.display_name}` : ''}?
          </h1>
        </div>
        <form onSubmit={submitFeedback} className="mt-6 space-y-5">
          <fieldset>
            <legend className="font-semibold">Sua nota</legend>
            <div className="mt-2 flex justify-between gap-1" role="radiogroup">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={rating === n}
                  aria-label={`${n} ${n === 1 ? 'estrela' : 'estrelas'} — ${RATING_LABELS[n - 1]}`}
                  onClick={() => setRating(n)}
                  className="flex flex-1 justify-center rounded-xl p-1 focus-visible:ring-2 focus-visible:ring-brand-green-600"
                >
                  <StarIcon className={`size-12 ${n <= rating ? 'text-brand-yellow-400 drop-shadow-sm' : 'text-neutral-200'}`} />
                </button>
              ))}
            </div>
            <p className="mt-1 h-6 text-center font-semibold text-brand-green-800" aria-live="polite">
              {rating ? RATING_LABELS[rating - 1] : ''}
            </p>
            {fieldErrors.rating && <p className="text-sm font-semibold text-red-700">{fieldErrors.rating}</p>}
          </fieldset>

          <label className="block">
            <span className="font-semibold">Quer contar mais? (opcional)</span>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value.slice(0, MESSAGE_MAX))}
              rows={4}
              maxLength={MESSAGE_MAX}
              className={`${inputClass} resize-none text-base`}
            />
            <span className="mt-1 block text-right text-xs text-neutral-500">
              {message.length}/{MESSAGE_MAX}
            </span>
          </label>

          <Turnstile
            key={turnstileKey}
            siteKey={TURNSTILE_SITE_KEY}
            onToken={setToken}
            onError={() => setTurnstileFailed(true)}
          />
          {turnstileFailed && !token && (
            <p className="text-sm text-neutral-600">Se a verificação não aparecer, confira a internet e recarregue a página.</p>
          )}

          {submitError && (
            <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">
              {submitError}
            </p>
          )}

          <button type="submit" disabled={submitting || rating === 0 || !token} className={primaryButton}>
            {submitting ? 'Enviando…' : 'Enviar avaliação'}
          </button>
        </form>
        <BackButton onClick={() => setStep('attendant')} />
      </Shell>
    )
  }

  // done
  const vcard = stationVCard(settings)
  const firstName = name.trim().split(/\s+/)[0]
  return (
    <Shell step="done">
      <div className="rounded-2xl bg-brand-green-800 p-6 text-center text-white">
        <div className="flex justify-center gap-1 text-brand-yellow-400" aria-hidden="true">
          {Array.from({ length: 5 }, (_, i) => (
            <StarIcon key={i} className="size-6" />
          ))}
        </div>
        <h1 className="mt-3 font-display text-3xl uppercase">Obrigado, {firstName}!</h1>
        <p className="mt-2 text-brand-green-50">Sua avaliação ajuda a melhorar o atendimento do posto.</p>
      </div>

      {vcard && (
        <div className="mt-6 rounded-2xl bg-brand-green-50 p-5">
          <p className="font-semibold text-brand-green-900">
            {consent
              ? 'Para ver os stories com produtos e estoque, salve o número do posto na sua agenda:'
              : 'Salve o WhatsApp do posto para falar com a gente quando precisar:'}
          </p>
          <button
            type="button"
            onClick={() => downloadTextFile('posto-j-brasil.vcf', vcard, 'text/vcard;charset=utf-8')}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] px-5 py-4 text-lg font-semibold text-white hover:brightness-95"
          >
            <WhatsAppIcon />
            Salvar o WhatsApp do posto
          </button>
        </div>
      )}

      <Link to="/" className="mt-6 block py-3 text-center font-semibold text-brand-green-700">
        Voltar ao início
      </Link>
    </Shell>
  )
}
