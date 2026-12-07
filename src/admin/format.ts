export const inputClass =
  'w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 focus:border-brand-green-600 focus:outline-none focus:ring-2 focus:ring-brand-green-600/30'
const btn = 'inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold disabled:opacity-50'
export const btnPrimary = `${btn} bg-brand-green-800 text-white hover:bg-brand-green-900`
export const btnGhost = `${btn} border border-neutral-300 bg-white text-neutral-800 hover:bg-neutral-100`
export const btnDanger = `${btn} text-red-700 hover:bg-red-50`

const TZ = 'America/Fortaleza'

export function formatDateTime(iso: string | null): string {
  if (!iso) return '—'
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: TZ }).format(new Date(iso))
}

export function formatPhone(e164: string): string {
  const m = /^\+55(\d{2})(\d{5})(\d{4})$/.exec(e164)
  return m ? `(${m[1]}) ${m[2]}-${m[3]}` : e164
}

export function daysAgoIso(days: number): string {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString()
}

export function errorMessage(e: unknown): string {
  return e instanceof Error ? e.message : 'Algo deu errado.'
}

export const PERIODS = [
  { days: 7, label: '7 dias' },
  { days: 30, label: '30 dias' },
  { days: 90, label: '90 dias' },
] as const
