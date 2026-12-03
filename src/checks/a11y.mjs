import { eachLine, matchAll } from './util.mjs'
import { composite, contrastRatio, parseColor, toHex } from '../core/color.mjs'
import { declOf } from '../core/css.mjs'
import { tailwindColor } from '../core/tailwind.mjs'
import { escapeRe } from '../core/text.mjs'

const MARKUP_LANGS = ['markup', 'clike']

// How many <form> elements are open before a column on a line. A button
// with no type submits the form it belongs to, so the mechanical fix is
// only safe outside a form.
function formDepth(ctx, lineIdx, col) {
  const delta = (text) => (text.match(/<form\b/gi) || []).length - (text.match(/<\/form\s*>/gi) || []).length
  let depth = 0
  for (let i = 0; i < lineIdx; i++) depth += delta(ctx.lines[i].markup)
  return depth + delta(ctx.lines[lineIdx].markup.slice(0, col))
}

function resolveColor(value, vars, depth = 0) {
  if (depth > 5) return null
  const v = value.trim()
  const m = /^var\(\s*(--[\w-]+)\s*(?:,\s*([^)]*))?\)$/.exec(v)
  if (m) {
    const next = vars.get(m[1]) ?? m[2]
    return next ? resolveColor(next, vars, depth + 1) : null
  }
  const cleaned = v.replace(/url\([^)]*\)/g, ' ')
  if (/gradient/i.test(cleaned)) return null
  const token = cleaned.match(/#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)|\b[a-zA-Z]+\b/)
  return token ? parseColor(token[0]) : null
}

function isLargeText(block) {
  const size = declOf(block, 'font-size')
  const weight = declOf(block, 'font-weight')
  let px = 0
  if (size) {
    const m = /^(\d+(?:\.\d+)?)(px|rem|em|pt)$/.exec(size.value.trim())
    if (m) {
      const n = Number(m[1])
      px = m[2] === 'px' ? n : m[2] === 'pt' ? n * 1.333 : n * 16
    }
  }
  const bold = weight ? /^(?:bold|bolder)$/i.test(weight.value.trim()) || Number(weight.value) >= 600 : false
  return px >= 24 || (bold && px >= 18.66)
}

function tailwindPair(text) {
  const pair = { fg: null, bg: null, fgName: '', bgName: '', large: false }
  const re = /(?<![\w:-])(text|bg)-(white|black|slate|gray|zinc|neutral|stone)(?:-(\d{2,3}))?(?![\w-])/g
  for (const m of text.matchAll(re)) {
    if (text[m.index + m[0].length] === '/') continue
    const name = m[3] ? `${m[2]}-${m[3]}` : m[2]
    const hex = tailwindColor(name)
    if (!hex) continue
    if (m[1] === 'text') {
      pair.fg = hex
      pair.fgName = name
    } else {
      pair.bg = hex
      pair.bgName = name
    }
  }
  const big = /(?<![\w:-])text-(?:2xl|3xl|4xl|5xl|6xl|7xl|8xl|9xl)(?![\w-])/.test(text)
  const bold = /(?<![\w:-])font-(?:bold|semibold|extrabold|black)(?![\w-])/.test(text)
  const xl = /(?<![\w:-])text-xl(?![\w-])/.test(text)
  pair.large = big || (bold && xl)
  return pair
}

