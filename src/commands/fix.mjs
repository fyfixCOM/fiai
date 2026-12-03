import fs from 'node:fs'
import path from 'node:path'
import { applyFixes, fixKey } from '../core/fix.mjs'
import { runScan } from '../scanner.mjs'
import { out } from '../term.mjs'

export async function run({ flags, positional, cwd }) {
  const root = path.resolve(cwd, flags.root || '.')
  const dryRun = Boolean(flags['dry-run'])
  const result = await runScan({
    root,
    paths: positional,
    minSeverity: 'info',
    useBaseline: !flags['no-baseline'],
  })
  const byFile = new Map()
  for (const finding of result.findings) {
    if (!finding.fix) continue
    if (!byFile.has(finding.file)) byFile.set(finding.file, new Map())
    byFile.get(finding.file).set(fixKey(finding.fix), finding.fix)
  }
  let total = 0
  const review = []
  for (const [rel, fixes] of byFile) {
    const abs = path.join(root, rel)
    const source = fs.readFileSync(abs, 'utf8')
    const { text, applied } = applyFixes(source, [...fixes.values()])
    if (applied === 0) continue
    if (!dryRun) fs.writeFileSync(abs, text)
    total += applied
    out(`${dryRun ? 'would fix' : 'fixed'} ${rel}: ${applied} change(s)\n`)
    for (const fix of fixes.values()) if (fix.review) review.push(`  ${rel}:${fix.line + 1}  ${fix.review}`)
  }
  if (total === 0) {
    out('Nothing to fix.\n')
    return 0
  }
  out(`\n${total} change(s) ${dryRun ? 'ready' : 'applied'}. The fixes are mechanical; read the diff before you commit.\n`)
  if (review.length) {
    out(`\n${review.length} change(s) need your decision:\n${review.join('\n')}\n`)
  }
  return 0
}
