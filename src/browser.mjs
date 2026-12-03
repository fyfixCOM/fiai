// The scanner without the file system, for the browser playground. It scans
// one string and returns the findings. There is no project, so the checks
// that look at a whole project do not run.

import { CHECKS } from './checks/index.mjs'
import { createContext } from './core/context.mjs'
import { defaultConfig, resolveSeverity } from './core/defaults.mjs'
import { buildDirection } from './core/direction-data.mjs'
import { emptyDirection, emptyLedger, emptyProject } from './core/empty.mjs'
import { buildLedger } from './core/ledger.mjs'
import { languageOf } from './core/lexer.mjs'
import { buildLexicon } from './lexicon/index.mjs'
import { SAMPLES } from './playground/samples.mjs'

export const FILE_TYPES = ['index.html', 'Card.tsx', 'styles.css', 'README.md', 'app.js', 'notes.txt']

// `ledger` is parsed ledger JSON, or null. `direction` is the text of a
// direction file, or an empty string.
export function scanText(source, fileName = 'index.html', { ledger = null, direction = '' } = {}) {
  const info = languageOf(fileName)
  if (!info) throw new Error(`Unknown file type: ${fileName}`)
  const config = defaultConfig()
  const ctx = createContext({
    abs: fileName,
    rel: fileName,
    source,
    info,
    config,
    ledger: ledger ? buildLedger(ledger, 'fiai.evidence.json') : emptyLedger(),
    direction: direction.trim() ? buildDirection(direction, 'fiai.direction.md') : emptyDirection(),
    project: emptyProject(),
    lexicon: buildLexicon(config),
  })
  for (const check of CHECKS) {
    if (check.group === 'project') continue
    const severity = resolveSeverity(check, config)
    if (severity === 'off') continue
    if (check.langs && !check.langs.includes(ctx.lang)) continue
    ctx.current = check
    ctx.severity = severity
    check.run(ctx)
  }
  const findings = ctx.findings.sort(
    (a, b) => a.line - b.line || a.col - b.col || a.check.localeCompare(b.check),
  )
  const counts = { error: 0, warning: 0, info: 0 }
  for (const f of findings) counts[f.severity]++
  return { file: fileName, findings, counts }
}

export function playgroundApi() {
  return {
    scanText,
    fileTypes: FILE_TYPES,
    samples: SAMPLES,
    checks: CHECKS.filter((c) => c.group !== 'project').map((c) => ({
      id: c.id,
      severity: c.severity,
      rule: c.rule,
      summary: c.summary,
    })),
  }
}
