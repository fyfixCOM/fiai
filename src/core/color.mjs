// Color parsing and WCAG contrast math. Everything here works on opaque or
// alpha colors in the sRGB space, which is what CSS and Tailwind use.

const NAMED = {
  white: '#ffffff',
  black: '#000000',
  red: '#ff0000',
  green: '#008000',
  blue: '#0000ff',
  yellow: '#ffff00',
  orange: '#ffa500',
  purple: '#800080',
  violet: '#ee82ee',
  indigo: '#4b0082',
  pink: '#ffc0cb',
  fuchsia: '#ff00ff',
  magenta: '#ff00ff',
  cyan: '#00ffff',
  aqua: '#00ffff',
  lime: '#00ff00',
  teal: '#008080',
  navy: '#000080',
  maroon: '#800000',
  olive: '#808000',
  silver: '#c0c0c0',
  gray: '#808080',
  grey: '#808080',
  lightgray: '#d3d3d3',
  lightgrey: '#d3d3d3',
  darkgray: '#a9a9a9',
  darkgrey: '#a9a9a9',
  dimgray: '#696969',
  dimgrey: '#696969',
  slategray: '#708090',
  slategrey: '#708090',
  whitesmoke: '#f5f5f5',
  gainsboro: '#dcdcdc',
  ghostwhite: '#f8f8ff',
  aliceblue: '#f0f8ff',
  azure: '#f0ffff',
  ivory: '#fffff0',
  beige: '#f5f5dc',
  linen: '#faf0e6',
  snow: '#fffafa',
  seashell: '#fff5ee',
  floralwhite: '#fffaf0',
  mintcream: '#f5fffa',
  honeydew: '#f0fff0',
  lavender: '#e6e6fa',
  lightyellow: '#ffffe0',
  lightblue: '#add8e6',
  skyblue: '#87ceeb',
  deepskyblue: '#00bfff',
  dodgerblue: '#1e90ff',
  royalblue: '#4169e1',
  steelblue: '#4682b4',
  darkblue: '#00008b',
  midnightblue: '#191970',
  lightgreen: '#90ee90',
  darkgreen: '#006400',
  forestgreen: '#228b22',
  seagreen: '#2e8b57',
  limegreen: '#32cd32',
  gold: '#ffd700',
  goldenrod: '#daa520',
  khaki: '#f0e68c',
  wheat: '#f5deb3',
  tan: '#d2b48c',
  brown: '#a52a2a',
  chocolate: '#d2691e',
  coral: '#ff7f50',
  tomato: '#ff6347',
  salmon: '#fa8072',
  crimson: '#dc143c',
  darkred: '#8b0000',
  firebrick: '#b22222',
  plum: '#dda0dd',
  orchid: '#da70d6',
  thistle: '#d8bfd8',
  turquoise: '#40e0d0',
  rebeccapurple: '#663399',
}

export function parseColor(input) {
  if (!input) return null
  let s = String(input).trim().toLowerCase()
  if (s === 'transparent') return { r: 0, g: 0, b: 0, a: 0 }
  if (NAMED[s]) s = NAMED[s]
  if (s[0] === '#') return parseHex(s)
  let m = /^rgba?\(([^)]*)\)$/.exec(s)
  if (m) return parseRgb(m[1])
  m = /^hsla?\(([^)]*)\)$/.exec(s)
  if (m) return parseHsl(m[1])
  return null
}

function parseHex(s) {
  const m = /^#([0-9a-f]{3,8})$/.exec(s)
  if (!m) return null
  let h = m[1]
  if (h.length === 3 || h.length === 4) h = h.split('').map((c) => c + c).join('')
  if (h.length !== 6 && h.length !== 8) return null
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16),
    a: h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1,
  }
}

function splitArgs(s) {
  const [main, alpha] = s.split('/')
  const parts = main.trim().split(/[\s,]+/).filter(Boolean)
  if (alpha !== undefined) parts.push(alpha.trim())
  return parts
}

function channel(v) {
  if (v === undefined) return NaN
  return v.endsWith('%') ? (parseFloat(v) / 100) * 255 : parseFloat(v)
}

function alphaOf(v) {
  if (v === undefined) return 1
  const a = v.endsWith('%') ? parseFloat(v) / 100 : parseFloat(v)
  return Number.isNaN(a) ? 1 : Math.max(0, Math.min(1, a))
}

