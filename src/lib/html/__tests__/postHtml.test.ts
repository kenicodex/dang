import { decodeEntities, hasHtml, parseHtmlRuns } from '../postHtml'

describe('post HTML', () => {
  it('leaves plain text alone', () => {
    expect(hasHtml('Hello, world')).toBe(false)
  })

  it('keeps bold, italic and links, and drops unknown tags', () => {
    const runs = parseHtmlRuns(
      '<p><strong>Hi</strong> <em>there</em> <a href="https://x.com">link</a><span>!</span></p>',
    )
    const text = runs.map((r) => r.text).join('')
    expect(text).toContain('Hi')
    expect(text).not.toContain('<')
    expect(runs.find((r) => r.text === 'Hi')?.bold).toBe(true)
    expect(runs.find((r) => r.text === 'there')?.italic).toBe(true)
    expect(runs.find((r) => r.text === 'link')?.href).toBe('https://x.com')
  })

  it('drops script and style content and ignores unsafe links', () => {
    const runs = parseHtmlRuns(
      '<script>alert(1)</script>ok <a href="javascript:x">bad</a>',
    )
    const text = runs.map((r) => r.text).join('')
    expect(text).toBe('ok bad')
    expect(runs.every((r) => r.href === undefined)).toBe(true)
  })

  it('decodes entities', () => {
    expect(decodeEntities('Tom &amp; Jerry &#39;s &#x2014;')).toBe(
      "Tom & Jerry 's —",
    )
  })
})
