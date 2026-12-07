import { useEffect, useState } from 'react'
import type { CustomerRow, PrivacyRequestRow } from '../lib/database.types'
import { supabase } from '../lib/supabase'
import { PRIVACY_KINDS } from '../shared/privacy'
import { btnDanger, btnGhost, btnPrimary, formatDateTime, formatPhone } from './format'
import { Card, ErrorBox } from './ui'

const DEADLINE_DAYS = 15

type Item = PrivacyRequestRow & { customer: Pick<CustomerRow, 'id' | 'name' | 'opted_out_at' | 'exported_at'> | null }

async function fetchPending(): Promise<Item[]> {
  if (!supabase) throw new Error('Supabase não configurado.')
  const { data: requests, error } = await supabase
    .from('privacy_requests')
    .select('*')
    .eq('status', 'pending')
    .order('created_at')
  if (error) throw new Error('Não foi possível carregar os pedidos de privacidade.')
  if (requests.length === 0) return []
  const phones = [...new Set(requests.map((r) => r.phone_e164))]
  const { data: customers, error: cErr } = await supabase
    .from('customers')
    .select('id, name, phone_e164, opted_out_at, exported_at')
    .in('phone_e164', phones)
  if (cErr) throw new Error('Não foi possível conferir os clientes dos pedidos.')
  return requests.map((r) => ({ ...r, customer: customers.find((c) => c.phone_e164 === r.phone_e164) ?? null }))
}

const daysSince = (iso: string) => Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000)

/** Pedidos do titular pendentes (LGPD). Aparece no topo da tela de Contatos. */
export default function PrivacyRequestsPanel({ onCustomerChanged }: { onCustomerChanged: () => void }) {
  const [items, setItems] = useState<Item[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let cancelled = false
    fetchPending()
      .then((rows) => !cancelled && setItems(rows))
      .catch((e: Error) => !cancelled && setError(e.message))
    return () => {
      cancelled = true
    }
  }, [])

  async function resolve(item: Item, action: 'optout' | 'delete' | 'none') {
    if (!supabase) return
    const confirmText = {
      optout: `Tirar ${item.name} da lista do WhatsApp e concluir o pedido?${item.customer?.exported_at ? '\n\nDepois, apague o contato da agenda do celular do posto.' : ''}`,
      delete: `Excluir todos os dados de ${item.name} (contato e avaliações) e concluir o pedido? Não pode ser desfeito.${item.customer?.exported_at ? '\n\nDepois, apague o contato da agenda do celular do posto.' : ''}`,
      none: 'Concluir o pedido sem alterar dados (por exemplo, número sem cadastro)?',
    }[action]
    if (!window.confirm(confirmText)) return

    setBusy(true)
    setError(null)
    try {
      const now = new Date().toISOString()
      if (action === 'optout' && item.customer) {
        const { error } = await supabase.from('customers').update({ opted_out_at: now }).eq('id', item.customer.id)
        if (error) throw new Error('Não foi possível tirar o contato da lista.')
      }
      if (action === 'delete' && item.customer) {
        const { error } = await supabase.from('customers').delete().eq('id', item.customer.id)
        if (error) throw new Error('Não foi possível excluir os dados.')
      }
      const { error } = await supabase
        .from('privacy_requests')
        .update({ status: 'done', handled_at: now })
        .eq('id', item.id)
      if (error) throw new Error('Os dados foram alterados, mas o pedido não foi marcado como concluído.')
      setItems((prev) => (prev ?? []).filter((x) => x.id !== item.id))
      if (action !== 'none') onCustomerChanged()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Algo deu errado.')
    } finally {
      setBusy(false)
    }
  }

  if (error && !items) return <ErrorBox message={error} />
  if (!items || items.length === 0) return null

  return (
    <Card className="space-y-3 bg-red-50 ring-red-200">
      <div>
        <h2 className="font-display text-lg uppercase text-red-800">Pedidos de privacidade ({items.length})</h2>
        <p className="text-sm text-red-900">
          Confirme pelo WhatsApp que o pedido é mesmo do dono do número antes de excluir. Prazo de resposta: {DEADLINE_DAYS}{' '}
          dias.
        </p>
      </div>
      {error && <ErrorBox message={error} />}
      <ul className="space-y-2">
        {items.map((item) => {
          const days = daysSince(item.created_at)
          return (
            <li key={item.id} className="rounded-xl bg-white p-3 ring-1 ring-black/5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-semibold">
                  {PRIVACY_KINDS[item.kind]} · {item.name}
                </p>
                <p className={`text-sm font-semibold ${days >= DEADLINE_DAYS - 5 ? 'text-red-700' : 'text-neutral-500'}`}>
                  {formatDateTime(item.created_at)} · {days === 0 ? 'hoje' : `há ${days} ${days === 1 ? 'dia' : 'dias'}`}
                </p>
              </div>
              <p className="text-sm text-neutral-700">{formatPhone(item.phone_e164)}</p>
              {item.message && <p className="mt-1 text-sm italic text-neutral-700">“{item.message}”</p>}
              <p className="mt-1 text-xs text-neutral-500">
                {item.customer
                  ? `Cliente cadastrado como ${item.customer.name}${item.customer.opted_out_at ? ' (já saiu da lista)' : ''}.`
                  : 'Nenhum cliente com esse número.'}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {item.customer && !item.customer.opted_out_at && (
                  <button type="button" className={btnPrimary} disabled={busy} onClick={() => resolve(item, 'optout')}>
                    Tirar da lista e concluir
                  </button>
                )}
                {item.customer && (
                  <button type="button" className={btnDanger} disabled={busy} onClick={() => resolve(item, 'delete')}>
                    Excluir dados e concluir
                  </button>
                )}
                <button type="button" className={btnGhost} disabled={busy} onClick={() => resolve(item, 'none')}>
                  Concluir sem alterar
                </button>
              </div>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}
