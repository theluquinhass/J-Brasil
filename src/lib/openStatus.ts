import type { OpeningHours, TimeRange, Weekday } from '../data/settings'

export type OpenStatus =
  | { kind: 'unknown' }
  | { kind: 'always' }
  | { kind: 'open'; closesAt: string }
  | { kind: 'closed'; opensAt: string | null; opensDay: Weekday | null }

const WEEKDAYS: Record<string, Weekday> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }

/** Dia da semana e minuto do dia (0–1439) no fuso informado. */
export function localTime(now: Date, timeZone: string): { day: Weekday; minute: number } {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now)
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? ''
  return { day: WEEKDAYS[get('weekday')], minute: Number(get('hour')) * 60 + Number(get('minute')) }
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

const prevDay = (d: Weekday) => ((d + 6) % 7) as Weekday
const nextDay = (d: Weekday, n = 1) => ((d + n) % 7) as Weekday

export function getOpenStatus(hours: OpeningHours, now: Date, timeZone: string): OpenStatus {
  if (hours === null) return { kind: 'unknown' }
  if (hours === '24h') return { kind: 'always' }

  const { day, minute } = localTime(now, timeZone)
  const ranges = (d: Weekday): TimeRange[] => hours[d] ?? []

  // Faixas de hoje.
  for (const r of ranges(day)) {
    const open = toMinutes(r.open)
    const close = toMinutes(r.close)
    const crossesMidnight = close <= open
    if (minute >= open && (crossesMidnight || minute < close)) {
      return { kind: 'open', closesAt: r.close }
    }
  }
  // Faixas de ontem que atravessam a meia-noite.
  for (const r of ranges(prevDay(day))) {
    const open = toMinutes(r.open)
    const close = toMinutes(r.close)
    if (close <= open && minute < close) return { kind: 'open', closesAt: r.close }
  }

  // Fechado: procura a próxima abertura, começando por hoje.
  const laterToday = ranges(day)
    .filter((r) => toMinutes(r.open) > minute)
    .sort((a, b) => toMinutes(a.open) - toMinutes(b.open))[0]
  if (laterToday) return { kind: 'closed', opensAt: laterToday.open, opensDay: day }
  for (let i = 1; i <= 7; i++) {
    const d = nextDay(day, i)
    const first = [...ranges(d)].sort((a, b) => toMinutes(a.open) - toMinutes(b.open))[0]
    if (first) return { kind: 'closed', opensAt: first.open, opensDay: d }
  }
  return { kind: 'closed', opensAt: null, opensDay: null }
}

const DAY_NAMES = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']

/** Texto curto para o aviso do topo. `null` quando não há horário cadastrado. */
export function describeStatus(status: OpenStatus, today: Weekday): string | null {
  switch (status.kind) {
    case 'unknown':
      return null
    case 'always':
      return 'Aberto 24 horas'
    case 'open':
      return `Aberto agora · fecha às ${status.closesAt}`
    case 'closed':
      if (!status.opensAt || status.opensDay === null) return 'Fechado agora'
      if (status.opensDay === today) return `Fechado agora · abre às ${status.opensAt}`
      if (status.opensDay === nextDay(today)) return `Fechado agora · abre amanhã às ${status.opensAt}`
      return `Fechado agora · abre ${DAY_NAMES[status.opensDay]} às ${status.opensAt}`
  }
}
