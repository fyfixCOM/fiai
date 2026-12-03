import fs from 'node:fs'
import path from 'node:path'
import { checkVerdict, renderVerdict, verdictTemplate } from '../core/verdict.mjs'
import { out } from '../term.mjs'

async function readStdin() {
  const chunks = []
  for await (const chunk of process.stdin) chunks.push(chunk)
  return Buffer.concat(chunks).toString('utf8')
}

export async function run({ flags, positional, cwd }) {
  if (flags.template) {
    out(verdictTemplate())
    return 0
  }
  const file = positional[0]
  let text
  if (!file || file === '-') {
    if (process.stdin.isTTY) throw new Error('Give a file, or pipe the report on standard input.')
    text = await readStdin()
  } else {
    const abs = path.resolve(cwd, file)
    try {
      text = fs.readFileSync(abs, 'utf8')
    } catch (err) {
      throw new Error(`Cannot read ${file}: ${err.code === 'ENOENT' ? 'file not found' : err.message}`)
    }
  }
  const result = checkVerdict(text)
  out(flags.json ? JSON.stringify(result, null, 2) + '\n' : renderVerdict(result))
  return result.valid ? 0 : 1
}
