import { jwtExpiryMs } from '@/services/jwt'

function tokenWithPayload(payload: object): string {
  const body = btoa(JSON.stringify(payload))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')
  return `header.${body}.signature`
}

describe('jwtExpiryMs', () => {
  it('reads the exp claim as milliseconds', () => {
    const token = tokenWithPayload({ sub: 'u1', exp: 1797739344 })
    expect(jwtExpiryMs(token)).toBe(1797739344 * 1000)
  })

  it('returns undefined for tokens that are not readable JWTs', () => {
    expect(jwtExpiryMs('not-a-jwt')).toBeUndefined()
    expect(jwtExpiryMs(tokenWithPayload({ sub: 'u1' }))).toBeUndefined()
  })
})
