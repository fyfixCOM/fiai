// Text helpers shared by the lexicon and the checks.

export function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export const EMOJI_RE = /[\p{Extended_Pictographic}\u{1F3FB}-\u{1F3FF}\uFE0F\u200D]+/gu

// A word-boundary alternation that also works for non-ASCII letters, so that
// "best solution" matches inside a sentence and "seamless" does not match
// inside "seamlessly".
export function phraseRe(phrases, flags = 'giu') {
  const list = [...new Set(phrases.filter(Boolean))]
  if (list.length === 0) return /(?!)/g
  const alts = list.sort((a, b) => b.length - a.length).map(escapeRe).join('|')
  return new RegExp(`(?<![\\p{L}\\p{N}])(?:${alts})(?![\\p{L}\\p{N}])`, flags)
}

export function matchAll(re, text, fn) {
  // Without the global flag exec always returns the first match, so call it
  // once instead of looping on it.
  if (!re.global) {
    const m = re.exec(text)
    if (m) fn(m)
    return
  }
  re.lastIndex = 0
  let m
  let guard = 0
  while ((m = re.exec(text))) {
    fn(m)
    if (m[0] === '') re.lastIndex++
    if (++guard > 20000) break
  }
}

export function trimExcerpt(s, max = 160) {
  const t = s.trim()
  return t.length > max ? t.slice(0, max - 1) + '…' : t
}