function parseRgb(args) {
  const p = splitArgs(args)
  if (p.length < 3) return null
  const r = channel(p[0])
  const g = channel(p[1])
  const b = channel(p[2])
  if ([r, g, b].some((v) => Number.isNaN(v))) return null
  return { r: clamp(r), g: clamp(g), b: clamp(b), a: alphaOf(p[3]) }
}

function parseHsl(args) {
  const p = splitArgs(args)
  if (p.length < 3) return null
  let h = parseFloat(p[0])
  if (p[0].endsWith('turn')) h *= 360
  else if (p[0].endsWith('rad')) h = (h * 180) / Math.PI
  const s = parseFloat(p[1]) / 100
  const l = parseFloat(p[2]) / 100
  if ([h, s, l].some((v) => Number.isNaN(v))) return null
  const rgb = hslToRgb(((h % 360) + 360) % 360, clamp01(s), clamp01(l))
  return { ...rgb, a: alphaOf(p[3]) }
}

function clamp(v) {
  return Math.max(0, Math.min(255, Math.round(v)))
}

function clamp01(v) {
  return Math.max(0, Math.min(1, v))
}

export function hslToRgb(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = l - c / 2
  let r = 0
  let g = 0
  let b = 0
  if (h < 60) [r, g, b] = [c, x, 0]
  else if (h < 120) [r, g, b] = [x, c, 0]
  else if (h < 180) [r, g, b] = [0, c, x]
  else if (h < 240) [r, g, b] = [0, x, c]
  else if (h < 300) [r, g, b] = [x, 0, c]
  else [r, g, b] = [c, 0, x]
  return { r: clamp((r + m) * 255), g: clamp((g + m) * 255), b: clamp((b + m) * 255) }
}

export function rgbToHsl({ r, g, b }) {
  const rn = r / 255
  const gn = g / 255
  const bn = b / 255
  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const l = (max + min) / 2
  const d = max - min
  if (d === 0) return { h: 0, s: 0, l }
  const s = d / (1 - Math.abs(2 * l - 1))
  let h
  if (max === rn) h = 60 * (((gn - bn) / d) % 6)
  else if (max === gn) h = 60 * ((bn - rn) / d + 2)
  else h = 60 * ((rn - gn) / d + 4)
  return { h: (h + 360) % 360, s, l }
}

function luminanceChannel(v) {
  const c = v / 255
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
}

export function luminance(c) {
  return 0.2126 * luminanceChannel(c.r) + 0.7152 * luminanceChannel(c.g) + 0.0722 * luminanceChannel(c.b)
}

export function contrastRatio(a, b) {
  const la = luminance(a)
  const lb = luminance(b)
  const hi = Math.max(la, lb)
  const lo = Math.min(la, lb)
  return (hi + 0.05) / (lo + 0.05)
}

// Paint fg over bg, both in sRGB, as a browser would with a plain alpha.
export function composite(fg, bg) {
  const a = fg.a ?? 1
  if (a >= 1) return { r: fg.r, g: fg.g, b: fg.b, a: 1 }
  return {
    r: clamp(fg.r * a + bg.r * (1 - a)),
    g: clamp(fg.g * a + bg.g * (1 - a)),
    b: clamp(fg.b * a + bg.b * (1 - a)),
    a: 1,
  }
}

export function toHex(c) {
  const h = (v) => clamp(v).toString(16).padStart(2, '0')
  return `#${h(c.r)}${h(c.g)}${h(c.b)}`
}

// A colour is neutral when its channels are close enough that it reads as
// grey. The tolerance covers the tinted greys of the common palettes, such
// as Tailwind gray-400 (#9ca3af), and stops short of slate.
export function isNeutral(c) {
  return Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b) <= 24
}

// The families that make up the default look, by hue.
export function familyOf(c) {
  if (isNeutral(c)) return 'neutral'
  const { h, s } = rgbToHsl(c)
  if (s < 0.22) return 'neutral'
  if (h >= 180 && h < 200) return 'cyan'
  if (h >= 200 && h < 250) return 'blue'
  if (h >= 250 && h < 265) return 'indigo'
  if (h >= 265 && h < 280) return 'violet'
  if (h >= 280 && h < 300) return 'purple'
  if (h >= 300 && h < 345) return 'pink'
  return 'other'
}
