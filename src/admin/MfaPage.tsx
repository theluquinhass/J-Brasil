import { useEffect, useState, type FormEvent } from 'react'
import { Wordmark } from '../components/Layout'
import { supabase } from '../lib/supabase'
import { btnGhost, btnPrimary, inputClass } from './format'

type Enrollment = { factorId: string; qrCode: string; secret: string }

/**
 * O supabase-js entrega o QR como `data:image/svg+xml;utf-8,<svg…>` sem codificar; um `#` no SVG
 * (ex.: fill="#000") corta a URL e a imagem quebra. Recodifica o SVG para uma data URL válida.
 */
function qrImageSrc(qr: string): string {
  const prefix = 'data:image/svg+xml;utf-8,'
  const svg = qr.startsWith(prefix) ? qr.slice(prefix.length) : qr.startsWith('<svg') ? qr : null
  return svg ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}` : qr
}

/** Segundo fator do painel: cadastra o app autenticador (1ª vez) ou pede o código de 6 dígitos. */
export default function MfaPage({ mode }: { mode: 'enroll' | 'verify' }) {
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null)
  const [factorId, setFactorId] = useState<string | null>(null)
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const client = supabase
    if (!client) return
    let cancelled = false
    ;(async () => {
      const { data, error } = await client.auth.mfa.listFactors()
      if (cancelled) return
      if (error) {
        setError('Não foi possível carregar o segundo fator. Recarregue a página.')
        return
      }
      if (mode === 'verify') {
        setFactorId(data.totp[0]?.id ?? null)
        return
      }
      // Limpa cadastros que ficaram pela metade antes de gerar um QR code novo.
      for (const f of data.all.filter((f) => f.factor_type === 'totp' && f.status === 'unverified')) {
        await client.auth.mfa.unenroll({ factorId: f.id })
      }
      const enrolled = await client.auth.mfa.enroll({ factorType: 'totp', friendlyName: `Painel J Brasil ${Date.now()}` })
      if (cancelled) return
      if (enrolled.error) {
        setError('Não foi possível iniciar o cadastro do app autenticador.')
        return
      }
      setEnrollment({ factorId: enrolled.data.id, qrCode: enrolled.data.totp.qr_code, secret: enrolled.data.totp.secret })
      setFactorId(enrolled.data.id)
    })()
    return () => {
      cancelled = true
    }
  }, [mode])

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!supabase || !factorId) return
    setBusy(true)
    setError(null)
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code: code.replace(/\D/g, '') })
    setBusy(false)
    if (error) {
      setError('Código incorreto ou vencido. Confira o app e tente de novo.')
      setCode('')
    }
    // Com sucesso, a sessão vira aal2 e o AdminAuthProvider libera o painel sozinho.
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-brand-green-800 px-4 py-8">
      <form onSubmit={onSubmit} className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-6 shadow-xl">
        <div className="text-center">
          <Wordmark className="text-3xl text-brand-green-800" />
          <p className="mt-1 text-sm text-neutral-600">Verificação em duas etapas</p>
        </div>

        {mode === 'enroll' ? (
          <div className="space-y-3 text-sm text-neutral-700">
            <p>
              Para proteger os dados dos clientes, o painel exige um código do celular além da senha. Instale um app
              autenticador (Google Authenticator, Microsoft Authenticator ou similar) e leia o QR code:
            </p>
            {enrollment ? (
              <>
                <img src={qrImageSrc(enrollment.qrCode)} alt="QR code para o app autenticador" className="mx-auto size-48" />
                <details className="rounded-lg bg-neutral-50 p-3">
                  <summary className="cursor-pointer font-semibold">Não consegue ler o QR code?</summary>
                  <p className="mt-2">Digite esta chave no app:</p>
                  <code className="mt-1 block break-all font-mono text-xs">{enrollment.secret}</code>
                </details>
              </>
            ) : (
              !error && <p className="text-center text-neutral-500">Gerando QR code…</p>
            )}
          </div>
        ) : (
          <p className="text-sm text-neutral-700">Digite o código de 6 dígitos que aparece no app autenticador.</p>
        )}

        <label className="block">
          <span className="text-sm font-semibold">Código de 6 dígitos</span>
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            required
            pattern="\d{6}"
            className={`mt-1 text-center font-mono text-2xl tracking-[0.5em] ${inputClass}`}
          />
        </label>

        {error && (
          <p role="alert" className="text-sm font-semibold text-red-700">
            {error}
          </p>
        )}

        <button type="submit" disabled={busy || code.length !== 6 || !factorId} className={`${btnPrimary} w-full py-3`}>
          {busy ? 'Conferindo…' : mode === 'enroll' ? 'Ativar e entrar' : 'Entrar'}
        </button>
        <button type="button" className={`${btnGhost} w-full`} onClick={() => supabase?.auth.signOut()}>
          Sair
        </button>
        {mode === 'verify' && (
          <p className="text-xs text-neutral-500">
            Perdeu o celular? O responsável técnico remove o fator antigo no painel do Supabase (Authentication → Users) e
            você cadastra um novo.
          </p>
        )}
      </form>
    </main>
  )
}
