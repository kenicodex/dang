import { darkTheme, lightTheme, resolveScheme, themes } from '../themes'

/** WCAG relative luminance of a #RRGGBB colour. */
function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  const [r, g, b] = channels.map((c) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4),
  )
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

const AA_TEXT = 4.5

describe('theme contrast (WCAG AA for text)', () => {
  it.each([
    ['light', lightTheme],
    ['dark', darkTheme],
  ])('%s: body text colours meet 4.5:1 on background and surface', (_, t) => {
    for (const fg of [t.text, t.textAlt, t.textMuted]) {
      for (const bg of [t.bg, t.surface, t.surfaceAlt]) {
        expect(contrast(fg, bg)).toBeGreaterThanOrEqual(AA_TEXT)
      }
    }
  })

  it.each([
    ['light', lightTheme],
    ['dark', darkTheme],
  ])('%s: brand text, danger and warning meet 4.5:1 on background', (_, t) => {
    expect(contrast(t.brandText, t.bg)).toBeGreaterThanOrEqual(AA_TEXT)
    expect(contrast(t.danger, t.bg)).toBeGreaterThanOrEqual(AA_TEXT)
    expect(contrast(t.warning, t.bg)).toBeGreaterThanOrEqual(AA_TEXT)
  })

  it.each([
    ['light', lightTheme],
    ['dark', darkTheme],
  ])('%s: white label on the brand button meets 4.5:1', (_, t) => {
    expect(contrast(t.onBrand, t.brand)).toBeGreaterThanOrEqual(AA_TEXT)
  })

  it('keeps both themes on the same token names', () => {
    expect(Object.keys(darkTheme).sort()).toEqual(
      Object.keys(lightTheme).sort(),
    )
    expect(themes.light).toBe(lightTheme)
    expect(themes.dark).toBe(darkTheme)
  })
})

describe('resolveScheme', () => {
  it('uses an explicit choice regardless of the device setting', () => {
    expect(resolveScheme('light', 'dark')).toBe('light')
    expect(resolveScheme('dark', 'light')).toBe('dark')
  })

  it('follows the device for "system"', () => {
    expect(resolveScheme('system', 'dark')).toBe('dark')
    expect(resolveScheme('system', 'light')).toBe('light')
  })

  it('falls back to light when the device reports no scheme', () => {
    expect(resolveScheme('system', null)).toBe('light')
    expect(resolveScheme('system', undefined)).toBe('light')
    expect(resolveScheme('system', 'unspecified')).toBe('light')
  })
})
