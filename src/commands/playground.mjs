import fs from 'node:fs'
import path from 'node:path'
import { packageRoot } from '../build.mjs'
import { renderPlayground } from '../playground.mjs'
import { out } from '../term.mjs'

export async function run({ flags, cwd }) {
  if (flags.out) {
    if (typeof flags.out !== 'string') throw new Error('Give a file after --out, for example --out playground.html.')
    const abs = path.resolve(cwd, flags.out)
    const html = renderPlayground()
    fs.mkdirSync(path.dirname(abs), { recursive: true })
    fs.writeFileSync(abs, html)
    out(`Wrote ${flags.out} (${Math.round(html.length / 1024)} KB). Open it in a browser; it needs no server and no network.\n`)
    return 0
  }
  const file = path.join(packageRoot(), 'playground', 'index.html')
  out(
    [
      'The playground is one self-contained page:',
      `  ${file}`,
      '',
      'Open it in a browser. To write a copy somewhere else, run "fiai playground --out <file>".',
      '',
    ].join('\n'),
  )
  return 0
}
