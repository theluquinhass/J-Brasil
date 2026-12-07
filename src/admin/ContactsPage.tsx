import { useEffect, useState } from 'react'
import { contactsToCsv, exportFileName, toVCardContacts, type ExportableCustomer } from '../lib/contactsExport'
import type { CustomerRow } from '../lib/database.types'
import { supabase } from '../lib/supabase'
import { buildVCards, downloadTextFile } from '../lib/vcard'
import { btnDanger, btnGhost, btnPrimary, formatDateTime, formatPhone } from './format'
import PrivacyRequestsPanel from './PrivacyRequestsPanel'
import { Card, ErrorBox, PageHeader } from './ui'

type Tab = 'novos' | 'adicionados' | 'sairam'
type Pending = { ids: string[]; count: number }

const TABS: { id: Tab; label: string }[] = [
  { id: 'novos', label: 'Novos' },
  { id: 'adicionados', label: 'Já adicionados' },
  { id: 'sairam', label: 'Saíram' },
]

async function fetchContacts(): Promise<CustomerRow[]> {
  if (!supabase) throw new Error('Supabase não configurado.')
  const { data, error } = await supabase
    .from('customers')
    .select('*')
    .eq('marketing_consent', true)
    .order('consent_at', { ascending: false })
  if (error) throw new Error('Não foi possível carregar os contatos.')
  return data
}

