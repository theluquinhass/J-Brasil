import { describe, expect, it } from 'vitest'
import type { SettingsRow } from './database.types'
import { fromSettingsRow, openingHoursToJson, parseOpeningHours } from './stationSettings'

describe('parseOpeningHours', () => {
  it('null e 24h', () => {
    expect(parseOpeningHours(null)).toBeNull()
    expect(parseOpeningHours('24h')).toBe('24h')
  })

  it('faixas por dia, ignorando dias vazios', () => {
    expect(parseOpeningHours({ '1': [{ open: '06:00', close: '22:00' }], '0': [] })).toEqual({
      1: [{ open: '06:00', close: '22:00' }],
    })
  })

  it('formato inválido vira não informado', () => {
    expect(parseOpeningHours({ '1': [{ open: '6h', close: '22:00' }] })).toBeNull()
    expect(parseOpeningHours({ '9': [] })).toBeNull()
    expect(parseOpeningHours('sempre')).toBeNull()
  })

  it('ida e volta com openingHoursToJson', () => {
    const hours = { 1: [{ open: '06:00', close: '22:00' }], 6: [{ open: '07:00', close: '12:00' }] }
    expect(parseOpeningHours(openingHoursToJson(hours))).toEqual(hours)
  })
})

describe('fromSettingsRow', () => {
  const row: SettingsRow = {
    id: 1,
    station_name: 'Posto J Brasil',
    address: 'Rua Inácio Soares Barbosa, 1140, Cruz do Monte, Parelhas/RN',
    opening_hours: '24h',
    whatsapp_number: '5584991234567',
    fuels: ['Gasolina', ' Etanol ', ''],
    services: 'quebrado',
    privacy_email: ' privacidade@posto.test ',
    phones: ['+5584996220471', 'lixo', '+558434711234'],
    updated_at: '2026-12-07T00:00:00Z',
  }

  it('usa os dados do banco e mantém os fixos', () => {
    const s = fromSettingsRow(row)
    expect(s.openingHours).toBe('24h')
    expect(s.whatsappNumber).toBe('5584991234567')
    expect(s.fuels).toEqual(['Gasolina', 'Etanol'])
    expect(s.addressText).toBe(row.address)
    expect(s.cnpj).toBe('28.649.771/0001-23')
    expect(s.timeZone).toBe('America/Fortaleza')
    expect(s.privacyEmail).toBe('privacidade@posto.test')
    expect(s.phones).toEqual(['+5584996220471', '+558434711234'])
  })

  it('lista inválida cai no padrão', () => {
    expect(fromSettingsRow(row).services.length).toBeGreaterThan(0)
  })
})
