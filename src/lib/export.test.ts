import { describe, expect, it } from 'vitest'
import { contactDisplayName, contactsToCsv, exportFileName, toVCardContacts } from './contactsExport'
import { toCsv } from './csv'
import { buildVCards } from './vcard'

describe('toCsv', () => {
  it('usa ; e BOM, e escapa aspas, separador e quebra de linha', () => {
    const csv = toCsv(['a', 'b'], [['x;y', 'diz "oi"'], ['linha\nnova', null]])
    expect(csv).toBe('﻿a;b\r\n"x;y";"diz ""oi"""\r\n"linha\nnova";\r\n')
  })

  it('neutraliza fórmulas do Excel', () => {
    expect(toCsv(['n'], [['=HYPERLINK("x")'], ['+5584991234567']])).toBe(
      '﻿n\r\n"\'=HYPERLINK(""x"")"\r\n\'+5584991234567\r\n',
    )
  })
})

const customers = [
  {
    id: '1',
    name: '  Maria   Silva ',
    phone_e164: '+5584991234567',
    consent_at: '2026-12-07T13:00:00Z',
    consent_text_version: '2026-12-07',
    exported_at: null,
    created_at: '2026-12-07T13:00:00Z',
  },
  {
    id: '2',
    name: 'João',
    phone_e164: '+5584922220000',
    consent_at: '2026-12-06T22:30:00Z',
    consent_text_version: '2026-12-07',
    exported_at: '2026-12-07T15:00:00Z',
    created_at: '2026-12-06T22:30:00Z',
  },
]

describe('exportação de contatos', () => {
  it('prefixo JB e espaços normalizados', () => {
    expect(contactDisplayName('  Maria   Silva ')).toBe('JB Maria Silva')
  })

  it('vCard com um contato por cliente', () => {
    const file = buildVCards(toVCardContacts(customers))
    expect(file.match(/BEGIN:VCARD/g)).toHaveLength(2)
    expect(file).toContain('FN:JB Maria Silva')
    expect(file).toContain('TEL;TYPE=CELL:+5584922220000')
  })

  it('CSV com datas no horário de Parelhas', () => {
    const csv = contactsToCsv(customers)
    const lines = csv.replace('﻿', '').trim().split('\r\n')
    expect(lines[0]).toBe('Nome na agenda;Telefone;Aceite em;Versão do aceite;Adicionado no WhatsApp em;Cadastrado em')
    expect(lines[1]).toBe("JB Maria Silva;'+5584991234567;07/12/2026, 10:00;2026-12-07;;07/12/2026, 10:00")
    expect(lines[2]).toContain('06/12/2026, 19:30')
  })

  it('nome do arquivo usa a data local', () => {
    expect(exportFileName('vcf', 'contatos-jb', new Date('2026-12-08T02:00:00Z'))).toBe('contatos-jb-2026-12-07.vcf')
  })
})
