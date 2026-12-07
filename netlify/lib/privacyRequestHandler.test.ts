import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import { CONSENT_TEXT, CONSENT_TEXT_VERSION } from '../../src/shared/feedback'
import { createPrivacyRequestHandler, type PrivacyRequestDeps } from './privacyRequestHandler'

const body = { name: 'Maria', phone: '(84) 99123-4567', kind: 'delete', message: ' apaguem ', turnstileToken: 'tok' }

const post = (payload: unknown) =>
  new Request('https://posto.test/api/privacy-request', {
    method: 'POST',
    body: typeof payload === 'string' ? payload : JSON.stringify(payload),
  })

function setup(overrides: Partial<PrivacyRequestDeps> = {}) {
  const deps: PrivacyRequestDeps = {
    verifyTurnstile: vi.fn(async () => true),
    submit: vi.fn(async () => ({ ok: true as const })),
    hashIp: (ip) => `hash(${ip})`,
    log: vi.fn(),
    ...overrides,
  }
  return { deps, handle: createPrivacyRequestHandler(deps) }
}

describe('createPrivacyRequestHandler', () => {
  it('grava pedido válido com telefone em E.164 e IP em hash', async () => {
    const { deps, handle } = setup()
    const res = await handle(post(body), '200.1.2.3')
    expect(res.status).toBe(200)
    expect(deps.submit).toHaveBeenCalledWith({
      request: expect.objectContaining({ phone: '+5584991234567', kind: 'delete', message: 'apaguem' }),
      ipHash: 'hash(200.1.2.3)',
    })
  })

  it('recusa tipo de pedido desconhecido e telefone inválido', async () => {
    const { deps, handle } = setup()
    const res = await handle(post({ ...body, kind: 'tudo', phone: '123' }), null)
    expect(res.status).toBe(400)
    const data = await res.json()
    expect(Object.keys(data.fields).sort()).toEqual(['kind', 'phone'])
    expect(deps.verifyTurnstile).not.toHaveBeenCalled()
  })

  it('Turnstile reprovado → 403', async () => {
    const { deps, handle } = setup({ verifyTurnstile: vi.fn(async () => false) })
    expect((await handle(post(body), null)).status).toBe(403)
    expect(deps.submit).not.toHaveBeenCalled()
  })

  it('limite atingido → 429', async () => {
    const { handle } = setup({ submit: vi.fn(async () => ({ ok: false as const, error: 'rate_limited_ip' as const })) })
    expect((await handle(post(body), null)).status).toBe(429)
  })

  it('erro do banco → 500 sem detalhes; método errado → 405; JSON quebrado → 400', async () => {
    const { handle } = setup({ submit: vi.fn(async () => Promise.reject(new Error('segredo'))) })
    const res = await handle(post(body), null)
    expect(res.status).toBe(500)
    expect(await res.text()).not.toContain('segredo')
    expect((await handle(new Request('https://posto.test/api/privacy-request'), null)).status).toBe(405)
    expect((await handle(post('{'), null)).status).toBe(400)
  })
})

describe('texto de consentimento versionado', () => {
  it('o texto do site é o mesmo gravado em consent_texts para a versão atual', () => {
    const sql = readFileSync(new URL('../../supabase/migrations/20261207140000_lgpd_security.sql', import.meta.url), 'utf8')
    const escaped = CONSENT_TEXT.replace(/'/g, "''")
    expect(sql).toContain(`'${CONSENT_TEXT_VERSION}',\n  '${escaped}'`)
  })
})
