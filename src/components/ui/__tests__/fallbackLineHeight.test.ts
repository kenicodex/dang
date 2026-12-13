import { fallbackLineHeight } from '../Text'

describe('fallbackLineHeight', () => {
  it('scales the line height to a large font size when none is set', () => {
    expect(fallbackLineHeight({ fontSize: 30 })).toBe(39)
  })

  it('keeps an explicit line height', () => {
    expect(fallbackLineHeight({ fontSize: 30, lineHeight: 34 })).toBeUndefined()
  })

  it('does nothing without a font size', () => {
    expect(fallbackLineHeight({ fontWeight: '700' })).toBeUndefined()
  })

  it('reads the font size from arrays of styles', () => {
    expect(fallbackLineHeight([{ color: 'red' }, { fontSize: 20 }])).toBe(26)
  })
})
