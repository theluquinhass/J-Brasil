import { useEffect, useState, type FormEvent } from 'react'
import type { OpeningHours, Weekday } from '../data/settings'
import { useReloadSettings } from '../lib/settings-context'
import { fromSettingsRow, openingHoursToJson } from '../lib/stationSettings'
import { supabase } from '../lib/supabase'
import { formatBrPhoneInput, normalizeBrMobile, normalizeBrPhone } from '../shared/feedback'
import { formatBrPhone } from '../shared/phone'
import { btnGhost, btnPrimary, inputClass } from './format'
import { Card, ErrorBox, PageHeader } from './ui'

const DAYS: { day: Weekday; label: string }[] = [
  { day: 1, label: 'Segunda' },
  { day: 2, label: 'Terça' },
  { day: 3, label: 'Quarta' },
  { day: 4, label: 'Quinta' },
  { day: 5, label: 'Sexta' },
  { day: 6, label: 'Sábado' },
  { day: 0, label: 'Domingo' },
]

type DayForm = { open: boolean; from: string; to: string }
type HoursMode = 'none' | '24h' | 'week'
type Form = {
  stationName: string
  address: string
  whatsapp: string
  hoursMode: HoursMode
  week: Record<Weekday, DayForm>
  fuels: string
  services: string
  privacyEmail: string
  phones: string
}

const emptyWeek = (): Record<Weekday, DayForm> =>
  Object.fromEntries(DAYS.map(({ day }) => [day, { open: false, from: '06:00', to: '22:00' }])) as Record<Weekday, DayForm>

function toForm(row: Parameters<typeof fromSettingsRow>[0]): Form {
  const s = fromSettingsRow(row)
  const week = emptyWeek()
  let hoursMode: HoursMode = 'none'
  if (s.openingHours === '24h') hoursMode = '24h'
  else if (s.openingHours) {
    hoursMode = 'week'
    for (const [k, ranges] of Object.entries(s.openingHours)) {
      const first = ranges?.[0]
      if (first) week[Number(k) as Weekday] = { open: true, from: first.open, to: first.close }
    }
  }
  const digits = s.whatsappNumber ?? ''
  return {
    stationName: s.stationName,
    address: s.addressText,
    whatsapp: digits ? formatBrPhoneInput(digits) : '',
    hoursMode,
    week,
    fuels: s.fuels.join('\n'),
    services: s.services.join('\n'),
    privacyEmail: s.privacyEmail ?? '',
    phones: s.phones.map(formatBrPhone).join('\n'),
  }
}

function toOpeningHours(form: Form): OpeningHours {
  if (form.hoursMode === 'none') return null
  if (form.hoursMode === '24h') return '24h'
  const out: Partial<Record<Weekday, { open: string; close: string }[]>> = {}
  for (const { day } of DAYS) {
    const d = form.week[day]
    if (d.open) out[day] = [{ open: d.from, close: d.to }]
  }
  return out
}

const lines = (text: string) => text.split('\n').map((l) => l.trim()).filter(Boolean)

