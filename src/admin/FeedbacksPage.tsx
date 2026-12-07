import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import type { AttendantRow } from '../lib/database.types'
import { supabase } from '../lib/supabase'
import { btnGhost, daysAgoIso, formatDateTime, formatPhone, inputClass } from './format'
import { Card, ErrorBox, PageHeader, Stars } from './ui'

const PAGE_SIZE = 30

type FeedbackItem = {
  id: string
  rating: number
  message: string | null
  is_read: boolean
  created_at: string
  attendant_id: string
  customer: { name: string; phone_e164: string } | null
}

type Filters = { attendant: string; rating: string; days: string; unreadOnly: boolean }

async function fetchPage(filters: Filters, offset: number): Promise<FeedbackItem[]> {
  if (!supabase) throw new Error('Supabase não configurado.')
  let q = supabase
    .from('feedbacks')
    .select('id, rating, message, is_read, created_at, attendant_id, customer:customers(name, phone_e164)')
    .order('created_at', { ascending: false })
    .range(offset, offset + PAGE_SIZE - 1)
  if (filters.attendant) q = q.eq('attendant_id', filters.attendant)
  if (filters.rating) q = q.eq('rating', Number(filters.rating))
  if (filters.days) q = q.gte('created_at', daysAgoIso(Number(filters.days)))
  if (filters.unreadOnly) q = q.eq('is_read', false)
  const { data, error } = await q
  if (error) throw new Error('Não foi possível carregar os feedbacks.')
  return data as FeedbackItem[]
}

export default function FeedbacksPage() {
  const [params, setParams] = useSearchParams()
  const filters: Filters = {
    attendant: params.get('frentista') ?? '',
    rating: params.get('nota') ?? '',
    days: params.get('dias') ?? '30',
    unreadOnly: params.get('lidas') === 'nao',
  }
  const filterKey = JSON.stringify(filters)

  const [attendants, setAttendants] = useState<AttendantRow[]>([])
  const [nonce, setNonce] = useState(0)
  const key = `${filterKey}:${nonce}`
  const [page, setPage] = useState<{ key: string; items: FeedbackItem[]; hasMore: boolean } | null>(null)
  const [loadError, setLoadError] = useState<{ key: string; message: string } | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const items = page?.key === key ? page.items : null
  const hasMore = page?.key === key && page.hasMore
  const error = (loadError?.key === key ? loadError.message : null) ?? actionError
  const setItems = (update: (prev: FeedbackItem[]) => FeedbackItem[]) =>
    setPage((p) => (p ? { ...p, items: update(p.items) } : p))

  useEffect(() => {
    supabase
      ?.from('attendants')
      .select('*')
      .order('display_name')
      .then(({ data }) => setAttendants(data ?? []))
  }, [])

  useEffect(() => {
    let cancelled = false
    fetchPage(JSON.parse(filterKey) as Filters, 0)
      .then((rows) => !cancelled && setPage({ key, items: rows, hasMore: rows.length === PAGE_SIZE }))
      .catch((e: Error) => !cancelled && setLoadError({ key, message: e.message }))
    return () => {
      cancelled = true
    }
  }, [filterKey, key])

  const reload = () => {
    setActionError(null)
    setNonce((n) => n + 1)
  }

  function setFilter(key: string, value: string) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }

  async function loadMore() {
    if (!items) return
    setBusy(true)
    try {
      const rows = await fetchPage(filters, items.length)
      setPage((p) => (p ? { ...p, items: [...p.items, ...rows], hasMore: rows.length === PAGE_SIZE } : p))
    } catch (e) {
      setActionError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function setRead(ids: string[], isRead: boolean) {
    if (!supabase || ids.length === 0) return
    const { error } = await supabase.from('feedbacks').update({ is_read: isRead }).in('id', ids)
    if (error) {
      setActionError('Não foi possível salvar.')
      return
    }
    setActionError(null)
    setItems((prev) =>
      prev
        .map((f) => (ids.includes(f.id) ? { ...f, is_read: isRead } : f))
        .filter((f) => !(filters.unreadOnly && f.is_read)),
    )
  }

  const nameOf = (id: string) => attendants.find((a) => a.id === id)?.display_name ?? '—'
  const unreadVisible = (items ?? []).filter((f) => !f.is_read).map((f) => f.id)

  return (
    <main className="mx-auto max-w-4xl space-y-5 px-4 py-6">
      <PageHeader title="Feedbacks">Uso interno: nenhuma nota ou comentário aparece no site.</PageHeader>

      <Card className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <label className="block text-sm font-semibold">
          Frentista
          <select className={`mt-1 ${inputClass}`} value={filters.attendant} onChange={(e) => setFilter('frentista', e.target.value)}>
            <option value="">Todos</option>
            {attendants.map((a) => (
              <option key={a.id} value={a.id}>
                {a.display_name}
                {a.active ? '' : ' (inativo)'}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-semibold">
          Nota
          <select className={`mt-1 ${inputClass}`} value={filters.rating} onChange={(e) => setFilter('nota', e.target.value)}>
            <option value="">Todas</option>
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>
                {n} {n === 1 ? 'estrela' : 'estrelas'}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-semibold">
          Período
          <select className={`mt-1 ${inputClass}`} value={filters.days} onChange={(e) => setFilter('dias', e.target.value)}>
            <option value="7">7 dias</option>
            <option value="30">30 dias</option>
            <option value="90">90 dias</option>
            <option value="">Tudo</option>
          </select>
        </label>
        <label className="flex items-end gap-2 pb-2.5 text-sm font-semibold">
          <input
            type="checkbox"
            className="size-5 accent-brand-green-700"
            checked={filters.unreadOnly}
            onChange={(e) => setFilter('lidas', e.target.checked ? 'nao' : '')}
          />
          Só não lidas
        </label>
      </Card>

      {error && <ErrorBox message={error} onRetry={reload} />}
      {items === null && !error && <p className="text-neutral-500">Carregando…</p>}
      {items?.length === 0 && <p className="text-neutral-600">Nenhum feedback com esses filtros.</p>}

      {unreadVisible.length > 0 && (
        <div className="flex justify-end">
          <button type="button" className={btnGhost} onClick={() => setRead(unreadVisible, true)}>
            Marcar {unreadVisible.length} como lidos
          </button>
        </div>
      )}

      {items && items.length > 0 && (
        <ul className="space-y-3">
          {items.map((f) => (
            <li key={f.id}>
              <Card className={f.is_read ? '' : 'border-l-4 border-brand-yellow-400'}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Stars value={f.rating} />
                    <span className="font-semibold">{nameOf(f.attendant_id)}</span>
                  </div>
                  <span className="text-sm text-neutral-500">{formatDateTime(f.created_at)}</span>
                </div>
                {f.message ? (
                  <p className="mt-2 whitespace-pre-line text-neutral-800">{f.message}</p>
                ) : (
                  <p className="mt-2 text-sm italic text-neutral-400">Sem comentário</p>
                )}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="text-neutral-600">
                    {f.customer ? `${f.customer.name} · ${formatPhone(f.customer.phone_e164)}` : 'Cliente removido'}
                  </span>
                  <button type="button" className={btnGhost} onClick={() => setRead([f.id], !f.is_read)}>
                    {f.is_read ? 'Marcar como não lido' : 'Marcar como lido'}
                  </button>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}

      {hasMore && (
        <button type="button" className={`${btnGhost} w-full`} disabled={busy} onClick={loadMore}>
          {busy ? 'Carregando…' : 'Carregar mais'}
        </button>
      )}
    </main>
  )
}
