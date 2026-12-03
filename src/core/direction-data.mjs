// The direction file as data. A product's point of view is Markdown with
// YAML front matter; only the front matter is read here, and only as data.

import { parseColor, toHex } from './color.mjs'
import { parseSimpleYaml } from './frontmatter.mjs'

export function buildDirection(src, file = 'fiai.direction.md') {
  const result = {
    path: file,
    exists: true,
    data: {},
    palette: new Set(),
    types: new Set(),
    language: null,
    voice: null,
  }
  const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(src)
  if (!m) return result
  const data = parseSimpleYaml(m[1])
  result.data = data
  if (data.palette && typeof data.palette === 'object') {
    for (const value of Object.values(data.palette)) {
      if (typeof value !== 'string') continue
      const c = parseColor(value)
      if (c) result.palette.add(toHex(c))
    }
  }
  if (data.type && typeof data.type === 'object') {
    for (const value of Object.values(data.type)) {
      if (typeof value === 'string') result.types.add(value.trim().toLowerCase())
    }
  }
  if (typeof data.language === 'string') result.language = data.language.toLowerCase()
  if (typeof data.voice === 'string') result.voice = data.voice
  return result
}