export default function SettingsPage() {
  const reloadPublic = useReloadSettings()
  const [form, setForm] = useState<Form | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  useEffect(() => {
    supabase
      ?.from('settings')
      .select('*')
      .eq('id', 1)
      .single()
      .then(({ data, error }) => {
        if (error || !data) setLoadError('Não foi possível carregar as configurações.')
        else setForm(toForm(data))
      })
  }, [])

  function update(patch: Partial<Form>) {
    setForm((f) => (f ? { ...f, ...patch } : f))
    setSaved(false)
  }

  function updateDay(day: Weekday, patch: Partial<DayForm>) {
    setForm((f) => (f ? { ...f, week: { ...f.week, [day]: { ...f.week[day], ...patch } } } : f))
    setSaved(false)
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!form || !supabase) return
    const errs: Record<string, string> = {}
    if (!form.stationName.trim()) errs.stationName = 'Informe o nome.'
    if (!form.address.trim()) errs.address = 'Informe o endereço.'
    const whatsappE164 = form.whatsapp.trim() ? normalizeBrMobile(form.whatsapp) : null
    if (form.whatsapp.trim() && !whatsappE164) errs.whatsapp = 'Informe um celular válido com DDD.'
    const phoneLines = lines(form.phones)
    const phonesE164 = phoneLines.map(normalizeBrPhone)
    if (phonesE164.some((p) => p === null)) errs.phones = 'Confira os telefones: um por linha, com DDD.'
    if (phoneLines.length > 4) errs.phones = 'Informe no máximo 4 telefones.'
    const email = form.privacyEmail.trim()
    if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) errs.privacyEmail = 'Informe um e-mail válido.'
    if (form.hoursMode === 'week' && !DAYS.some(({ day }) => form.week[day].open))
      errs.hours = 'Marque pelo menos um dia aberto, ou escolha “Não mostrar”.'
    setErrors(errs)
    if (Object.keys(errs).length) return

    setSaving(true)
    setSaveError(null)
    const { error } = await supabase
      .from('settings')
      .update({
        station_name: form.stationName.trim(),
        address: form.address.trim(),
        whatsapp_number: whatsappE164 ? whatsappE164.slice(1) : null,
        opening_hours: openingHoursToJson(toOpeningHours(form)),
        fuels: lines(form.fuels),
        services: lines(form.services),
        privacy_email: form.privacyEmail.trim() || null,
        phones: phonesE164 as string[],
      })
      .eq('id', 1)
    setSaving(false)
    if (error) {
      setSaveError('Não foi possível salvar. Tente de novo.')
      return
    }
    setSaved(true)
    reloadPublic()
  }

  if (loadError) return <main className="mx-auto max-w-4xl px-4 py-6"><ErrorBox message={loadError} /></main>
  if (!form) return <main className="mx-auto max-w-4xl px-4 py-6 text-neutral-500">Carregando…</main>

  const fieldError = (k: string) => errors[k] && <span className="mt-1 block text-sm font-semibold text-red-700">{errors[k]}</span>

  return (
    <main className="mx-auto max-w-4xl space-y-5 px-4 py-6">
      <PageHeader title="Configurações">Dados mostrados na página inicial do site.</PageHeader>

      <form onSubmit={onSubmit} className="space-y-5">
        <Card className="space-y-4">
          <label className="block text-sm font-semibold">
            Nome do posto
            <input className={`mt-1 ${inputClass}`} value={form.stationName} maxLength={80} onChange={(e) => update({ stationName: e.target.value })} />
            {fieldError('stationName')}
          </label>
          <label className="block text-sm font-semibold">
            Endereço
            <input className={`mt-1 ${inputClass}`} value={form.address} maxLength={200} onChange={(e) => update({ address: e.target.value })} />
            <span className="mt-1 block text-xs font-normal text-neutral-500">Também é o destino do botão “Como chegar”.</span>
            {fieldError('address')}
          </label>
          <label className="block text-sm font-semibold">
            WhatsApp do posto
            <input
              className={`mt-1 ${inputClass}`}
              value={form.whatsapp}
              inputMode="tel"
              placeholder="(84) 9XXXX-XXXX"
              onChange={(e) => update({ whatsapp: formatBrPhoneInput(e.target.value) })}
            />
            <span className="mt-1 block text-xs font-normal text-neutral-500">
              Número do celular com WhatsApp Business. Vazio esconde o botão de WhatsApp e o cartão de contato.
            </span>
            {fieldError('whatsapp')}
          </label>
          <label className="block text-sm font-semibold">
            Outros números do posto (um por linha)
            <textarea
              className={`mt-1 ${inputClass}`}
              rows={2}
              value={form.phones}
              placeholder="(84) 99622-0471"
              onChange={(e) => update({ phones: e.target.value })}
            />
            <span className="mt-1 block text-xs font-normal text-neutral-500">Aparecem no site e abrem direto a conversa no WhatsApp.</span>
            {fieldError('phones')}
          </label>
          <label className="block text-sm font-semibold">
            E-mail para assuntos de privacidade (LGPD)
            <input
              type="email"
              className={`mt-1 ${inputClass}`}
              value={form.privacyEmail}
              maxLength={120}
              onChange={(e) => update({ privacyEmail: e.target.value })}
            />
            <span className="mt-1 block text-xs font-normal text-neutral-500">
              Aparece na política de privacidade como canal do titular (exigido mesmo de microempresas).
            </span>
            {fieldError('privacyEmail')}
          </label>
        </Card>

        <Card className="space-y-3">
          <h2 className="font-display text-lg uppercase text-brand-green-800">Horário</h2>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Tipo de horário">
            {(
              [
                ['none', 'Não mostrar'],
                ['24h', 'Aberto 24 horas'],
                ['week', 'Por dia da semana'],
              ] as const
            ).map(([mode, label]) => (
              <label
                key={mode}
                className={`cursor-pointer rounded-lg px-3 py-2 text-sm font-semibold ring-1 ${
                  form.hoursMode === mode ? 'bg-brand-green-800 text-white ring-brand-green-800' : 'bg-white ring-neutral-300'
                }`}
              >
                <input type="radio" name="hoursMode" className="sr-only" checked={form.hoursMode === mode} onChange={() => update({ hoursMode: mode })} />
                {label}
              </label>
            ))}
          </div>

          {form.hoursMode === 'week' && (
            <div className="space-y-2">
              {DAYS.map(({ day, label }) => {
                const d = form.week[day]
                return (
                  <div key={day} className="flex flex-wrap items-center gap-2">
                    <label className="flex w-32 items-center gap-2 text-sm font-semibold">
                      <input type="checkbox" className="size-5 accent-brand-green-700" checked={d.open} onChange={(e) => updateDay(day, { open: e.target.checked })} />
                      {label}
                    </label>
                    {d.open ? (
                      <>
                        <input type="time" aria-label={`${label}: abre`} className={`${inputClass} w-28`} value={d.from} onChange={(e) => updateDay(day, { from: e.target.value })} required />
                        <span className="text-sm text-neutral-500">às</span>
                        <input type="time" aria-label={`${label}: fecha`} className={`${inputClass} w-28`} value={d.to} onChange={(e) => updateDay(day, { to: e.target.value })} required />
                      </>
                    ) : (
                      <span className="text-sm text-neutral-500">Fechado</span>
                    )}
                  </div>
                )
              })}
              <button
                type="button"
                className={btnGhost}
                onClick={() => {
                  const monday = form.week[1]
                  update({ week: Object.fromEntries(DAYS.map(({ day }) => [day, { ...monday }])) as Form['week'] })
                }}
              >
                Copiar segunda para todos os dias
              </button>
              <p className="text-xs text-neutral-500">Fechamento antes da abertura (ex.: 18:00 às 02:00) conta como virada da noite.</p>
            </div>
          )}
          {fieldError('hours')}
        </Card>

        <Card className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-semibold">
            Combustíveis (um por linha)
            <textarea className={`mt-1 ${inputClass}`} rows={5} value={form.fuels} onChange={(e) => update({ fuels: e.target.value })} />
          </label>
          <label className="block text-sm font-semibold">
            Serviços (um por linha)
            <textarea className={`mt-1 ${inputClass}`} rows={5} value={form.services} onChange={(e) => update({ services: e.target.value })} />
          </label>
        </Card>

        {saveError && <ErrorBox message={saveError} />}
        <div className="flex items-center gap-3">
          <button type="submit" className={`${btnPrimary} px-6 py-3`} disabled={saving}>
            {saving ? 'Salvando…' : 'Salvar'}
          </button>
          {saved && <span className="text-sm font-semibold text-brand-green-700">Salvo. O site já mostra os dados novos.</span>}
        </div>
      </form>
    </main>
  )
}
