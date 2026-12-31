import { COUNTRIES, DEFAULT_COUNTRY, statesFor } from '@/constants/countries'

describe('countries', () => {
  it('lists the full set, not a short sample', () => {
    expect(COUNTRIES.length).toBeGreaterThan(190)
  })

  it('defaults to Nigeria with its dial code and flag', () => {
    expect(DEFAULT_COUNTRY.name).toBe('Nigeria')
    expect(DEFAULT_COUNTRY.dialCode).toBe('+234')
    expect(DEFAULT_COUNTRY.flag).toBe('🇳🇬')
  })

  it('sorts countries by name', () => {
    const names = COUNTRIES.map((c) => c.name)
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)))
  })

  it('returns states only for countries with state data', () => {
    expect(statesFor('NG')).toContain('Lagos')
    expect(statesFor('GH')).toContain('Ashanti')
    expect(statesFor('FR')).toEqual([])
  })
})
