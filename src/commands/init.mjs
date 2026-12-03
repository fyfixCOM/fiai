import fs from 'node:fs'
import path from 'node:path'
import readline from 'node:readline/promises'
import { stdin, stdout } from 'node:process'
import { PROFILES } from '../core/config.mjs'
import { EMPTY_LEDGER } from '../core/evidence.mjs'
import { out } from '../term.mjs'

const STARTER_DIRECTION = `---
name: [product name]
voice: [how the product talks: plain, warm, technical]
audience: [who reads this]
language: en
palette:
  surface: "#ffffff"
  ink: "#111111"
  accent: "#000000"
type:
  display: [display typeface]
  text: [text typeface]
motion: subtle
---

# Direction

Fill this in before visual work. The scanner reads the front matter; the agent reads all of it.

- What the product is, in one sentence.
- What it must never feel like.
- One detail that could only belong to this product.
`

export async function run({ flags, cwd }) {
  const root = path.resolve(cwd, flags.root || '.')
  let profile = flags.profile || 'product'
  let directionText = STARTER_DIRECTION

  if (flags.interactive) {
    const rl = readline.createInterface({ input: stdin, output: stdout })
    try {
      const name = (await rl.question('Product name: ')).trim() || '[product name]'
      const voice = (await rl.question('Voice (e.g. plain, warm, technical): ')).trim() || 'plain'
      const audience = (await rl.question('Audience: ')).trim() || '[who reads this]'
      const chosen = (await rl.question(`Profile (${Object.keys(PROFILES).join('/')}) [${profile}]: `)).trim()
      if (chosen) profile = chosen
      directionText = STARTER_DIRECTION
        .replace('[product name]', name)
        .replace('[how the product talks: plain, warm, technical]', voice)
        .replace('[who reads this]', audience)
    } finally {
      rl.close()
    }
  }

  if (!PROFILES[profile]) {
    throw new Error(`Unknown profile "${profile}". Use one of: ${Object.keys(PROFILES).join(', ')}.`)
  }
  const force = Boolean(flags.force)
  const written = []
  const kept = []
  const write = (rel, content) => {
    const abs = path.join(root, rel)
    if (fs.existsSync(abs) && !force) {
      kept.push(rel)
      return
    }
    fs.writeFileSync(abs, content)
    written.push(rel)
  }
  const config = {
    profile,
    direction: 'fiai.direction.md',
    evidence: 'fiai.evidence.json',
    gate: { failOn: 'error' },
  }
  write('fiai.config.json', JSON.stringify(config, null, 2) + '\n')
  write('fiai.direction.md', directionText)
  write('fiai.evidence.json', JSON.stringify(EMPTY_LEDGER, null, 2) + '\n')
  for (const rel of written) out(`created ${rel}\n`)
  for (const rel of kept) out(`kept    ${rel} (already exists; use --force to overwrite)\n`)
  out(
    [
      '',
      'Next:',
      '  1. Fill in fiai.direction.md.',
      '  2. Run "fiai install" to give the skills to your agent.',
      '  3. Run "fiai scan" before you hand work over.',
      '',
    ].join('\n'),
  )
  return 0
}
