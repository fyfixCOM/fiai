// GitHub Actions workflow commands. Each finding becomes one annotation, so
// it shows up on the pull request diff without any extra step.

const LEVEL = { error: 'error', warning: 'warning', info: 'notice' }

// The message goes after "::" and the property values go before it, and the
// two escape different characters.
const escapeData = (s) => String(s).replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A')
const escapeProperty = (s) => escapeData(s).replace(/:/g, '%3A').replace(/,/g, '%2C')

export function renderGithub(result) {
  const lines = []
  for (const f of result.findings) {
    const props = [`file=${escapeProperty(f.file)}`, `line=${f.line}`, `col=${f.col}`]
    if (f.endCol) props.push(`endColumn=${f.endCol}`)
    props.push(`title=${escapeProperty(`fiai ${f.check} (${f.rule})`)}`)
    const message = f.hint ? `${f.message}\n${f.hint}` : f.message
    lines.push(`::${LEVEL[f.severity] || 'warning'} ${props.join(',')}::${escapeData(message)}`)
  }
  const { error, warning, info } = result.counts
  lines.push(
    `fiai: ${error} error(s), ${warning} warning(s), ${info} info. Gate: ${result.gate.passed ? 'PASS' : 'FAIL'}`,
  )
  return lines.join('\n') + '\n'
}
