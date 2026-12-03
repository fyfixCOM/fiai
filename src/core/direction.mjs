// The direction file on disk. The parsing is in direction-data.mjs; this
// file only reads the file.

import fs from 'node:fs'
import path from 'node:path'
import { buildDirection } from './direction-data.mjs'

export { parseSimpleYaml } from './frontmatter.mjs'

export function loadDirection(root, config) {
  const file = path.join(root, config.direction)
  if (!fs.existsSync(file)) {
    return {
      path: config.direction,
      exists: false,
      data: {},
      palette: new Set(),
      types: new Set(),
      language: null,
      voice: null,
    }
  }
  return buildDirection(fs.readFileSync(file, 'utf8'), config.direction)
}