export const a11yChecks = [
  {
    id: 'a11y/contrast',
    rule: 'P-01',
    group: 'a11y',
    severity: 'error',
    langs: ['css', 'markup', 'clike'],
    summary: 'Text colour and background colour below the WCAG AA ratio.',
    advice: 'Darken the text or lighten the surface until the ratio is at least 4.5:1 (3:1 for large text).',
    run(ctx) {
      if (ctx.lang === 'css') {
        const vars = ctx.project.cssVars
        for (const block of ctx.blocks || []) {
          const fg = declOf(block, 'color')
          const bg = declOf(block, 'background-color') || declOf(block, 'background')
          if (!fg || !bg) continue
          const fgc = resolveColor(fg.value, vars)
          const bgc = resolveColor(bg.value, vars)
          if (!fgc || !bgc || (bgc.a ?? 1) < 1) continue
          const ratio = contrastRatio(composite(fgc, bgc), bgc)
          const large = isLargeText(block)
          const need = large ? 3 : 4.5
          if (ratio >= need - 0.005) continue
          ctx.add({
            message: `Contrast ${ratio.toFixed(2)}:1 between ${toHex(composite(fgc, bgc))} and ${toHex(bgc)}. ${
              large ? 'Large' : 'Body'
            } text needs ${need}:1.`,
            line: fg.line - 1,
            col: fg.col - 1,
            hint: 'Darken the text or lighten the surface until the ratio is met.',
          })
        }
      }
      for (const cv of ctx.classValues) {
        const pair = tailwindPair(cv.text)
        if (!pair.fg || !pair.bg) continue
        const ratio = contrastRatio(parseColor(pair.fg), parseColor(pair.bg))
        const need = pair.large ? 3 : 4.5
        if (ratio >= need - 0.005) continue
        ctx.add({
          message: `Contrast ${ratio.toFixed(2)}:1 between text-${pair.fgName} and bg-${pair.bgName}. ${
            pair.large ? 'Large' : 'Body'
          } text needs ${need}:1.`,
          line: cv.line,
          col: cv.col,
          hint: 'Use a darker text shade or a lighter surface.',
        })
      }
    },
  },
  {
    id: 'a11y/focus-removed',
    rule: 'P-02',
    group: 'a11y',
    severity: 'error',
    langs: ['css', 'markup', 'clike'],
    summary: 'Focus outline removed with no replacement in the same file.',
    advice: 'Add a :focus-visible style with a visible outline in the same file.',
    run(ctx) {
      const all = ctx.plainAll()
      if (/:focus-visible|focus-visible:|focus:ring|focus:border|focus:outline|focus-within:/.test(all)) return
      if (ctx.lang === 'css') {
        eachLine(ctx, (line, i) => {
          matchAll(/outline\s*:\s*(?:none|0)\b/gi, line.code, (m) =>
            ctx.add({
              message: 'Focus outline removed with no replacement. Add a :focus-visible style in this file.',
              line: i,
              col: m.index,
            }),
          )
        })
      }
      for (const cv of ctx.classValues) {
        matchAll(/(?<![\w-])outline-none(?![\w-])/g, cv.text, (m) =>
          ctx.add({
            message: 'Focus outline removed with no replacement. Add a focus-visible style in this file.',
            line: cv.line,
            col: cv.col + m.index,
          }),
        )
      }
    },
  },
  {
    id: 'a11y/positive-tabindex',
    rule: 'P-02',
    group: 'a11y',
    severity: 'warning',
    langs: MARKUP_LANGS,
    summary: 'Positive tabindex, which breaks the natural tab order.',
    advice: 'Use tabindex 0 or -1, and order the elements in the DOM.',
    run(ctx) {
      const re = /\btab[Ii]ndex\s*=\s*(?:"([1-9]\d*)"|'([1-9]\d*)'|\{\s*([1-9]\d*)\s*\})/g
      eachLine(ctx, (line, i) => {
        matchAll(re, line.markup, (m) =>
          ctx.add({
            message: `tabindex="${m[1] ?? m[2] ?? m[3]}" overrides the natural order. Use 0 or -1 and order the elements in the DOM.`,
            line: i,
            col: m.index,
          }),
        )
      })
    },
  },
  {
    id: 'a11y/clickable-div',
    rule: 'P-02',
    group: 'a11y',
    severity: 'warning',
    langs: MARKUP_LANGS,
    summary: 'Non-interactive element with a click handler and no role.',
    advice: 'Use a <button>, or add role="button", tabindex="0", and a key handler.',
    run(ctx) {
      const re = /<(div|span|li|p|section|img|td)\b([^>]*)>/gi
      eachLine(ctx, (line, i) => {
        matchAll(re, line.markup, (m) => {
          const attrs = m[2]
          if (!/\bon(?:Click|click)\s*=/.test(attrs)) return
          if (/\brole\s*=/.test(attrs) && /\btab[Ii]ndex\s*=/.test(attrs)) return
          ctx.add({
            message: `A <${m[1].toLowerCase()}> with a click handler. Use a <button>, or add role="button", tabindex="0", and a key handler.`,
            line: i,
            col: m.index,
          })
        })
      })
    },
  },
  {
    id: 'a11y/img-no-alt',
    rule: 'P-03',
    group: 'a11y',
    severity: 'error',
    langs: MARKUP_LANGS,
    summary: 'Image with no alt attribute.',
    fixable: true,
    advice: 'Describe the image in alt, or use alt="" when it is decorative.',
    run(ctx) {
      const re = /<(?:img|Image)\b([^>]*)>/g
      eachLine(ctx, (line, i) => {
        matchAll(re, line.markup, (m) => {
          if (/\balt\s*=/.test(m[1])) return
          const at = m.index + m[0].length - m[1].length - 1
          ctx.add({
            message: 'An image with no alt. Describe it, or use alt="" if it is decorative.',
            line: i,
            col: m.index,
            // The fix marks the image as decorative, which is the safe
            // default when nobody has written the description yet. It is
            // flagged for review because only a person knows what it shows.
            fix: {
              line: i,
              start: at,
              end: at,
              replacement: ' alt=""',
              review: 'decorative alt text: describe the image if it carries meaning',
            },
          })
        })
      })
    },
  },
  {
    id: 'a11y/icon-button-no-name',
    rule: 'P-03',
    group: 'a11y',
    severity: 'warning',
    langs: MARKUP_LANGS,
    summary: 'Icon-only control with no accessible name.',
    advice: 'Add aria-label with the action, or text that is visually hidden.',
    run(ctx) {
      const re = /<(button|a)\b([^>]*)>\s*<([A-Za-z][\w.-]*)\b([^>]*?)(?:\/>|>([\s\S]*?)<\/\3>)\s*<\/\1>/gi
      eachLine(ctx, (line, i) => {
        matchAll(re, line.markup, (m) => {
          const attrs = m[2]
          const inner = m[5] || ''
          if (/\b(?:aria-label|aria-labelledby|title)\s*=/i.test(attrs)) return
          if (/\b(?:aria-label|aria-labelledby|title)\s*=/i.test(inner)) return
          if (/(?:sr-only|visually-hidden)/i.test(inner)) return
          const text = inner.replace(/<[^>]*>/g, '').replace(/\{[^}]*\}/g, '').trim()
          if (text) return
          ctx.add({
            message: `An icon-only <${m[1].toLowerCase()}> with no accessible name. Add aria-label, or text that is visually hidden.`,
            line: i,
            col: m.index,
          })
        })
      })
    },
  },
  {
    id: 'a11y/input-no-label',
    rule: 'P-03',
    group: 'a11y',
    severity: 'warning',
    langs: MARKUP_LANGS,
    summary: 'Form field with no label.',
    advice: 'Add a <label for>, wrap the field in a <label>, or use aria-label.',
    run(ctx) {
      const all = ctx.markupAll()
      const re = /<(input|select|textarea)\b([^>]*)>/gi
      eachLine(ctx, (line, i) => {
        matchAll(re, line.markup, (m) => {
          const attrs = m[2]
          if (/\btype\s*=\s*["']?(?:hidden|submit|button|reset|image)\b/i.test(attrs)) return
          if (/\baria-label\s*=|\baria-labelledby\s*=|\btitle\s*=/i.test(attrs)) return
          const id = /\bid\s*=\s*["']([^"']+)["']/.exec(attrs)
          if (id && new RegExp(`<label\\b[^>]*\\bfor\\s*=\\s*["']${escapeRe(id[1])}["']`, 'i').test(all)) return
          const before = line.markup.slice(0, m.index)
          const after = line.markup.slice(m.index)
          if (/<label\b/i.test(before) && /<\/label>/i.test(after)) return
          ctx.add({
            message: `A <${m[1].toLowerCase()}> with no label. Add a <label for>, wrap it in a <label>, or use aria-label.`,
            line: i,
            col: m.index,
          })
        })
      })
    },
  },
  {
    id: 'a11y/button-no-type',
    rule: 'P-03',
    group: 'a11y',
    severity: 'warning',
    langs: MARKUP_LANGS,
    summary: 'Button with no type attribute.',
    fixable: true,
    advice: 'Add type="button", or type="submit" when the button submits a form.',
    run(ctx) {
      const re = /<button\b([^>]*)>/gi
      eachLine(ctx, (line, i) => {
        matchAll(re, line.markup, (m) => {
          if (/\btype\s*=/.test(m[1])) return
          // Outside a form, type="button" is what the button already does.
          // Inside a form the default is submit, so the choice is a decision.
          const submits = formDepth(ctx, i, m.index) > 0 || /\bform\s*=/.test(m[1])
          const at = m.index + m[0].length - m[1].length - 1
          ctx.add({
            message: 'A <button> with no type. Inside a form it submits. Add type="button" or type="submit".',
            line: i,
            col: m.index,
            hint: submits ? 'This button submits a form by default. Add type="submit" or type="button".' : undefined,
            fix: submits ? undefined : { line: i, start: at, end: at, replacement: ' type="button"' },
          })
        })
      })
    },
  },
  {
    id: 'a11y/target-blank',
    rule: 'P-12',
    group: 'a11y',
    severity: 'info',
    langs: MARKUP_LANGS,
    summary: 'Link that opens a new tab without rel="noopener".',
    fixable: true,
    advice: 'Add rel="noopener" to the link.',
    run(ctx) {
      const re = /<a\b([^>]*)>/gi
      eachLine(ctx, (line, i) => {
        matchAll(re, line.markup, (m) => {
          const attrs = m[1]
          const target = /\btarget\s*=\s*["']_blank["']/i.exec(attrs)
          if (!target) return
          const rel = /\brel\s*=\s*(["'])([^"']*)\1/i.exec(attrs)
          if (rel && /(?:noopener|noreferrer)/i.test(rel[2])) return
          const start = m.index + m[0].length - attrs.length - 1
          let fix
          if (rel) {
            const end = start + rel.index + rel[0].length - 1
            fix = { line: i, start: end, end, replacement: ' noopener' }
          } else if (!/\brel\s*=/i.test(attrs)) {
            const end = start + target.index + target[0].length
            fix = { line: i, start: end, end, replacement: ' rel="noopener"' }
          }
          ctx.add({
            message: 'A link that opens a new tab without rel="noopener". Add it so the new page cannot reach this one.',
            line: i,
            col: m.index,
            hint: fix ? undefined : 'Add noopener to the rel attribute of this link.',
            fix,
          })
        })
      })
    },
  },
]