export default function ContactsPage() {
  const [nonce, setNonce] = useState(0)
  const [loaded, setLoaded] = useState<{ nonce: number; rows?: CustomerRow[]; error?: string } | null>(null)
  const [rows, setRows] = useState<CustomerRow[] | null>(null)
  const [tab, setTab] = useState<Tab>('novos')
  const [pending, setPending] = useState<Pending | null>(null)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    fetchContacts()
      .then((data) => {
        if (cancelled) return
        setLoaded({ nonce, rows: data })
        setRows(data)
      })
      .catch((e: Error) => !cancelled && setLoaded({ nonce, error: e.message }))
    return () => {
      cancelled = true
    }
  }, [nonce])

  const loadError = loaded?.nonce === nonce ? loaded.error : undefined
  const all = rows ?? []
  const groups: Record<Tab, CustomerRow[]> = {
    novos: all.filter((c) => !c.opted_out_at && !c.exported_at),
    adicionados: all.filter((c) => !c.opted_out_at && c.exported_at),
    sairam: all.filter((c) => c.opted_out_at),
  }
  const active = [...groups.novos, ...groups.adicionados]
  const visible = groups[tab]

  function exportNew(kind: 'vcf' | 'csv') {
    const list: ExportableCustomer[] = groups.novos
    if (list.length === 0) return
    if (kind === 'vcf') {
      downloadTextFile(exportFileName('vcf'), buildVCards(toVCardContacts(list)), 'text/vcard;charset=utf-8')
    } else {
      downloadTextFile(exportFileName('csv'), contactsToCsv(list), 'text/csv;charset=utf-8')
    }
    setPending({ ids: list.map((c) => c.id), count: list.length })
  }

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setActionError(null)
    try {
      await action()
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'Algo deu errado.')
    } finally {
      setBusy(false)
    }
  }

  const confirmAdded = () =>
    run(async () => {
      if (!supabase || !pending) return
      const now = new Date().toISOString()
      const { error } = await supabase.from('customers').update({ exported_at: now }).in('id', pending.ids)
      if (error) throw new Error('Não foi possível marcar os contatos.')
      setRows((prev) => (prev ?? []).map((c) => (pending.ids.includes(c.id) ? { ...c, exported_at: now } : c)))
      setPending(null)
    })

  const optOut = (c: CustomerRow) => {
    const extra = c.exported_at ? '\n\nDepois, apague o contato da agenda do celular do posto.' : ''
    if (!window.confirm(`${c.name} saiu da lista do WhatsApp?${extra}`)) return
    run(async () => {
      if (!supabase) return
      const now = new Date().toISOString()
      const { error } = await supabase.from('customers').update({ opted_out_at: now }).eq('id', c.id)
      if (error) throw new Error('Não foi possível salvar.')
      setRows((prev) => (prev ?? []).map((x) => (x.id === c.id ? { ...x, opted_out_at: now } : x)))
    })
  }

  const remove = (c: CustomerRow) => {
    if (
      !window.confirm(
        `Excluir todos os dados de ${c.name}?\n\nApaga o contato e as avaliações dele. Use quando o cliente pedir a exclusão. Não pode ser desfeito.`,
      )
    )
      return
    run(async () => {
      if (!supabase) return
      const { error } = await supabase.from('customers').delete().eq('id', c.id)
      if (error) throw new Error('Não foi possível excluir.')
      setRows((prev) => (prev ?? []).filter((x) => x.id !== c.id))
    })
  }

  return (
    <main className="mx-auto max-w-4xl space-y-5 px-4 py-6">
      <PageHeader title="Contatos">
        Clientes que aceitaram receber os stories no WhatsApp. Exporte os novos, abra o arquivo no celular do posto e
        confirme aqui.
      </PageHeader>

      <PrivacyRequestsPanel onCustomerChanged={() => setNonce((n) => n + 1)} />

      {loadError && <ErrorBox message={loadError} onRetry={() => setNonce((n) => n + 1)} />}
      {actionError && <ErrorBox message={actionError} />}
      {rows === null && !loadError && <p className="text-neutral-500">Carregando…</p>}

      {rows && (
        <>
          <Card className="space-y-3">
            <p className="font-semibold">
              {groups.novos.length === 0
                ? 'Nenhum contato novo para adicionar.'
                : `${groups.novos.length} ${groups.novos.length === 1 ? 'contato novo' : 'contatos novos'} para adicionar no WhatsApp do posto.`}
            </p>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={btnPrimary} disabled={groups.novos.length === 0 || busy} onClick={() => exportNew('vcf')}>
                Exportar novos (.vcf)
              </button>
              <button type="button" className={btnGhost} disabled={groups.novos.length === 0 || busy} onClick={() => exportNew('csv')}>
                Exportar novos (.csv)
              </button>
              <button
                type="button"
                className={btnGhost}
                disabled={active.length === 0}
                onClick={() => downloadTextFile(exportFileName('csv', 'copia-contatos-jb'), contactsToCsv(active), 'text/csv;charset=utf-8')}
              >
                Baixar cópia de todos (.csv)
              </button>
            </div>
            <p className="text-xs text-neutral-500">
              Os nomes saem com o prefixo “JB” (ex.: JB Maria Silva) para achar fácil na agenda. A cópia de todos serve de
              backup semanal.
            </p>
          </Card>

          {pending && (
            <Card className="space-y-3 bg-brand-yellow-300 ring-brand-yellow-500">
              <p className="font-semibold text-brand-green-900">
                Abriu o arquivo no celular do posto e os {pending.count} {pending.count === 1 ? 'contato entrou' : 'contatos entraram'} na
                agenda?
              </p>
              <div className="flex flex-wrap gap-2">
                <button type="button" className={btnPrimary} disabled={busy} onClick={confirmAdded}>
                  Sim, marcar como adicionados
                </button>
                <button type="button" className={btnGhost} disabled={busy} onClick={() => setPending(null)}>
                  Ainda não
                </button>
              </div>
            </Card>
          )}

          <div className="flex gap-1 overflow-x-auto rounded-lg bg-white p-1 ring-1 ring-black/10" role="tablist">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={`flex-1 whitespace-nowrap rounded-md px-3 py-2 text-sm font-semibold ${
                  tab === t.id ? 'bg-brand-green-800 text-white' : 'text-neutral-700'
                }`}
              >
                {t.label} ({groups[t.id].length})
              </button>
            ))}
          </div>

          {visible.length === 0 ? (
            <p className="text-neutral-600">Nenhum contato aqui.</p>
          ) : (
            <ul className="space-y-2">
              {visible.map((c) => (
                <li key={c.id}>
                  <Card className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold">{c.name}</p>
                      <p className="text-sm text-neutral-600">{formatPhone(c.phone_e164)}</p>
                      <p className="text-xs text-neutral-500">
                        Aceite em {formatDateTime(c.consent_at)}
                        {c.exported_at && ` · adicionado em ${formatDateTime(c.exported_at)}`}
                        {c.opted_out_at && ` · saiu em ${formatDateTime(c.opted_out_at)}`}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {!c.opted_out_at && (
                        <button type="button" className={btnGhost} disabled={busy} onClick={() => optOut(c)}>
                          Saiu da lista
                        </button>
                      )}
                      <button type="button" className={btnDanger} disabled={busy} onClick={() => remove(c)}>
                        Excluir dados
                      </button>
                    </div>
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </main>
  )
}
