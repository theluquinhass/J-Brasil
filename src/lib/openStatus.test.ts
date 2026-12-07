import { describe, expect, it } from 'vitest'
import type { OpeningHours } from '../data/settings'
import { describeStatus, getOpenStatus, localTime } from './openStatus'

const TZ = 'America/Fortaleza' // UTC−3
// Helper: horário local de Parelhas → Date em UTC.
const at = (isoLocal: string) => new Date(`${isoLocal}-03:00`)

// 2026-12-07 é uma segunda-feira.
const weekdays: OpeningHours = {
  1: [{ open: '06:00', close: '22:00' }],
  2: [{ open: '06:00', close: '22:00' }],
  6: [{ open: '07:00', close: '12:00' }],
}

describe('localTime', () => {
  it('converte para o fuso do posto', () => {
    expect(localTime(new Date('2026-12-08T01:30:00Z'), TZ)).toEqual({ day: 1, minute: 22 * 60 + 30 })
  })
})

describe('getOpenStatus', () => {
  it('sem horário cadastrado → unknown', () => {
    expect(getOpenStatus(null, at('2026-12-07T10:00:00'), TZ)).toEqual({ kind: 'unknown' })
  })

  it('24 horas → always', () => {
    expect(getOpenStatus('24h', at('2026-12-07T03:00:00'), TZ)).toEqual({ kind: 'always' })
  })

  it('dentro da faixa → aberto', () => {
    expect(getOpenStatus(weekdays, at('2026-12-07T10:00:00'), TZ)).toEqual({ kind: 'open', closesAt: '22:00' })
  })

  it('no minuto do fechamento → fechado', () => {
    const s = getOpenStatus(weekdays, at('2026-12-07T22:00:00'), TZ)
    expect(s).toEqual({ kind: 'closed', opensAt: '06:00', opensDay: 2 })
  })

  it('antes de abrir → abre hoje', () => {
    expect(getOpenStatus(weekdays, at('2026-12-07T05:00:00'), TZ)).toEqual({ kind: 'closed', opensAt: '06:00', opensDay: 1 })
  })

  it('pula dias fechados até a próxima abertura', () => {
    // Terça 23h → próxima abertura é sábado.
    expect(getOpenStatus(weekdays, at('2026-12-08T23:00:00'), TZ)).toEqual({ kind: 'closed', opensAt: '07:00', opensDay: 6 })
  })

  it('faixa que atravessa a meia-noite', () => {
    const night: OpeningHours = { 1: [{ open: '18:00', close: '02:00' }] }
    expect(getOpenStatus(night, at('2026-12-07T23:00:00'), TZ)).toEqual({ kind: 'open', closesAt: '02:00' })
    expect(getOpenStatus(night, at('2026-12-08T01:00:00'), TZ)).toEqual({ kind: 'open', closesAt: '02:00' })
    expect(getOpenStatus(night, at('2026-12-08T03:00:00'), TZ).kind).toBe('closed')
  })
})

describe('describeStatus', () => {
  it('textos do aviso', () => {
    expect(describeStatus({ kind: 'unknown' }, 1)).toBeNull()
    expect(describeStatus({ kind: 'always' }, 1)).toBe('Aberto 24 horas')
    expect(describeStatus({ kind: 'open', closesAt: '22:00' }, 1)).toBe('Aberto agora · fecha às 22:00')
    expect(describeStatus({ kind: 'closed', opensAt: '06:00', opensDay: 1 }, 1)).toBe('Fechado agora · abre às 06:00')
    expect(describeStatus({ kind: 'closed', opensAt: '06:00', opensDay: 2 }, 1)).toBe('Fechado agora · abre amanhã às 06:00')
    expect(describeStatus({ kind: 'closed', opensAt: '07:00', opensDay: 6 }, 1)).toBe('Fechado agora · abre sábado às 07:00')
  })
})
