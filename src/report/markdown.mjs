import { NAME } from '../meta.mjs'

function cell(text) {
  return String(text ?? '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ')
}

export function renderMarkdown(result) {
  const lines = [`## ${NAME}`, '']
  if (result.findings.length === 0) {
    lines.push('No findings.')
  } else {
    lines.push('| Severity | File | Line | Check | Rule | Message |')
    lines.push('|---|---|---|---|---|---|')
    for (const f of result.findings) {
      lines.push(
        `| ${f.severity} | \`${cell(f.file)}\` | ${f.line} | \`${f.check}\` | ${f.rule} | ${cell(f.message)} |`,
      )
    }
  }
  lines.push('')
  const { error, warning, info } = result.counts
  const gate = result.gate.passed ? 'PASS' : `FAIL (${result.gate.reason})`
  lines.push(`**${error} error(s), ${warning} warning(s), ${info} info. Gate: ${gate}.**`)
  if (result.suppressed) lines.push(`${result.suppressed} finding(s) suppressed by the baseline.`)
  if (result.base) lines.push(`${result.base.hidden} finding(s) already in ${result.base.ref} are not shown.`)
  return lines.join('\n') + '\n'
}
