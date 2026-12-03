// Builds the browser playground: one self-contained HTML file with the
// scanner bundled into it. It is generated, so it is written by "fiai
// build" and never edited by hand.

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { bundle } from './bundler.mjs'
import { VERSION } from './meta.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))

export function renderPlayground() {
  const file = path.join(HERE, 'playground', 'template.html')
  const template = fs.readFileSync(file, 'utf8')
  if (!template.includes('/*__FIAI_BUNDLE__*/')) {
    throw new Error('src/playground/template.html has no bundle placeholder.')
  }
  // A closing script tag inside the bundle would end the inline script early.
  const script = bundle().replace(/<\/script/gi, '<\\/script')
  return template
    .replace('/*__FIAI_BUNDLE__*/', () => script)
    .replace('__FIAI_VERSION__', () => VERSION)
}
