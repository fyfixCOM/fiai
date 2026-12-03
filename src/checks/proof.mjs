import { eachLine, eachSegment, matchAll, eachCopy } from './util.mjs'
import { ledgerCovers } from '../core/ledger.mjs'

const NUM = String.raw`\d{1,3}(?:[.,]\d{3})+|\d+`

const COUNT_NOUNS = [
  'users',
  'customers',
  'clients',
  'teams',
  'companies',
  'countries',
  'cities',
  'downloads',
  'installs',
  'orders',
  'transactions',
  'members',
  'students',
  'schools',
  'patients',
  'employees',
  'products',
  'features',
  'reviews',
  'ratings',
  'stars',
  'developers',
  'engineers',
  'visitors',
  'sessions',
  'followers',
  'subscribers',
  'merchants',
  'stores',
  'branches',
  'outlets',
  'deliveries',
  'drivers',
  'restaurants',
  'hotels',
  'partners',
  'integrations',
  'plugins',
  'templates',
  'projects',
  'repositories',
  'contributors',
]

// Numbers that are presented as facts about the product or its performance.
// Plain dates, prices, versions, and counts of steps are not in this pattern.
const CLAIM_RE = new RegExp(
  [
    String.raw`(?<![\p{L}\p{N}.,])(?:${NUM})(?:[.,]\d+)?\s?%`,
    String.raw`(?<![\p{L}\p{N}.,])(?:${NUM})(?:[.,]\d+)?\s?[x×](?![\p{L}\p{N}])`,
    String.raw`(?<![\p{L}\p{N}.,])(?:${NUM})(?:[.,]\d+)?\s?(?:[kK]\+?|M\+?)(?![\p{L}\p{N}])`,
    String.raw`(?<![\p{L}\p{N}.,])(?:${NUM})\+?\s?(?:${COUNT_NOUNS.join('|')})(?![\p{L}\p{N}])`,
    String.raw`(?<![\p{L}\p{N}])(?:in|within|under|less than)\s+(?:${NUM})\s?(?:minutes|seconds|hours|days)(?![\p{L}\p{N}])`,
    String.raw`(?<![\p{L}\p{N}])24\/7(?![\p{L}\p{N}])`,
  ].join('|'),
  'giu',
)

const CLAIM_LANGS = ['markdown', 'markup', 'clike', 'text']

export const proofChecks = [
  {
    id: 'proof/unverified-number',
    rule: 'F-02',
    group: 'proof',
    severity: 'error',
    langs: CLAIM_LANGS,
    summary: 'Number presented as fact with no source in the evidence ledger.',
    advice: 'Add the number to the evidence ledger with its source, or remove it.',
    run(ctx) {
      eachCopy(ctx, (seg, line, i) => {
        matchAll(CLAIM_RE, seg.text, (m) => {
          const digits = m[0].replace(/\D/g, '')
          if (ledgerCovers(ctx.ledger, line.copy, digits)) return
          ctx.add({
            message: `"${m[0].trim()}" is presented as fact with no source in the evidence ledger.`,
            line: i,
            col: seg.start + m.index,
            endCol: seg.start + m.index + m[0].length,
            hint: `Add it to ${ctx.ledger.path} with a source, or remove the number.`,
          })
        })
      })
    },
  },
  {
    id: 'proof/unverified-claim',
    rule: 'F-01',
    group: 'proof',
    severity: 'error',
    langs: CLAIM_LANGS,
    summary: 'Certification, ranking, or trust claim with no source in the evidence ledger.',
    advice: 'Add the claim to the evidence ledger with its source, or remove it.',
    run(ctx) {
      const re = ctx.lexicon.claimRe
      eachCopy(ctx, (seg, line, i) => {
        matchAll(re, seg.text, (m) => {
          if (ledgerCovers(ctx.ledger, line.copy)) return
          ctx.add({
            message: `"${m[0]}" is a claim with no source in the evidence ledger.`,
            line: i,
            col: seg.start + m.index,
            endCol: seg.start + m.index + m[0].length,
            hint: `Add it to ${ctx.ledger.path} with a source, or remove the claim.`,
          })
        })
      })
    },
  },
  {
    id: 'proof/unverified-testimonial',
    rule: 'F-01',
    group: 'proof',
    severity: 'warning',
    langs: ['markup', 'clike'],
    summary: 'Quote shown as a testimonial with no entry in the evidence ledger.',
    advice: 'Add the quote to the evidence ledger with its source, or remove it.',
    run(ctx) {
      if (ctx.ledger.testimonials.length > 0) return
      eachLine(ctx, (line, i) => {
        const m = /<blockquote\b/i.exec(line.markup)
        if (!m) return
        ctx.add({
          message: 'A quote shown in the interface with no testimonial in the evidence ledger. Add the real quote with its source, or remove it.',
          line: i,
          col: m.index,
          hint: `Add it to ${ctx.ledger.path} under "testimonials".`,
        })
      })
    },
  },
]
