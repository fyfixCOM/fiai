import { eachLine, matchAll } from './util.mjs'
import { declOf } from '../core/css.mjs'

const TARGET_SELECTOR =
  /(?:^|[\s,>+~])(?:button|a|input|select|summary)\b|\.(?:btn|button|chip|tab|icon|icon-btn|icon-button|close|toggle|checkbox|radio|menu-item|nav-item|social|pill|badge|link|action)\b/i
const HIDDEN_SELECTOR = /sr-only|visually-hidden|\.hidden\b/i
const SIZES = new Set(['height', 'min-height', 'width', 'min-width'])

function px(value) {
  const m = /^(\d+(?:\.\d+)?)px$/.exec(value.trim())
  return m ? Number(m[1]) : null
}

export const responsiveChecks = [
  {
    id: 'resp/fixed-width',
    rule: 'P-05',
    group: 'resp',
    severity: 'warning',
    langs: ['css', 'markup', 'clike'],
    summary: 'Fixed width wider than a small phone.',
    advice: 'Use max-width with a percentage, or a container query, so the layout can shrink.',
    run(ctx) {
      if (ctx.lang === 'css') {
        for (const block of ctx.blocks || []) {
          if (block.media.some((m) => /min-width/.test(m))) continue
          const d = declOf(block, 'width')
          if (!d) continue
          const value = px(d.value)
          if (value === null || value <= 320) continue
          ctx.add({
            message: `width: ${value}px is wider than a 320px screen. Use a fluid width with a max-width.`,
            line: d.line - 1,
            col: d.col - 1,
          })
        }
      }
      for (const cv of ctx.classValues) {
        matchAll(/(?<![\w-])w-\[(\d{3,})px\](?![\w-])/g, cv.text, (m) => {
          const value = Number(m[1])
          if (value <= 320) return
          ctx.add({
            message: `w-[${value}px] is wider than a 320px screen. Use a fluid width with a max-width.`,
            line: cv.line,
            col: cv.col + m.index,
          })
        })
      }
    },
  },
  {
    id: 'resp/small-type',
    rule: 'P-05',
    group: 'resp',
    severity: 'warning',
    langs: ['css', 'markup', 'clike'],
    summary: 'Font size below 14px.',
    advice: 'Use at least 14px for body text on small screens.',
    run(ctx) {
      if (ctx.lang === 'css') {
        for (const block of ctx.blocks || []) {
          const d = declOf(block, 'font-size')
          if (!d) continue
          const value = px(d.value)
          if (value === null || value >= 14) continue
          ctx.add({
            message: `font-size: ${value}px is too small to read on a phone. Use at least 14px, and rem so it scales with the user's setting.`,
            line: d.line - 1,
            col: d.col - 1,
          })
        }
      }
      for (const cv of ctx.classValues) {
        matchAll(/(?<![\w-])text-\[(\d+(?:\.\d+)?)px\](?![\w-])/g, cv.text, (m) => {
          const value = Number(m[1])
          if (value >= 14) return
          ctx.add({
            message: `text-[${value}px] is too small to read on a phone. Use at least 14px.`,
            line: cv.line,
            col: cv.col + m.index,
          })
        })
      }
    },
  },
  {
    id: 'resp/small-target',
    rule: 'P-05',
    group: 'resp',
    severity: 'warning',
    langs: ['css', 'markup', 'clike'],
    summary: 'Tap target smaller than 44px.',
    advice: 'Make the tap target at least 44px high and wide.',
    run(ctx) {
      if (ctx.lang === 'css') {
        for (const block of ctx.blocks || []) {
          if (!TARGET_SELECTOR.test(block.selector) || HIDDEN_SELECTOR.test(block.selector)) continue
          let reported = 0
          for (const d of block.decls) {
            if (!SIZES.has(d.name) || reported >= 2) continue
            const value = px(d.value)
            if (value === null || value === 0 || value >= 44) continue
            reported++
            ctx.add({
              message: `${d.name}: ${value}px on "${block.selector}" is under the 44px minimum for a tap target.`,
              line: d.line - 1,
              col: d.col - 1,
            })
          }
        }
      }
      for (const cv of ctx.classValues) {
        if (!/(?<![\w-])(?:btn|button|icon|chip|tab|close|toggle)(?![\w-])/i.test(cv.text)) continue
        if (/(?<![\w-])min-h-\[(?:4[4-9]|[5-9]\d|\d{3})px\]/.test(cv.text)) continue
        matchAll(/(?<![\w-])([hw])-(\d{1,2})(?![\w-])/g, cv.text, (m) => {
          if (Number(m[2]) >= 11) return
          ctx.add({
            message: `${m[0]} is ${Number(m[2]) * 4}px, under the 44px minimum for a tap target. Use ${m[1]}-11 or larger.`,
            line: cv.line,
            col: cv.col + m.index,
          })
        })
      }
    },
  },
  {
    id: 'resp/viewport-height',
    rule: 'P-05',
    group: 'resp',
    severity: 'info',
    langs: ['css', 'markup', 'clike'],
    summary: '100vh, which is taller than the visible area on mobile browsers.',
    advice: 'Use 100dvh, or min-height with svh, so mobile browser bars do not cut the content.',
    run(ctx) {
      if (ctx.lang === 'css') {
        eachLine(ctx, (line, i) => {
          matchAll(/(?:min-)?height\s*:\s*100vh\b/g, line.code, (m) => {
            const idx = m[0].indexOf('100vh')
            ctx.add({
              message: '100vh is taller than the visible area in mobile browsers. Use 100dvh, or min-height with svh.',
              line: i,
              col: m.index,
              fix: {
                line: i,
                start: m.index + idx,
                end: m.index + idx + 5,
                replacement: '100dvh',
                description: 'Replace 100vh with 100dvh',
              },
            })
          })
        })
      }
      for (const cv of ctx.classValues) {
        matchAll(/(?<![\w-])h-screen(?![\w-])/g, cv.text, (m) =>
          ctx.add({
            message: 'h-screen is taller than the visible area in mobile browsers. Use h-dvh or min-h-dvh.',
            line: cv.line,
            col: cv.col + m.index,
          }),
        )
      }
    },
  },
  {
    id: 'resp/hover-only',
    rule: 'P-06',
    group: 'resp',
    severity: 'warning',
    langs: ['css', 'markup', 'clike'],
    summary: 'Content that appears only on hover.',
    advice: 'Show the content on focus and on tap as well as on hover.',
    run(ctx) {
      for (const cv of ctx.classValues) {
        const hidden = /(?<![\w-])(?:hidden|opacity-0)(?![\w-])/.test(cv.text)
        const reveal = /(?<![\w-])(?:group-)?hover:(?:block|flex|inline|grid|opacity-100)(?![\w-])/.test(cv.text)
        const focus = /(?<![\w-])(?:group-)?focus(?:-within)?:/.test(cv.text)
        if (!hidden || !reveal || focus) continue
        ctx.add({
          message: 'Content that appears only on hover. A phone has no hover; show it, or reveal it on focus and tap too.',
          line: cv.line,
          col: cv.col,
        })
      }
      if (ctx.lang !== 'css') return
      const all = ctx.codeAll()
      if (/:focus(?:-within|-visible)?\b/.test(all)) return
      for (const block of ctx.blocks || []) {
        if (!/:hover\b/.test(block.selector)) continue
        const reveals = block.decls.some(
          (d) =>
            (d.name === 'display' && !/none/.test(d.value)) ||
            (d.name === 'opacity' && Number(d.value) >= 1) ||
            (d.name === 'visibility' && /visible/.test(d.value)),
        )
        if (!reveals) continue
        ctx.add({
          message: `"${block.selector}" reveals content on hover with no focus rule in this file. Add :focus-within, or make it always visible.`,
          line: block.line - 1,
          col: 0,
        })
      }
    },
  },
]

