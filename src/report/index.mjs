import { renderText } from './text.mjs'
import { renderJson } from './json.mjs'
import { renderSarif } from './sarif.mjs'
import { renderMarkdown } from './markdown.mjs'
import { renderGithub } from './github.mjs'

const RENDERERS = {
  text: renderText,
  json: renderJson,
  sarif: renderSarif,
  markdown: renderMarkdown,
  github: renderGithub,
}

export const FORMATS = Object.keys(RENDERERS)

export function render(result, format = 'text') {
  const fn = RENDERERS[format]
  if (!fn) throw new Error(`Unknown format "${format}". Use one of: ${FORMATS.join(', ')}.`)
  return fn(result)
}
