import { eachLine, eachSegment, matchAll, eachCopy } from './util.mjs'
import { familyOf, isNeutral, parseColor, toHex } from '../core/color.mjs'

const UI_LANGS = ['css', 'markup', 'clike']

const AI_FAMILIES = new Set(['cyan', 'blue', 'indigo', 'violet', 'purple', 'pink'])
const COLOR_TOKEN =
  /#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)|\b(?:blue|indigo|violet|purple|fuchsia|pink|cyan|magenta)\b/gi
const GRADIENT_TAIL = /(from|via|to)-(indigo|violet|purple|blue|fuchsia|pink|cyan)-(?:300|400|500|600|700)(?![\w-])/g

function familiesIn(text) {
  const out = new Set()
  for (const m of text.matchAll(COLOR_TOKEN)) {
    const c = parseColor(m[0])
    if (c) out.add(familyOf(c))
  }
  return out
}

function isDefaultGradient(families) {
  const ai = [...families].filter((f) => AI_FAMILIES.has(f))
  const cool = ai.some((f) => f === 'blue' || f === 'indigo' || f === 'cyan')
  const warm = ai.some((f) => f === 'violet' || f === 'purple' || f === 'pink')
  return (cool && warm) || ai.length >= 3
}

function isGlow(value) {
  const lengths = [...value.matchAll(/(\d+(?:\.\d+)?)px/g)].map((m) => Number(m[1]))
  if (!lengths.some((n) => n >= 16)) return false
  for (const m of value.matchAll(/#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)/g)) {
    const c = parseColor(m[0])
    if (c && !isNeutral(c)) return true
  }
  return false
}

const DEFAULT_FONTS = new Set([
  'inter',
  'roboto',
  'arial',
  'helvetica',
  'system-ui',
  '-apple-system',
  'segoe ui',
  'sans-serif',
  'open sans',
  'lato',
  'montserrat',
  'poppins',
])

export const uiChecks = [
  {
    id: 'ui/default-gradient',
    rule: 'F-05',
    group: 'ui',
    severity: 'warning',
    langs: UI_LANGS,
    summary: 'Blue-to-purple gradient, the default look.',
    advice: 'Take the colours from the direction file. If a gradient has a job, say what it separates.',
    run(ctx) {
      if (ctx.lang === 'css') {
        eachLine(ctx, (line, i) => {
          matchAll(/(?:linear|radial|conic)-gradient\s*\(([^;]*)\)/gi, line.code, (m) => {
            if (!isDefaultGradient(familiesIn(m[1]))) return
            ctx.add({
              message:
                'Blue-to-purple gradient, the default look. Take the colors from the direction file, or keep it and record the reason.',
              line: i,
              col: m.index,
            })
          })
        })
      }
      for (const cv of ctx.classValues) {
        const hits = [...cv.text.matchAll(GRADIENT_TAIL)]
        if (hits.length < 2) continue
        const roles = new Set(hits.map((h) => h[1]))
        const fams = new Set(hits.map((h) => h[2]))
        if (!roles.has('from') || !(roles.has('to') || roles.has('via'))) continue
        if (![...fams].some((f) => f === 'indigo' || f === 'violet' || f === 'purple' || f === 'fuchsia')) continue
        ctx.add({
          message:
            'Blue-to-purple gradient classes, the default look. Take the colors from the direction file, or keep it and record the reason.',
          line: cv.line,
          col: cv.col,
        })
      }
    },
  },
  {
    id: 'ui/glass-stack',
    rule: 'F-05',
    group: 'ui',
    severity: 'warning',
    langs: UI_LANGS,
    summary: 'Backdrop blur on many surfaces in one file.',
    advice: 'Keep blur on one surface at most, where it separates layers. Use a solid surface elsewhere.',
    run(ctx) {
      const hits = []
      if (ctx.lang === 'css') {
        eachLine(ctx, (line, i) => {
          matchAll(/(?:-webkit-)?backdrop-filter\s*:/g, line.code, (m) => hits.push({ line: i, col: m.index }))
        })
      }
      for (const cv of ctx.classValues) {
        matchAll(/(?<![\w-])backdrop-blur(?![\w-])/g, cv.text, (m) => hits.push({ line: cv.line, col: cv.col + m.index }))
      }
      if (hits.length >= 3) {
        ctx.add({
          message: `Backdrop blur used ${hits.length} times in this file. When every surface is glass, nothing is in front.`,
          line: hits[0].line,
          col: hits[0].col,
        })
      }
    },
  },
  {
    id: 'ui/glow-stack',
    rule: 'F-05',
    group: 'ui',
    severity: 'warning',
    langs: UI_LANGS,
    summary: 'Coloured glow on many elements in one file.',
    advice: 'Remove the glow, or keep it on the single element that should attract the eye.',
    run(ctx) {
      const hits = []
      if (ctx.lang === 'css') {
        eachLine(ctx, (line, i) => {
          matchAll(/(?:box-shadow|text-shadow|filter)\s*:\s*([^;}]+)/g, line.code, (m) => {
            if (isGlow(m[1])) hits.push({ line: i, col: m.index })
          })
        })
      }
      for (const cv of ctx.classValues) {
        matchAll(/(?<![\w-])(?:shadow-\[[^\]]*\]|drop-shadow-\[[^\]]*\]|blur-(?:2xl|3xl))(?![\w-])/g, cv.text, (m) =>
          hits.push({ line: cv.line, col: cv.col + m.index }),
        )
      }
      if (hits.length >= 3) {
        ctx.add({
          message: `Coloured glow or decorative blur used ${hits.length} times in this file. Glow on everything emphasises nothing.`,
          line: hits[0].line,
          col: hits[0].col,
        })
      }
    },
  },
  {
    id: 'ui/pill-radius',
    rule: 'F-05',
    group: 'ui',
    severity: 'info',
    langs: UI_LANGS,
    summary: 'Full-radius corners on many elements in one file.',
    advice: 'Use the radius from the direction file. Keep the full pill for tags and small controls.',
    run(ctx) {
      const hits = []
      if (ctx.lang === 'css') {
        eachLine(ctx, (line, i) => {
          matchAll(/border-radius\s*:\s*(?:9999px|999px|50%|100vmax)\b/g, line.code, (m) =>
            hits.push({ line: i, col: m.index }),
          )
        })
      }
      for (const cv of ctx.classValues) {
        matchAll(/(?<![\w-])rounded-full(?![\w-])/g, cv.text, (m) => hits.push({ line: cv.line, col: cv.col + m.index }))
      }
      if (hits.length >= 6) {
        ctx.add({
          message: `Full-radius corners used ${hits.length} times in this file. Circles and avatars are fine; check the rest for a reason.`,
          line: hits[0].line,
          col: hits[0].col,
        })
      }
    },
  },
  {
    id: 'ui/grid-bg',
    rule: 'F-05',
    group: 'ui',
    severity: 'info',
    langs: UI_LANGS,
    summary: 'Grid or dot pattern used as a background.',
    advice: 'Remove the pattern. A plain surface with good type reads better.',
    run(ctx) {
      if (ctx.lang === 'css') {
        eachLine(ctx, (line, i) => {
          matchAll(/background(?:-image)?\s*:\s*([^;}]+)/g, line.code, (m) => {
            const value = m[1]
            const gradients = (value.match(/(?:linear|radial)-gradient\(/g) || []).length
            const isGrid =
              /repeating-linear-gradient/.test(value) ||
              gradients >= 2 ||
              (/radial-gradient\(circle/.test(value) && /\d+px\s+\d+px/.test(value))
            if (!isGrid) return
            ctx.add({
              message: 'Grid or dot pattern in the background. Keep it only if it carries meaning, and record the reason.',
              line: i,
              col: m.index,
            })
          })
        })
      }
      for (const cv of ctx.classValues) {
        matchAll(/(?<![\w-])(?:bg-grid|grid-pattern|dot-grid|dot-pattern|bg-\[(?:linear|radial)-gradient)(?![\w-])/g, cv.text, (m) =>
          ctx.add({
            message: 'Grid or dot pattern in the background. Keep it only if it carries meaning, and record the reason.',
            line: cv.line,
            col: cv.col + m.index,
          }),
        )
      }
    },
  },
  {
    id: 'ui/sparkle-icon',
    rule: 'F-06',
    group: 'ui',
    severity: 'warning',
    langs: UI_LANGS,
    summary: 'Sparkle, wand, or robot used as an AI ornament.',
    advice: 'Use an icon that means something in the product, or none.',
    run(ctx) {
      const icon = /<\s*(Sparkles?|Wand2|WandSparkles|MagicWand|Bot|BrainCircuit|BrainCog|Stars)\b/g
      const markup =
        /(?:fa-(?:wand-magic-sparkles|robot|magic|star)\b|data-icon=["'](?:sparkles?|robot|wand)["']|icon-(?:sparkle|robot|wand)\b)/g
      const emoji = /✨|🪄|🤖|🌟|⭐|🎩/u
      eachLine(ctx, (line, i) => {
        matchAll(icon, line.markup, (m) =>
          ctx.add({
            message: `"${m[0].replace(/[<>\s]/g, '')}" is an AI ornament, not a feature. Use it only where it is the real affordance, and say why.`,
            line: i,
            col: m.index,
          }),
        )
        matchAll(markup, line.markup, (m) =>
          ctx.add({
            message: 'Sparkle, wand, or robot icon used as an AI ornament. Use it only where it is the real affordance, and say why.',
            line: i,
            col: m.index,
          }),
        )
      })
      eachCopy(ctx, (seg, line, i) => {
        const m = emoji.exec(seg.text)
        if (!m) return
        ctx.add({
          message: 'Sparkle or robot emoji as decoration. Say what the thing does instead.',
          line: i,
          col: seg.start + m.index,
        })
      })
    },
  },
  {
    id: 'ui/fake-terminal',
    rule: 'F-04',
    group: 'ui',
    severity: 'warning',
    langs: UI_LANGS,
    summary: 'Fake terminal or typed command presented as the product.',
    advice: 'Show the real product. A terminal is not the interface.',
    run(ctx) {
      eachCopy(ctx, (seg, line, i) => {
        const m = /(^|\s)\$\s+(npm|yarn|pnpm|npx|git|curl|docker|pip|brew)\b/.exec(seg.text)
        if (!m) return
        ctx.add({
          message: 'A shell prompt in the copy. Show the real output of the real command, or the product itself.',
          line: i,
          col: seg.start + m.index + m[1].length,
        })
      })
      const classes = ctx.classValues.map((c) => c.text).join(' ')
      const hasShell = /\b(?:terminal|console|shell|cmd)\b/i.test(classes)
      const hasTyping = /\b(?:typing|typewriter|caret|cursor-blink|animate-)/i.test(classes)
      if (hasShell && hasTyping) {
        const first = ctx.classValues[0]
        ctx.add({
          message: 'A terminal-style box with a typing animation. That is a prop, not the product. Show the real thing, or record the reason.',
          line: first ? first.line : 0,
          col: first ? first.col : 0,
        })
      }
    },
  },
  {
    id: 'ui/uniform-cards',
    rule: 'S-03',
    group: 'ui',
    severity: 'info',
    langs: ['markup', 'clike'],
    summary: 'The same card class repeated many times in one file.',
    advice: 'Vary the content and the weight: one lead item, the rest smaller.',
    run(ctx) {
      const counts = new Map()
      for (const cv of ctx.classValues) {
        const text = cv.text.trim().replace(/\s+/g, ' ')
        if (text.split(' ').length < 3) continue
        if (!/\b(?:card|tile|feature|item|plan|price|testimonial|stat|benefit|service|step)\b/i.test(text)) continue
        const entry = counts.get(text) || { n: 0, line: cv.line, col: cv.col }
        entry.n++
        counts.set(text, entry)
      }
      for (const entry of counts.values()) {
        if (entry.n < 6) continue
        ctx.add({
          message: `The same card class is used ${entry.n} times in this file. Repetition is not rhythm; vary the composition.`,
          line: entry.line,
          col: entry.col,
        })
      }
    },
  },
  {
    id: 'ui/default-font',
    rule: 'S-04',
    group: 'ui',
    severity: 'info',
    langs: UI_LANGS,
    summary: 'Default typeface without a recorded decision.',
    advice: 'Choose a typeface in the direction file, or record why the default is the right one.',
    run(ctx) {
      const declared = ctx.direction.types
      const seen = new Map()
      const note = (name, line, col) => {
        const key = name.toLowerCase()
        if (!DEFAULT_FONTS.has(key) || declared.has(key) || seen.has(key)) return
        seen.set(key, { line, col })
      }
      if (ctx.lang === 'css') {
        eachLine(ctx, (line, i) => {
          matchAll(/font-family\s*:\s*([^;}]+)/gi, line.code, (m) => {
            const first = m[1].split(',')[0].trim().replace(/['"]/g, '')
            if (first) note(first, i, m.index)
          })
        })
      }
      eachLine(ctx, (line, i) => {
        matchAll(/fontFamily\s*:\s*['"`]([^'"`]+)['"`]/g, line.plain, (m) => {
          const first = m[1].split(',')[0].trim()
          if (first) note(first, i, m.index)
        })
      })
      for (const cv of ctx.classValues) {
        matchAll(/(?<![\w-])font-(sans|inter|roboto)(?![\w-])/g, cv.text, (m) =>
          note(m[1] === 'sans' ? 'sans-serif' : m[1], cv.line, cv.col + m.index),
        )
      }
      for (const [name, pos] of seen) {
        ctx.add({
          message: ctx.direction.exists
            ? `Typeface "${name}" is not in the direction file. Record the choice there, or use the declared typeface.`
            : `Typeface "${name}" is a default. Record the choice in the direction file so it is a decision.`,
          line: pos.line,
          col: pos.col,
        })
      }
    },
  },
  {
    id: 'ui/palette-drift',
    rule: 'S-05',
    group: 'ui',
    severity: 'info',
    langs: UI_LANGS,
    summary: 'Hard-coded color outside the palette in the direction file.',
    advice: 'Use a palette colour, or add the colour to the direction file with its role.',
    run(ctx) {
      const allowed = ctx.project.palette
      if (!ctx.project.hasPalette || !allowed || allowed.size === 0) return
      const seen = new Map()
      const consider = (token, line, col) => {
        const c = parseColor(token)
        if (!c) return
        const hex = toHex(c)
        if (allowed.has(hex) || seen.has(hex)) return
        seen.set(hex, { line, col })
      }
      const scan = (text, line, offset) => {
        matchAll(/#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)/g, text, (m) => consider(m[0], line, offset + m.index))
      }
      if (ctx.lang === 'css') {
        eachLine(ctx, (line, i) => {
          if (/url\(/.test(line.code)) return
          scan(line.code, i, 0)
        })
      }
      for (const cv of ctx.classValues) {
        matchAll(/\[#([0-9a-fA-F]{3,8})\]/g, cv.text, (m) => consider(`#${m[1]}`, cv.line, cv.col + m.index))
      }
      eachSegment(ctx, ['attr'], (seg, line, i) => {
        if (seg.attr === 'style') scan(seg.text, i, seg.start)
      })
      for (const [hex, pos] of [...seen].slice(0, 5)) {
        ctx.add({
          message: `${hex} is not in the palette. Use a palette token, add it to palette.allow, or record the reason.`,
          line: pos.line,
          col: pos.col,
        })
      }
    },
  },
  {
    id: 'ui/infinite-animation',
    rule: 'P-07',
    group: 'ui',
    severity: 'warning',
    langs: UI_LANGS,
    summary: 'Animation that loops forever.',
    advice: 'Let the animation finish, or loop only while the user is waiting.',
    run(ctx) {
      let count = 0
      if (ctx.lang === 'css') {
        eachLine(ctx, (line, i) => {
          matchAll(/animation(?:-name)?\s*:[^;}]*\binfinite\b/g, line.code, (m) => {
            if (count++ < 3) ctx.add({ message: 'An animation that never ends. Make it finite, or tie it to a state.', line: i, col: m.index })
          })
        })
      }
      for (const cv of ctx.classValues) {
        matchAll(/(?<![\w-])animate-(?:spin|ping|pulse|bounce)(?![\w-])/g, cv.text, (m) => {
          if (count++ < 3) {
            ctx.add({
              message: 'A looping animation class. Use it for real loading or status, not as decoration.',
              line: cv.line,
              col: cv.col + m.index,
            })
          }
        })
      }
    },
  },
  {
    id: 'ui/dead-link',
    rule: 'F-03',
    group: 'ui',
    severity: 'error',
    langs: ['markup', 'clike'],
    summary: 'Link with no destination.',
    advice: 'Point the link at a real destination, or make it a button if it acts.',
    run(ctx) {
      const re = /<(?:a|Link)\b[^>]*?\b(?:href|to)\s*=\s*(?:"([^"]*)"|'([^']*)'|\{?\s*['"`]([^'"`]*)['"`]\s*\}?)[^>]*>/gi
      eachLine(ctx, (line, i) => {
        matchAll(re, line.markup, (m) => {
          const target = (m[1] ?? m[2] ?? m[3] ?? '').trim()
          if (target !== '' && target !== '#' && !/^javascript:\s*(?:void\(0\)|;)?$/.test(target)) return
          ctx.add({
            message: 'A link that goes nowhere. Give it a real destination, or remove it.',
            line: i,
            col: m.index,
          })
        })
      })
    },
  },
  {
    id: 'ui/noop-handler',
    rule: 'F-03',
    group: 'ui',
    severity: 'error',
    langs: ['markup', 'clike'],
    summary: 'Event handler that does nothing.',
    advice: 'Wire the handler to real behaviour, or remove the control.',
    run(ctx) {
      const re =
        /\bon(?:Click|Submit|Change|Input|Press)\s*=\s*\{?\s*(?:\(\s*\w*\s*\)\s*=>\s*)?(?:console\.(?:log|debug|info)\s*\(|noop\b|undefined\b|null\b|\{\s*\})/g
      const preventOnly = /\bon(?:Click|Submit)\s*=\s*\{\s*\(\s*\w*\s*\)\s*=>\s*\w+\.preventDefault\(\)\s*\}/g
      eachLine(ctx, (line, i) => {
        for (const pattern of [re, preventOnly]) {
          matchAll(pattern, line.markup, (m) =>
            ctx.add({
              message: 'A handler that does nothing. Wire the real behaviour, or remove the control.',
              line: i,
              col: m.index,
            }),
          )
        }
      })
    },
  },
]
