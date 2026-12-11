import { mapAuthApiUser } from '../mapAuthUser'
import type { AuthApiUser } from '@/types/auth'

const base = {
  id: 'u1',
  role: 'MEMBER',
  isEmailVerified: true,
  twoFactorEnabled: false,
  membershipTier: 'FREE',
  createdAt: '2026-01-01T00:00:00Z',
  profile: { displayName: 'Ada Lovelace', handle: 'ada' },
} as unknown as AuthApiUser

describe('mapAuthApiUser', () => {
  it('maps a complete user', () => {
    expect(mapAuthApiUser({ ...base, email: 'ada@example.com' }).email).toBe(
      'ada@example.com',
    )
  })

  it('does not throw when the email is missing (Apple private relay / repeat login)', () => {
    const user = mapAuthApiUser({
      ...base,
      email: undefined,
    } as unknown as AuthApiUser)
    expect(user.email).toBe('')
    expect(user.handle).toBe('ada')
  })

  it('does not throw when there is no handle and no email', () => {
    const user = mapAuthApiUser({
      ...base,
      email: undefined,
      profile: { displayName: null, handle: null },
    } as unknown as AuthApiUser)
    expect(user.handle).toBe('u1')
    expect(user.displayName).toBe('')
  })
})
