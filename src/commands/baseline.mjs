import path from 'node:path'
import { clearBaseline, saveBaseline } from '../core/baseline.mjs'
import { loadConfig } from '../core/config.mjs'
import { runScan } from '../scanner.mjs'
import { out } from '../term.mjs'

export async function run({ flags, positional, cwd }) {
  const root = path.resolve(cwd, flags.root || '.')
  const { config } = await loadConfig(root)
  if (flags.clear) {
    const removed = clearBaseline(root, config)
    out(removed ? `Removed ${config.baseline}\n` : `No baseline at ${config.baseline}\n`)
    return 0
  }
  const result = await runScan({ root, paths: positional, minSeverity: 'info', useBaseline: false })
  const saved = saveBaseline(root, config, result.findings)
  out(`Recorded ${saved.count} finding(s) in ${saved.file}. The gate now fails only on new ones.\n`)
  return 0
}
