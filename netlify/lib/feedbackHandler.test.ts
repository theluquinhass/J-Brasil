import { describe, expect, it, vi } from 'vitest'
import { CONSENT_TEXT_VERSION } from '../../src/shared/feedback'
import { assertServiceRoleKey, createFeedbackHandler, createIpHasher, type FeedbackDeps } from './feedbackHandler'

const body = {
  name: 'Maria',
  phone: '(84) 99123-4567',
  consent: true,
  attendantId: '3f2a9c1e-5b7d-4e8a-9c21-7d4e5f6a8b90',
  rating: 5,
  message: 'Ótimo',
}

function post(payload: unknown, init: RequestInit = {}) {
  return new Request('https://posto.test/api/feedback', {
    method: 'POST',
    body: typeof payload === 'string' ? payload : JSON.stringify(payload),
    ...init,
  })
}

function setup(overrides: Partial<FeedbackDeps> = {}) {
  const deps: FeedbackDeps = {
    submit: vi.fn(async () => ({ ok: true as const })),
    hashIp: (ip) => `hash(${ip})`,
    limitPerPhone: 3,
    limitPerIp: 3,
    log: vi.fn(),
    ...overrides,
  }
  return { deps, handle: createFeedbackHandler(deps) }
}

describe('createFeedbackHandler', () => {
  it('grava um envio válido com telefone em E.164, versão do aceite e IP em hash', async () => {
    const { deps, handle } = setup()
    const res = await handle(post(body), '200.1.2.3')
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ ok: true })
    expect(deps.submit).toHaveBeenCalledWith({
      feedback: expect.objectContaining({ phone: '+5584991234567', consent: true, rating: 5 }),
      consentVersion: CONSENT_TEXT_VERSION,
      ipHash: 'hash(200.1.2.3)',
      limitPerPhone: 3,
      limitPerIp: 3,
    })
  })

  it('sem IP conhecido, envia ipHash nulo', async () => {
    const { deps, handle } = setup()
    await handle(post(body), null)
    expect(deps.submit).toHaveBeenCalledWith(expect.objectContaining({ ipHash: null }))
  })

  it('recusa método diferente de POST', async () => {
    const { handle } = setup()
    const res = await handle(new Request('https://posto.test/api/feedback'), null)
    expect(res.status).toBe(405)
  })

  it('recusa JSON inválido', async () => {
    const { deps, handle } = setup()
    const res = await handle(post('{nao é json'), null)
    expect(res.status).toBe(400)
    expect(deps.submit).not.toHaveBeenCalled()
  })

  it('recusa corpo grande demais', async () => {
    const { handle } = setup()
    const res = await handle(post({ ...body, message: 'a'.repeat(10_000) }), null)
    expect(res.status).toBe(413)
  })

  it('devolve o erro de cada campo inválido, sem gravar nada', async () => {
    const { deps, handle } = setup()
    const res = await handle(post({ ...body, phone: '123', rating: 9 }), null)
    expect(res.status).toBe(400)
    const data = await res.json()
    expect(data.error).toBe('invalid')
    expect(Object.keys(data.fields).sort()).toEqual(['phone', 'rating'])
    expect(deps.submit).not.toHaveBeenCalled()
  })

  it.each([
    ['rate_limited_phone', 429, 'rate_limited'],
    ['rate_limited_ip', 429, 'rate_limited'],
    ['attendant_unavailable', 409, 'attendant_unavailable'],
  ] as const)('resultado %s → %i', async (dbError, status, code) => {
    const { handle } = setup({ submit: vi.fn(async () => ({ ok: false as const, error: dbError })) })
    const res = await handle(post(body), null)
    expect(res.status).toBe(status)
    expect((await res.json()).error).toBe(code)
  })

  it('erro do banco → 500 sem vazar detalhes', async () => {
    const { deps, handle } = setup({ submit: vi.fn(async () => Promise.reject(new Error('senha do banco: xyz'))) })
    const res = await handle(post(body), null)
    expect(res.status).toBe(500)
    const text = await res.text()
    expect(text).not.toContain('xyz')
    expect(deps.log).toHaveBeenCalled()
  })
})

describe('createIpHasher', () => {
  it('é determinístico, depende do sal e não contém o IP', () => {
    const a = createIpHasher('sal-a')
    const b = createIpHasher('sal-b')
    expect(a('200.1.2.3')).toBe(a('200.1.2.3'))
    expect(a('200.1.2.3')).not.toBe(b('200.1.2.3'))
    expect(a('200.1.2.3')).toMatch(/^[0-9a-f]{64}$/)
  })
})

describe('assertServiceRoleKey', () => {
  const jwt = (role: string) => `x.${Buffer.from(JSON.stringify({ role })).toString('base64url')}.y`
  it('recusa a chave pública no lugar da secreta', () => {
    expect(() => assertServiceRoleKey('sb_publishable_abc')).toThrow(/chave PÚBLICA/)
    expect(() => assertServiceRoleKey(jwt('anon'))).toThrow(/chave PÚBLICA/)
  })
  it('aceita a chave secreta', () => {
    expect(() => assertServiceRoleKey('sb_secret_abc')).not.toThrow()
    expect(() => assertServiceRoleKey(jwt('service_role'))).not.toThrow()
  })
})
