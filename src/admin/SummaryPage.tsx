import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import AttendantAvatar from '../components/AttendantAvatar'
import type { AttendantRow } from '../lib/database.types'
import { supabase } from '../lib/supabase'
import { daysAgoIso, PERIODS } from './format'
import { Card, ErrorBox, PageHeader, Stars } from './ui'

type Data = {
  attendants: AttendantRow[]
  feedbacks: { attendant_id: string; rating: number; created_at: string }[]
  unread: number
  newContacts: number
  privacyPending: number
  /** A contagem de pedidos de privacidade falhou; o resto do resumo continua visível. */
  privacyError: boolean
}

async function load(days: number): Promise<Data> {
  if (!supabase) throw new Error('Supabase não configurado.')
  const [attendants, feedbacks, unread, newContacts, privacyPending] = await Promise.all([
    supabase.from('attendants').select('*').order('display_name'),
    supabase.from('feedbacks').select('attendant_id, rating, created_at').gte('created_at', daysAgoIso(days)),
    supabase.from('feedbacks').select('id', { count: 'exact', head: true }).eq('is_read', false),
    supabase
      .from('customers')
      .select('id', { count: 'exact', head: true })
      .eq('marketing_consent', true)
      .is('exported_at', null)
      .is('opted_out_at', null),
    supabase.from('privacy_requests').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
  ])
  const error = attendants.error ?? feedbacks.error ?? unread.error ?? newContacts.error
  if (error) throw new Error('Não foi possível carregar o resumo.')
  return {
    attendants: attendants.data ?? [],
    feedbacks: feedbacks.data ?? [],
    unread: unread.count ?? 0,
    newContacts: newContacts.count ?? 0,
    privacyPending: privacyPending.count ?? 0,
    privacyError: Boolean(privacyPending.error),
  }
}

function Stat({ label, value, to, highlight }: { label: string; value: string; to?: string; highlight?: boolean }) {
  const body = (
    <Card className={`h-full ${highlight ? 'bg-brand-yellow-300 ring-brand-yellow-500' : ''}`}>
      <p className="text-sm font-semibold text-neutral-600">{label}</p>
      <p className="mt-1 font-display text-3xl text-brand-green-800">{value}</p>
    </Card>
  )
  return to ? (
    <Link to={to} className="block">
      {body}
    </Link>
  ) : (
    body
  )
}

export default function SummaryPage() {
  const [days, setDays] = useState<number>(7)
  const [nonce, setNonce] = useState(0)
  const key = `${days}:${nonce}`
  const [result, setResult] = useState<{ key: string; data?: Data; error?: string } | null>(null)

  useEffect(() => {
    let cancelled = false
    load(days)
      .then((data) => !cancelled && setResult({ key, data }))
      .catch((e: Error) => !cancelled && setResult({ key, error: e.message }))
    return () => {
      cancelled = true
    }
  }, [days, key])

  const current = result?.key === key ? result : null
  const data = current?.data ?? null
  const error = current?.error ?? null
  const refresh = () => setNonce((n) => n + 1)

  const total = data?.feedbacks.length ?? 0
  const avg = total ? data!.feedbacks.reduce((s, f) => s + f.rating, 0) / total : 0

  const perAttendant = (data?.attendants ?? [])
    .map((a) => {
      const own = data!.feedbacks.filter((f) => f.attendant_id === a.id)
      return {
        attendant: a,
        count: own.length,
        avg: own.length ? own.reduce((s, f) => s + f.rating, 0) / own.length : 0,
      }
    })
    .filter((r) => r.attendant.active || r.count > 0)
    .sort((x, y) => y.count - x.count || y.avg - x.avg)

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <PageHeader title="Resumo" />
        <div className="flex rounded-lg bg-white p-1 ring-1 ring-black/10" role="group" aria-label="Período">
          {PERIODS.map((p) => (
            <button
              key={p.days}
              type="button"
              aria-pressed={days === p.days}
              onClick={() => setDays(p.days)}
              className={`rounded-md px-3 py-1.5 text-sm font-semibold ${days === p.days ? 'bg-brand-green-800 text-white' : 'text-neutral-700'}`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {error && <ErrorBox message={error} onRetry={refresh} />}
      {!data && !error && <p className="text-neutral-500">Carregando…</p>}

      {data?.privacyError && (
        <ErrorBox message="Não foi possível verificar os pedidos de privacidade. Confira em Contatos." onRetry={refresh} />
      )}

      {data && data.privacyPending > 0 && (
        <Link to="/admin/contatos" className="block rounded-2xl bg-red-50 p-4 font-semibold text-red-800 ring-1 ring-red-200">
          {data.privacyPending} {data.privacyPending === 1 ? 'pedido de privacidade aguardando' : 'pedidos de privacidade aguardando'}{' '}
          resposta (prazo de 15 dias) →
        </Link>
      )}

      {data && (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label={`Avaliações (${days} dias)`} value={String(total)} />
            <Stat label="Nota média" value={total ? avg.toFixed(1).replace('.', ',') : '—'} />
            <Stat label="Não lidas" value={String(data.unread)} to="/admin/feedbacks?lidas=nao" highlight={data.unread > 0} />
            <Stat label="Contatos novos" value={String(data.newContacts)} to="/admin/contatos" highlight={data.newContacts > 0} />
          </div>

          <Card>
            <h2 className="font-display text-lg uppercase text-brand-green-800">Por frentista</h2>
            {perAttendant.length === 0 ? (
              <p className="mt-3 text-neutral-600">Nenhum frentista cadastrado.</p>
            ) : (
              <ul className="mt-3 divide-y divide-neutral-100">
                {perAttendant.map(({ attendant, count, avg }) => (
                  <li key={attendant.id} className="flex items-center gap-3 py-3">
                    <AttendantAvatar name={attendant.display_name} photoPath={attendant.photo_path} className="size-11 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">
                        {attendant.display_name}
                        {!attendant.active && <span className="ml-2 text-xs font-normal text-neutral-500">(inativo)</span>}
                      </p>
                      <p className="text-sm text-neutral-600">
                        {count} {count === 1 ? 'avaliação' : 'avaliações'}
                      </p>
                    </div>
                    <div className="text-right">
                      {count ? (
                        <>
                          <p className="font-display text-xl text-brand-green-800">{avg.toFixed(1).replace('.', ',')}</p>
                          <Stars value={avg} className="size-3.5" />
                        </>
                      ) : (
                        <p className="text-sm text-neutral-400">sem notas</p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </>
      )}
    </main>
  )
}
