import type { CustomerRow } from './database.types'
import { toCsv } from './csv'
import type { VCardContact } from './vcard'

/** Prefixo para o dono achar e filtrar esses contatos na agenda do celular do posto. */
export const CONTACT_NAME_PREFIX = 'JB'

export type ExportableCustomer = Pick<
  CustomerRow,
  'id' | 'name' | 'phone_e164' | 'consent_at' | 'consent_text_version' | 'exported_at' | 'created_at'
>

export function contactDisplayName(name: string): string {
  return `${CONTACT_NAME_PREFIX} ${name.trim().replace(/\s+/g, ' ')}`
}

export function toVCardContacts(customers: ExportableCustomer[]): VCardContact[] {
  return customers.map((c) => ({ fullName: contactDisplayName(c.name), phones: [c.phone_e164] }))
}

const dateTime = (iso: string | null) =>
  iso
    ? new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Fortaleza' }).format(
        new Date(iso),
      )
    : ''

export function contactsToCsv(customers: ExportableCustomer[]): string {
  return toCsv(
    ['Nome na agenda', 'Telefone', 'Aceite em', 'Versão do aceite', 'Adicionado no WhatsApp em', 'Cadastrado em'],
    customers.map((c) => [
      contactDisplayName(c.name),
      c.phone_e164,
      dateTime(c.consent_at),
      c.consent_text_version,
      dateTime(c.exported_at),
      dateTime(c.created_at),
    ]),
  )
}

/** Nome de arquivo com a data, ex.: contatos-jb-2026-12-07.vcf */
export function exportFileName(ext: 'vcf' | 'csv', label = 'contatos-jb', now = new Date()): string {
  const d = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Fortaleza' }).format(now)
  return `${label}-${d}.${ext}`
}
