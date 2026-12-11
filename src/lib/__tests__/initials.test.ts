import { initialsOf } from '../initials'

describe('initialsOf', () => {
  it('returns two uppercase letters', () => {
    expect(initialsOf('ada lovelace')).toBe('AD')
  })

  it('falls back for missing or blank names', () => {
    expect(initialsOf(undefined)).toBe('??')
    expect(initialsOf(null)).toBe('??')
    expect(initialsOf('   ')).toBe('??')
    expect(initialsOf('', 'Me')).toBe('Me')
  })
})