export const perfChecks = [
  {
    id: 'perf/img-no-size',
    rule: 'P-08',
    group: 'perf',
    severity: 'warning',
    langs: ['markup', 'clike'],
    summary: 'Image with no intrinsic size, which shifts the layout while loading.',
    advice: 'Add width and height (or an aspect ratio) so the layout does not shift.',
    run(ctx) {
      const re = /<img\b([^>]*)>/gi
      eachLine(ctx, (line, i) => {
        matchAll(re, line.markup, (m) => {
          const attrs = m[1]
          if (/\bwidth\s*=/.test(attrs) && /\bheight\s*=/.test(attrs)) return
          if (/aspect-ratio|aspect-/.test(attrs)) return
          ctx.add({
            message: 'An image with no width and height. The layout shifts while it loads. Add both, or an aspect ratio.',
            line: i,
            col: m.index,
          })
        })
      })
    },
  },
  {
    id: 'perf/blocking-script',
    rule: 'P-08',
    group: 'perf',
    severity: 'warning',
    langs: ['markup', 'clike'],
    summary: 'External script that blocks rendering.',
    advice: 'Add defer or async, or move the script to the end of the body.',
    run(ctx) {
      const re = /<script\b([^>]*)>/gi
      eachLine(ctx, (line, i) => {
        matchAll(re, line.markup, (m) => {
          const attrs = m[1]
          if (!/\bsrc\s*=/.test(attrs)) return
          if (/\b(?:defer|async)\b/.test(attrs) || /\btype\s*=\s*["']module["']/.test(attrs)) return
          ctx.add({
            message: 'A script that blocks rendering. Add defer or async, or load it after the page is ready.',
            line: i,
            col: m.index,
          })
        })
      })
    },
  },
]
