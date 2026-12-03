// The evidence ledger as data: every number, claim, and testimonial that is
// allowed to appear in copy, each with a source. The scanner treats anything
// that is not in the ledger as unverified. Nothing here touches the file
// system.

export const EMPTY_LEDGER = {
  version: 1,
  facts: [],
  claims: [],
  testimonials: [],
}

function toMatcher(p) {
  const m = /^\/(.+)\/([gimsuy]*)$/.exec(p)
  if (m) {
    try {
      return new RegExp(m[1], m[2].replace('g', ''))
    } catch {
      return null
    }
  }
  return new RegExp(escapeRe(p), 'i')
}

function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

// Turns parsed ledger JSON into the structure the checks read. `file` is
// only the name used in messages.
export function buildLedger(data, file = 'fiai.evidence.json') {
  const ledger = {
    path: file,
    exists: true,
    valid: true,
    errors: [],
    facts: [],
    claims: [],
    testimonials: [],
    matchers: [],
    numbers: new Set(),
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    ledger.valid = false
    ledger.errors.push('The ledger must be a JSON object.')
    return ledger
  }
  for (const key of ['facts', 'claims', 'testimonials']) {
    if (data[key] === undefined) continue
    if (!Array.isArray(data[key])) {
      ledger.valid = false
      ledger.errors.push(`"${key}" must be an array.`)
    }
  }
  if (!ledger.valid) return ledger
  ledger.facts = data.facts || []
  ledger.claims = data.claims || []
  ledger.testimonials = data.testimonials || []
  const collect = (kind, entries) => {
    entries.forEach((entry, index) => {
      const label = `${kind}[${index}]`
      if (!entry || typeof entry !== 'object') {
        ledger.errors.push(`${label} must be an object.`)
        return
      }
      if (!entry.source) ledger.errors.push(`${label} has no source.`)
      const patterns = entry.match ?? (entry.claim ? [entry.claim] : entry.text ? [entry.text] : [])
      const list = Array.isArray(patterns) ? patterns : [patterns]
      for (const p of list) {
        if (typeof p !== 'string' || !p) continue
        const re = toMatcher(p)
        if (re) ledger.matchers.push({ kind, re, id: entry.id || label })
        const digits = p.replace(/\D/g, '')
        if (digits) ledger.numbers.add(digits)
      }
    })
  }
  collect('fact', ledger.facts)
  collect('claim', ledger.claims)
  if (ledger.errors.length) ledger.valid = false
  return ledger
}

// True when a ledger entry covers the text. `number` is the digit string of
// a numeric claim, so that 12,400 and 12.400 are the same number.
export function ledgerCovers(ledger, text, number) {
  if (number && ledger.numbers.has(number)) return true
  for (const m of ledger.matchers) if (m.re.test(text)) return true
  return false
}
