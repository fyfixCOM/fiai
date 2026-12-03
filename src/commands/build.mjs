import path from 'node:path'
import { checkBuild, packageRoot, writeBuild } from '../build.mjs'
import { err, out } from '../term.mjs'

export async function run({ flags, cwd }) {
  const root = flags.root ? path.resolve(cwd, flags.root) : packageRoot()
  if (flags.check) {
    const changed = checkBuild(root)
    if (changed.length === 0) {
      out('Generated files are up to date.\n')
      return 0
    }
    err(`Generated files are out of date:\n${changed.map((f) => `  ${f}`).join('\n')}\nRun "fiai build".\n`)
    return 1
  }
  const written = writeBuild(root)
  out(`Wrote ${written.length} file(s):\n${written.map((f) => `  ${f}`).join('\n')}\n`)
  return 0
}
