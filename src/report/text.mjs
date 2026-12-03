import { NAME, VERSION } from '../meta.mjs'
import { paint } from '../term.mjs'

const SEVERITY_COLOR = { error: 'red', warning: 'yellow', info: 'cyan' }

export function renderText(result) {
  const lines = [`${paint(NAME, 'bold')} ${VERSION}`, '']
  let current = null
  for (const f of result.findings) {
    if (f.file !== current) {
      current = f.file
      lines.push(paint(current, 'bold'))
    }
    const pos = `${f.line}:${f.col}`.padEnd(8)
    const severity = paint(f.severity.padEnd(7), SEVERITY_COLOR[f.severity])
    lines.push(`  ${pos} ${severity} ${f.check}  ${paint(f.rule, 'gray')}  ${f.message}`)
    if (f.excerpt) lines.push(`           ${paint(`${f.line} | ${f.excerpt}`, 'gray')}`)
    if (f.hint) lines.push(`           ${paint(`hint: ${f.hint}`, 'gray')}`)
    if (f.fix) lines.push(`           ${paint('fixable: run "fiai fix"', 'gray')}`)
  }
  if (result.findings.length === 0) lines.push(paint('No findings.', 'green'))
  lines.push('')
  lines.push(`${result.files.length} file(s) scanned`)
  const { error, warning, info } = result.counts
  lines.push(`${error} error(s), ${warning} warning(s), ${info} info`)
  if (result.suppressed) lines.push(`${result.suppressed} finding(s) suppressed by the baseline`)
  if (result.base) {
    lines.push(`${result.base.hidden} finding(s) already in ${result.base.ref} (${result.base.commit.slice(0, 7)}) are not shown`)
  }
  const fixable = result.findings.filter((f) => f.fix).length
  if (fixable) lines.push(`${fixable} finding(s) can be fixed with "fiai fix"`)
  if (result.cache) lines.push(`cache: ${result.cache.hits} file(s) reused, ${result.cache.misses} scanned`)
  lines.push(result.gate.passed ? paint('Gate: PASS', 'green') : paint(`Gate: FAIL (${result.gate.reason})`, 'red'))
  return lines.join('\n') + '\n'
}
