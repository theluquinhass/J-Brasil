import { settings as defaults, type OpeningHours, type StationSettings, type Weekday } from '../data/settings'
import type { Json, SettingsRow } from './database.types'

// Validação manual (sem Zod) para não pesar o carregamento da página inicial.
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const isRange = (v: unknown): v is { open: string; close: string } =>
  isRecord(v) && typeof v.open === 'string' && typeof v.close === 'string' && TIME.test(v.open) && TIME.test(v.close)

/** Lê opening_hours do banco; formato inesperado vira "não informado" em vez de quebrar a página. */
export function parseOpeningHours(value: Json | null): OpeningHours {
  if (value === '24h') return '24h'
  if (!isRecord(value)) return null
  const out: Partial<Record<Weekday, { open: string; close: string }[]>> = {}
  for (const [k, v] of Object.entries(value)) {
    if (!/^[0-6]$/.test(k) || !Array.isArray(v) || !v.every(isRange)) return null
    if (v.length) out[Number(k) as Weekday] = v.map(({ open, close }) => ({ open, close }))
  }
  return out
}

const stringList = (value: Json, fallback: string[]) =>
  Array.isArray(value) && value.every((s) => typeof s === 'string')
    ? (value as string[]).map((s) => s.trim()).filter(Boolean)
    : fallback

export type LiveSettings = StationSettings & { addressText: string }

export function defaultLiveSettings(): LiveSettings {
  const a = defaults.address
  return { ...defaults, addressText: `${a.street}, ${a.district}, ${a.city}/${a.state}, CEP ${a.postalCode}` }
}

/** Junta a linha da tabela settings com os dados fixos (CNPJ, fuso, endereço estruturado). */
export function fromSettingsRow(row: SettingsRow): LiveSettings {
  const base = defaultLiveSettings()
  return {
    ...base,
    stationName: row.station_name.trim() || base.stationName,
    addressText: row.address.trim() || base.addressText,
    openingHours: parseOpeningHours(row.opening_hours),
    whatsappNumber: row.whatsapp_number,
    fuels: stringList(row.fuels, base.fuels),
    services: stringList(row.services, base.services),
    privacyEmail: row.privacy_email?.trim() || null,
    phones: stringList(row.phones ?? [], base.phones).filter((p) => /^\+[1-9]\d{7,14}$/.test(p)),
  }
}

/** Converte o horário do formulário para o JSON gravado em settings.opening_hours. */
export function openingHoursToJson(hours: OpeningHours): Json {
  if (hours === null || hours === '24h') return hours
  const out: Record<string, { open: string; close: string }[]> = {}
  for (const [k, v] of Object.entries(hours)) if (v && v.length) out[k] = v
  return out
}
