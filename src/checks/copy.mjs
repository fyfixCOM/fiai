import { EMOJI_RE, eachLine, eachSegment, matchAll, eachCopy } from './util.mjs'

const COPY_LANGS = ['markdown', 'markup', 'clike', 'text']

// The text of a heading and where it starts, for Markdown and for markup.
function headingText(line) {
  const md = /^\s{0,3}#{1,6}\s+/.exec(line.text)
  if (md) return { text: line.text.slice(md[0].length), start: md[0].length }
  const h = /<h[1-6]\b[^>]*>/i.exec(line.plain)
  if (!h) return null
  const start = h.index + h[0].length
  const end = line.plain.indexOf('<', start)
  const text = line.plain.slice(start, end === -1 ? line.plain.length : end)
  return text.trim() ? { text, start } : null
}

export const copyChecks = [
  {
    id: 'copy/em-dash',
    rule: 'S-09',
    group: 'copy',
    severity: 'error',
    langs: COPY_LANGS,
    summary: 'Em dash used as sentence punctuation in copy.',
    fixable: true,
    advice: 'Replace the dash with a comma, a colon, a period, or parentheses. "fiai fix" does it for you.',
    run(ctx) {
      eachCopy(ctx, (seg, line, i) => {
        let idx = seg.text.indexOf('\u2014')
        while (idx !== -1) {
          const at = seg.start + idx
          let s = at
          let e = at + 1
          while (s > 0 && line.text[s - 1] === ' ') s--
          while (e < line.text.length && line.text[e] === ' ') e++
          ctx.add({
            message: 'Em dash in copy. Use a comma, colon, period, semicolon, or parentheses.',
            line: i,
            col: at,
            endCol: at + 1,
            fix: { line: i, start: s, end: e, replacement: ', ' },
          })
          idx = seg.text.indexOf('\u2014', idx + 1)
        }
      })
    },
  },
  {
    id: 'copy/emoji-heading',
    rule: 'S-09',
    group: 'copy',
    severity: 'warning',
    langs: COPY_LANGS,
    summary: 'Emoji in a heading.',
    fixable: true,
    advice: 'Delete the emoji. The heading has to carry the meaning on its own.',
    run(ctx) {
      eachLine(ctx, (line, i) => {
        const h = headingText(line)
        if (!h) return
        matchAll(EMOJI_RE, h.text, (m) => {
          const at = h.start + m.index
          let s = at
          let e = at + m[0].length
          while (s > h.start && line.text[s - 1] === ' ') s--
          while (e < line.text.length && line.text[e] === ' ') e++
          ctx.add({
            message: 'Emoji in a heading. The heading should carry the meaning on its own.',
            line: i,
            col: at,
            endCol: at + m[0].length,
            fix: { line: i, start: s, end: e, replacement: '' },
          })
        })
      })
    },
  },
  {
    id: 'copy/shouty-caps',
    rule: 'S-09',
    group: 'copy',
    severity: 'warning',
    langs: COPY_LANGS,
    summary: 'All-caps word used for emphasis.',
    advice: 'Write the word in sentence case. If it needs emphasis, put the emphasis in the sentence.',
    run(ctx) {
      const allow = ctx.lexicon.capsAllow
      const re = /(?<![\p{L}\p{N}])[A-Z][A-Z0-9]{3,}(?![\p{L}\p{N}])/gu
      eachCopy(ctx, (seg, line, i) => {
        matchAll(re, seg.text, (m) => {
          if (allow.has(m[0])) return
          ctx.add({
            message: `"${m[0]}" is in capitals. Write it in sentence case, or add it to lexicon.capsAllow if it is a name or an acronym.`,
            line: i,
            col: seg.start + m.index,
            endCol: seg.start + m.index + m[0].length,
          })
        })
      })
    },
  },
  {
    id: 'copy/buzzword',
    rule: 'S-08',
    group: 'copy',
    severity: 'warning',
    langs: COPY_LANGS,
    summary: 'Empty adjective or phrase that could describe any product.',
    advice: 'Name what the product does. "Invoicing for small shops" is specific; an empty adjective is not.',
    run(ctx) {
      const { strongRe, softRe } = ctx.lexicon
      const scan = (re, soft) => {
        eachCopy(ctx, (seg, line, i) => {
          matchAll(re, seg.text, (m) => {
            ctx.add({
              severity: soft && ctx.severity !== 'error' ? 'info' : ctx.severity,
              message: `"${m[0]}" could describe any product. Say what the thing actually does.`,
              line: i,
              col: seg.start + m.index,
              endCol: seg.start + m.index + m[0].length,
            })
          })
        })
      }
      scan(strongRe, false)
      scan(softRe, true)
    },
  },
  {
    id: 'copy/generic-cta',
    rule: 'S-08',
    group: 'copy',
    severity: 'warning',
    langs: COPY_LANGS,
    summary: 'Call to action that does not say what happens.',
    advice: 'Say what happens: "Create your first invoice" instead of a label that fits any product.',
    run(ctx) {
      const re = ctx.lexicon.ctaRe
      eachCopy(ctx, (seg, line, i) => {
        matchAll(re, seg.text, (m) => {
          ctx.add({
            message: `"${m[0]}" does not say what happens. Name the action: what the user gets, opens, or creates.`,
            line: i,
            col: seg.start + m.index,
            endCol: seg.start + m.index + m[0].length,
          })
        })
      })
    },
  },
  {
    id: 'copy/lorem',
    rule: 'F-09',
    group: 'copy',
    severity: 'error',
    langs: COPY_LANGS,
    summary: 'Filler text left in copy.',
    advice: 'Replace the filler with the real text, or remove the block until the text exists.',
    run(ctx) {
      const re = /\blorem\s+ipsum\b|\bdolor\s+sit\s+amet\b|\bconsectetur\s+adipiscing\b/gi
      eachCopy(ctx, (seg, line, i) => {
        matchAll(re, seg.text, (m) => {
          ctx.add({
            message: 'Filler text in copy. Write the real text, or a placeholder that says what is needed.',
            line: i,
            col: seg.start + m.index,
            endCol: seg.start + m.index + m[0].length,
          })
        })
      })
    },
  },
  {
    id: 'copy/placeholder',
    rule: 'S-07',
    group: 'copy',
    severity: 'info',
    langs: COPY_LANGS,
    summary: 'Placeholder marker in copy. It must appear in the handover.',
    advice: 'Replace the marker with real content, or list it under Open questions in the verdict.',
    run(ctx) {
      const re = /\[(?:PLACEHOLDER|REAL DATA|LOGO|NAME|NUMBER|PHOTO|DATA|IMAGE|HEADLINE|DESCRIPTION|TESTIMONIAL)[^\]]*\]|\bTBD\b/g
      eachCopy(ctx, (seg, line, i) => {
        matchAll(re, seg.text, (m) => {
          ctx.add({
            message: `Placeholder "${m[0]}" in copy. That is fine while drafting; list it in the handover as an open question.`,
            line: i,
            col: seg.start + m.index,
            endCol: seg.start + m.index + m[0].length,
          })
        })
      })
    },
  },
  {
    id: 'copy/sample-name',
    rule: 'F-09',
    group: 'copy',
    severity: 'warning',
    langs: COPY_LANGS,
    summary: 'Sample name or company in copy.',
    advice: 'Use a real name from the evidence, or a neutral description such as "a customer".',
    run(ctx) {
      const re = ctx.lexicon.nameRe
      eachCopy(ctx, (seg, line, i) => {
        matchAll(re, seg.text, (m) => {
          ctx.add({
            message: `"${m[0]}" is a sample name. Use a real one, or a placeholder that says a name is needed.`,
            line: i,
            col: seg.start + m.index,
            endCol: seg.start + m.index + m[0].length,
          })
        })
      })
    },
  },
  {
    id: 'copy/chatbot-voice',
    rule: 'S-08',
    group: 'copy',
    severity: 'warning',
    langs: ['markdown', 'text'],
    summary: 'Phrase that reads as a chat assistant rather than a document.',
    advice: 'Delete the opener. Start with the content.',
    run(ctx) {
      const re = ctx.lexicon.chatbotRe
      eachSegment(ctx, ['text'], (seg, line, i) => {
        matchAll(re, seg.text, (m) => {
          ctx.add({
            message: `"${m[0]}" reads as a chat assistant. Write the sentence a person would write.`,
            line: i,
            col: seg.start + m.index,
            endCol: seg.start + m.index + m[0].length,
          })
        })
      })
    },
  },
  {
    id: 'copy/vague-quantifier',
    rule: 'S-08',
    group: 'copy',
    severity: 'info',
    langs: COPY_LANGS,
    summary: 'Vague quantifier where a real one would be more useful.',
    advice: 'Give the real number, or drop the claim.',
    run(ctx) {
      const re = ctx.lexicon.vagueRe
      eachCopy(ctx, (seg, line, i) => {
        matchAll(re, seg.text, (m) => {
          ctx.add({
            message: `"${m[0]}" is vague. Name the things, or give a real count.`,
            line: i,
            col: seg.start + m.index,
            endCol: seg.start + m.index + m[0].length,
          })
        })
      })
    },
  },
]
