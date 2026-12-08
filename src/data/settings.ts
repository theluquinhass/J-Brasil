// Valores padrão do posto. Desde a Fase 4 o site lê a tabela `settings` (editada no painel);
// estes valores valem enquanto ela carrega ou se o Supabase estiver fora do ar.
// O formato espelha as colunas da tabela: station_name, address, opening_hours, whatsapp_number,
// fuels e services. Tudo aqui precisa ser confirmado pelo dono (ver "Decisões em aberto" no PLANO.md).

/** Dia da semana: 0 = domingo … 6 = sábado. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6

/** Faixa de horário "HH:MM". Se `close` <= `open`, a faixa atravessa a meia-noite. */
export type TimeRange = { open: string; close: string }

/**
 * - `"24h"`: aberto o tempo todo.
 * - objeto: faixas por dia da semana; dia ausente = fechado.
 * - `null`: horário ainda não informado; o site não mostra aviso de aberto/fechado.
 */
export type OpeningHours = '24h' | Partial<Record<Weekday, TimeRange[]>> | null

export type StationSettings = {
  stationName: string
  legalName: string
  cnpj: string
  address: {
    street: string
    district: string
    city: string
    state: string
    postalCode: string
  }
  /** Fuso horário do posto, usado no aviso de aberto/fechado. */
  timeZone: string
  openingHours: OpeningHours
  /** Somente dígitos com DDI, ex.: "5584999999999". `null` esconde o botão de WhatsApp. */
  whatsappNumber: string | null
  /** Outros números do posto, em E.164 (ex.: "+5584996220471"). No site, todos abrem o WhatsApp. */
  phones: string[]
  fuels: string[]
  services: string[]
  /** E-mail do canal de privacidade (LGPD). `null` = ainda não informado. */
  privacyEmail: string | null
}

export const settings: StationSettings = {
  stationName: 'Posto J Brasil',
  legalName: 'J. E. Dantas Filho',
  cnpj: '28.649.771/0001-23',
  address: {
    street: 'Rua Inácio Soares Barbosa, 1140',
    district: 'Cruz do Monte',
    city: 'Parelhas',
    state: 'RN',
    postalCode: '59360-000',
  },
  // Parelhas/RN segue o horário de Brasília sem horário de verão (UTC−3).
  timeZone: 'America/Fortaleza',
  // PENDENTE: horário de funcionamento não informado.
  openingHours: null,
  // WhatsApp do posto (número da placa/logo).
  whatsappNumber: '5584996220471',
  // Telefones da placa/logo do posto.
  phones: ['+5584996220471'],
  // Fonte: projeto de identidade visual (Petrol Group). Confirmar etanol e aditivados.
  fuels: ['Gasolina', 'Diesel S500', 'Diesel S10'],
  // Fonte: atividades do CNPJ. Confirmar o que existe de fato.
  services: ['Loja de conveniência', 'Lubrificantes', 'Pneus'],
  // PENDENTE: e-mail do canal de privacidade.
  privacyEmail: null,
}

export function formatAddress(a: StationSettings['address']): string {
  return `${a.street}, ${a.district}, ${a.city}/${a.state}, CEP ${a.postalCode}`
}

export function directionsUrl(address: string): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`
}

/** Números que abrem o WhatsApp no site: o WhatsApp principal e os demais números, sem repetir. Só dígitos. */
export function whatsappNumbers(whatsappNumber: string | null, phones: string[]): string[] {
  const all = [whatsappNumber, ...phones].filter((n): n is string => Boolean(n)).map((n) => n.replace(/\D/g, ''))
  return [...new Set(all)]
}

export function whatsappUrl(number: string, text?: string): string {
  const base = `https://wa.me/${number.replace(/\D/g, '')}`
  return text ? `${base}?text=${encodeURIComponent(text)}` : base
}
