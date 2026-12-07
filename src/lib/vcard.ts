// Geração de vCard 3.0 (formato aceito pela agenda do Android e do iPhone).

export type VCardContact = {
  fullName: string
  /** Telefones em E.164, ex.: +5584991234567. */
  phones: string[]
  org?: string
  address?: { street: string; city: string; region: string; postalCode: string; country: string }
  url?: string
  note?: string
}

/** Escapa texto conforme RFC 2426/6350 (\, vírgula, ponto e vírgula e quebras de linha). */
export function escapeVCardText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;')
}

export function buildVCard(c: VCardContact): string {
  const e = escapeVCardText
  const lines = ['BEGIN:VCARD', 'VERSION:3.0', `FN:${e(c.fullName)}`, `N:;${e(c.fullName)};;;`]
  if (c.org) lines.push(`ORG:${e(c.org)}`)
  for (const phone of c.phones) lines.push(`TEL;TYPE=CELL:${phone}`)
  if (c.address) {
    const a = c.address
    lines.push(`ADR;TYPE=WORK:;;${e(a.street)};${e(a.city)};${e(a.region)};${e(a.postalCode)};${e(a.country)}`)
  }
  if (c.url) lines.push(`URL:${c.url}`)
  if (c.note) lines.push(`NOTE:${e(c.note)}`)
  lines.push('END:VCARD')
  return lines.join('\r\n') + '\r\n'
}

export function buildVCards(contacts: VCardContact[]): string {
  return contacts.map(buildVCard).join('')
}

/** Baixa um arquivo gerado no navegador. */
export function downloadTextFile(filename: string, content: string, mimeType: string) {
  const url = URL.createObjectURL(new Blob([content], { type: mimeType }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
