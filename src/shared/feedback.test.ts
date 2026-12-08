import { describe, expect, it } from 'vitest'
import { feedbackRequestSchema, formatBrPhoneInput, normalizeBrMobile, normalizeBrPhone } from './feedback'
import { formatBrPhone } from './phone'

describe('normalizeBrMobile', () => {
  it.each([
    ['(84) 99123-4567', '+5584991234567'],
    ['84991234567', '+5584991234567'],
    ['+55 84 99123-4567', '+5584991234567'],
    ['5584991234567', '+5584991234567'],
  ])('%s → %s', (input, expected) => {
    expect(normalizeBrMobile(input)).toBe(expected)
  })

  it.each([
    ['fixo', '(84) 3471-1234'],
    ['sem DDD', '99123-4567'],
    ['curto', '(84) 9912-345'],
    ['DDD inexistente', '(20) 99123-4567'],
    ['estrangeiro', '+1 415 555 2671'],
    ['vazio', ''],
  ])('recusa %s', (_label, input) => {
    expect(normalizeBrMobile(input)).toBeNull()
  })
})

describe('telefones do posto', () => {
  it('normaliza fixo e celular; recusa inválido', () => {
    expect(normalizeBrPhone('(84) 3471-1234')).toBe('+558434711234')
    expect(normalizeBrPhone('(84) 99622-0471')).toBe('+5584996220471')
    expect(normalizeBrPhone('123')).toBeNull()
  })
  it('formata para exibir', () => {
    expect(formatBrPhone('+5584996220471')).toBe('(84) 99622-0471')
    expect(formatBrPhone('5584996220471')).toBe('(84) 99622-0471')
    expect(formatBrPhone('+558434711234')).toBe('(84) 3471-1234')
  })
})

describe('formatBrPhoneInput', () => {
  it.each([
    ['', ''],
    ['8', '(8'],
    ['84', '(84'],
    ['849', '(84) 9'],
    ['8499123', '(84) 99123'],
    ['84991234567', '(84) 99123-4567'],
    ['849912345678999', '(84) 99123-4567'],
    ['+55 84 99123-4567', '(84) 99123-4567'],
  ])('%s → %s', (input, expected) => {
    expect(formatBrPhoneInput(input)).toBe(expected)
  })
})

describe('feedbackRequestSchema', () => {
  const valid = {
    name: '  Maria  ',
    phone: '(84) 99123-4567',
    consent: false,
    attendantId: '3f2a9c1e-5b7d-4e8a-9c21-7d4e5f6a8b90',
    rating: 4,
    message: ' Bom atendimento ',
  }

  it('normaliza nome, telefone e mensagem', () => {
    const r = feedbackRequestSchema.parse(valid)
    expect(r).toMatchObject({ name: 'Maria', phone: '+5584991234567', message: 'Bom atendimento' })
  })

  it('mensagem é opcional', () => {
    expect(feedbackRequestSchema.parse({ ...valid, message: undefined }).message).toBe('')
  })

  it.each([
    ['nota 0', { rating: 0 }],
    ['nota 6', { rating: 6 }],
    ['nota quebrada', { rating: 4.5 }],
    ['mensagem com 501 caracteres', { message: 'a'.repeat(501) }],
    ['nome com 1 letra', { name: 'A' }],
    ['telefone fixo', { phone: '(84) 3471-1234' }],
    ['frentista sem id válido', { attendantId: 'abc' }],
    ['aceite que não é booleano', { consent: 'sim' }],
  ])('recusa %s', (_label, patch) => {
    expect(feedbackRequestSchema.safeParse({ ...valid, ...patch }).success).toBe(false)
  })
})
