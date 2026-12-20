import { Text as RNText } from '@/components/ui/AppText'
import React, { type ReactNode } from 'react'
import { Linking, StyleSheet, type TextStyle } from 'react-native'
/**
 * Renders the HTML a post body can contain as native text. Only formatting is kept:
 * bold, italic, underline, links, line breaks, paragraphs, headings and list items.
 * Every other tag is dropped, and the text inside script and style tags is removed.
 * Tags are never passed to a web view, so the output cannot run markup.
 */

interface Run {
  text: string
  bold?: boolean
  italic?: boolean
  underline?: boolean
  strike?: boolean
  href?: string
  heading?: boolean
}

const BLOCK_TAGS = new Set([
  'p',
  'div',
  'section',
  'article',
  'blockquote',
  'tr',
])
const HEADING_TAGS = new Set(['h1', 'h2', 'h3', 'h4', 'h5', 'h6'])
const SKIP_TAGS = new Set(['script', 'style'])
const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  mdash: '—',
  ndash: '–',
  hellip: '…',
  rsquo: '’',
  lsquo: '‘',
  ldquo: '“',
  rdquo: '”',
}

/** True when the body contains markup worth parsing. Plain text is rendered as-is. */
export function hasHtml(body: string): boolean {
  return /<\/?[a-zA-Z][^>]*>|&[a-zA-Z]+;|&#\d+;|&#x[0-9a-fA-F]+;/.test(body)
}

export function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g, (match, code) => {
    if (code[0] === '#') {
      const n =
        code[1] === 'x' || code[1] === 'X'
          ? parseInt(code.slice(2), 16)
          : parseInt(code.slice(1), 10)
      return Number.isFinite(n) && n > 0 && n <= 0x10ffff
        ? String.fromCodePoint(n)
        : match
    }
    return ENTITIES[code.toLowerCase()] ?? match
  })
}

/** Turns an HTML body into a list of styled text runs. Exported for tests. */
export function parseHtmlRuns(html: string): Run[] {
  const runs: Run[] = []
  const stack: { name: string; href?: string }[] = []
  let skipDepth = 0
  const tokens = html.match(/<\/?[a-zA-Z][^>]*>|<!--[\s\S]*?-->|[^<]+|</g) ?? []

  const active = () => {
    const has = (n: string) => stack.some((t) => t.name === n)
    const link = [...stack].reverse().find((t) => t.name === 'a' && t.href)
    return {
      bold: has('b') || has('strong') || undefined,
      italic: has('i') || has('em') || undefined,
      underline: has('u') || !!link || undefined,
      strike: has('s') || has('del') || has('strike') || undefined,
      href: link?.href,
      heading: stack.some((t) => HEADING_TAGS.has(t.name)) || undefined,
    }
  }
  const push = (text: string) => {
    if (!text) return
    runs.push({ text, ...active() })
  }

  for (const token of tokens) {
    if (token.startsWith('<!--')) continue
    if (
      token[0] !== '<' ||
      token.length === 1 ||
      !/^<\/?[a-zA-Z]/.test(token)
    ) {
      if (skipDepth === 0) push(decodeEntities(token))
      continue
    }
    const closing = token[1] === '/'
    const name =
      (closing ? token.slice(2) : token.slice(1))
        .match(/^[a-zA-Z0-9]+/)?.[0]
        .toLowerCase() ?? ''

    if (SKIP_TAGS.has(name)) {
      skipDepth = closing ? Math.max(0, skipDepth - 1) : skipDepth + 1
      continue
    }
    if (skipDepth > 0) continue

    if (name === 'br') {
      runs.push({ text: '\n' })
      continue
    }
    if (name === 'li') {
      if (!closing) runs.push({ text: '\n• ' })
      continue
    }
    if (BLOCK_TAGS.has(name) || HEADING_TAGS.has(name)) {
      runs.push({ text: '\n' })
    }

    const formatting =
      ['a', 'b', 'strong', 'i', 'em', 'u', 's', 'del', 'strike'].includes(
        name,
      ) || HEADING_TAGS.has(name)
    if (!formatting) continue
    if (closing) {
      const index = stack.map((t) => t.name).lastIndexOf(name)
      if (index >= 0) stack.splice(index, 1)
    } else {
      const href =
        name === 'a'
          ? token.match(/href\s*=\s*["']([^"']+)["']/i)?.[1]
          : undefined
      if (name === 'a' && !/^https?:\/\//i.test(href ?? '')) {
        // Only http and https links are followed. Other links keep their text.
        stack.push({ name })
      } else {
        stack.push({ name, href })
      }
    }
  }
  return runs
}

/** Collapses runs into clean text: no stray blank lines at the start or end. */
function tidy(runs: Run[]): Run[] {
  const out = runs.map((r) => ({ ...r, text: r.text.replace(/[ \t]+/g, ' ') }))
  // Merge consecutive newlines so blocks read as one paragraph break.
  for (let i = 0; i < out.length; i++) {
    out[i].text = out[i].text.replace(/\n{3,}/g, '\n\n')
  }
  if (out.length) {
    out[0].text = out[0].text.replace(/^\s+/, '')
    out[out.length - 1].text = out[out.length - 1].text.replace(/\s+$/, '')
  }
  return out.filter((r) => r.text.length > 0)
}

interface PostHtmlProps {
  body: string
  style?: TextStyle | TextStyle[]
  color?: string
  linkColor?: string
  numberOfLines?: number
  onTextLayout?: (event: { nativeEvent: { lines: unknown[] } }) => void
}

/** The post body as native text. Plain bodies render exactly as before. */
export function PostHtml({
  body,
  style,
  color,
  linkColor = '#2563EB',
  numberOfLines,
  onTextLayout,
}: PostHtmlProps) {
  const runs = hasHtml(body) ? tidy(parseHtmlRuns(body)) : [{ text: body }]
  const children: ReactNode[] = runs.map((run, i) => {
    const runStyle: TextStyle = {
      fontWeight: run.bold || run.heading ? '700' : undefined,
      fontStyle: run.italic ? 'italic' : undefined,
      textDecorationLine:
        run.underline || run.href
          ? run.strike
            ? 'underline line-through'
            : 'underline'
          : run.strike
            ? 'line-through'
            : undefined,
      color: run.href ? linkColor : undefined,
      fontSize: run.heading ? 18 : undefined,
    }
    const onPress = run.href
      ? () => void Linking.openURL(run.href!).catch(() => undefined)
      : undefined
    return (
      <RNText key={i} style={runStyle} onPress={onPress}>
        {run.text}
      </RNText>
    )
  })
  return (
    <RNText
      style={[styles.base, color ? { color } : null, style]}
      numberOfLines={numberOfLines}
      onTextLayout={onTextLayout}
    >
      {children}
    </RNText>
  )
}

const styles = StyleSheet.create({
  base: {
    fontSize: 15,
    lineHeight: 22,
  },
})
