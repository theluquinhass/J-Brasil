import { describe, expect, it } from 'vitest'
import { buildVCard, buildVCards, escapeVCardText } from './vcard'

describe('escapeVCardText', () => {
  it('escapa vírgula, ponto e vírgula, barra e quebra de linha', () => {
    expect(escapeVCardText('a,b;c\\d\ne')).toBe('a\\,b\\;c\\\\d\\ne')
  })
})

describe('buildVCard', () => {
  it('gera vCard 3.0 com CRLF', () => {
    const card = buildVCard({
      fullName: 'Posto J Brasil',
      phones: ['+5584991234567'],
      org: 'Auto Posto J Brasil',
      address: { street: 'Rua Inácio Soares Barbosa, 1140', city: 'Parelhas', region: 'RN', postalCode: '59360-000', country: 'Brasil' },
    })
    expect(card).toBe(
      [
        'BEGIN:VCARD',
        'VERSION:3.0',
        'FN:Posto J Brasil',
        'N:;Posto J Brasil;;;',
        'ORG:Auto Posto J Brasil',
        'TEL;TYPE=CELL:+5584991234567',
        'ADR;TYPE=WORK:;;Rua Inácio Soares Barbosa\\, 1140;Parelhas;RN;59360-000;Brasil',
        'END:VCARD',
        '',
      ].join('\r\n'),
    )
  })

  it('vários contatos em um arquivo', () => {
    const file = buildVCards([
      { fullName: 'JB Maria', phones: ['+5584911110000'] },
      { fullName: 'JB João', phones: ['+5584922220000'] },
    ])
    expect(file.match(/BEGIN:VCARD/g)).toHaveLength(2)
    expect(file).toContain('FN:JB João')
  })
})
