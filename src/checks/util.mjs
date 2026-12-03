export { EMOJI_RE, escapeRe, matchAll, phraseRe, trimExcerpt } from '../core/text.mjs'

export function eachLine(ctx, fn) {
  ctx.lines.forEach((line, i) => fn(line, i))
}

export function eachSegment(ctx, kinds, fn) {
  ctx.lines.forEach((line, i) => {
    for (const seg of line.segments) if (kinds.includes(seg.kind)) fn(seg, line, i)
  })
}

export const TEST_PATH = /(^|\/)(test|tests|__tests__|spec|fixtures)(\/|$)|\.(test|spec)\.[cm]?[jt]sx?$/

// Paths where printing to the console is the job, not a leftover.
export const TOOL_PATH = /(^|\/)(bin|cli|scripts|examples?|demos?|tools)(\/|$)/

// Visible copy: text nodes, copy attributes, and strings that read like a
// phrase. A string in source code is usually a value (a method, a path, a
// class list), so a one-word string is not treated as copy.
export function isCopySegment(seg) {
  if (seg.kind === 'text') return true
  if (seg.kind !== 'string' || seg.class) return false
  if (seg.attr) return true
  return /\s/.test(seg.text.replace(/^['"`]|['"`]$/g, '').trim())
}

export function eachCopy(ctx, fn) {
  ctx.lines.forEach((line, i) => {
    for (const seg of line.segments) if (isCopySegment(seg)) fn(seg, line, i)
  })
}
