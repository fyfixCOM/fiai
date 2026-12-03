// The word lists for the copy checks, in English. A project adds its own
// words through `lexicon.extra`, `lexicon.allow`, and `lexicon.packs` in the
// config. The lists are imported as data so that the browser playground can
// load them without a file system.

import DATA from './en.json' with { type: 'json' }
import CAPS from './caps.json' with { type: 'json' }
import { phraseRe } from '../core/text.mjs'

export function buildLexicon(config) {
  const allow = new Set((config.lexicon.allow || []).map((s) => String(s).toLowerCase()))
  // Packs are loaded by loadConfig; a config built by hand has none.
  const packs = Array.isArray(config.lexicon._packs) ? config.lexicon._packs.map((pack) => pack.data) : []
  const pick = (key) => {
    const all = [DATA[key] || [], ...packs.map((pack) => pack[key] || [])].flat()
    return [...new Set(all.map((s) => String(s).toLowerCase()))].filter((s) => !allow.has(s))
  }
  const strong = pick('strong')
  const soft = pick('soft')
  for (const extra of config.lexicon.extra || []) {
    const s = String(extra).toLowerCase()
    if (s && !allow.has(s)) strong.push(s)
  }
  const capsAllow = new Set(CAPS)
  for (const pack of packs) for (const word of pack.caps || []) capsAllow.add(String(word).toUpperCase())
  for (const word of config.lexicon.capsAllow || []) capsAllow.add(String(word).toUpperCase())
  return {
    strong,
    soft,
    strongRe: phraseRe(strong),
    softRe: phraseRe(soft),
    ctaRe: phraseRe(pick('cta')),
    vagueRe: phraseRe(pick('vague')),
    chatbotRe: phraseRe(pick('chatbot')),
    claimRe: phraseRe(pick('claims')),
    nameRe: phraseRe(pick('names')),
    capsAllow,
  }
}
