// Checks an agent's verdict report against the hand-over rules:
//   H-01  every MUST rule as PASS, FAIL, or N/A with evidence
//   H-02  assumptions, open questions, and no placeholder left behind
//   H-03  what was not done
//   H-06  the scanner summary
// The report is plain text, as in the core skill. It is read as data.

import { RULES, ruleById } from '../rules/index.mjs'

const RESULTS = new Set(['PASS', 'FAIL', 'N/A'])

// Evidence that a reader cannot check.
const VAGUE =
  /^(?:ok|okay|done|yes|no|good|fine|checked|verified|looks good|all good|pass|passed|fail|failed|n\/a|none|nothing|all|-+|\u2013|\u2014|\.+)$/i

// Text that was never filled in.
const PLACEHOLDER =
  /<[a-z][^>\n]*\s[^>\n]*>|<list>|<none>|\b(?:TODO|TBD|FIXME)\b|_{3,}|\[[^\]\n]*\b(?:name|placeholder)\b[^\]\n]*\]/i

const clean = (s) => String(s ?? '').replace(/[`*]/g, '').trim()

function cells(line) {
  let text = line.trim()
  if (text.startsWith('|')) text = text.slice(1)
  if (text.endsWith('|')) text = text.slice(0, -1)
  return text.split(/(?<!\\)\|/).map((c) => c.replace(/\\\|/g, '|').trim())
}

const isSeparator = (line) => /^\s*\|?\s*:?-{2,}:?\s*(?:\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(line)

// The lines that open another section, so that a table ends where the next
// part of the report begins.
const OTHER_SECTION =
  /^\s*(?:#{1,6}\s*)?\**\s*(?:TIDY rules|Ownable detail|Assumptions|Open questions|Not done|Scanner)\b/i

function parseTables(lines) {
  const must = []
  const reasoned = []
  let section = null
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const heading = /^\s*(?:#{1,6}\s*)?\**\s*(MUST|REASONED)\s+rules\s*\**\s*:?\s*$/i.exec(line)
    if (heading) {
      section = heading[1].toUpperCase()
      continue
    }
    if (OTHER_SECTION.test(line)) {
      section = null
      continue
    }
    if (!line.trim().startsWith('|') || isSeparator(line)) continue
    const row = cells(line)
    const head = row.join(' ').toLowerCase()
    // A header row names its columns. When no heading said which table this
    // is, the columns decide.
    if (/\brule\b/.test(head) && (/\bresult\b/.test(head) || /\bkept\b/.test(head) || /\breason\b/.test(head))) {
      if (!section) section = /\bkept\b|\breason\b/.test(head) ? 'REASONED' : 'MUST'
      continue
    }
    if (section === 'MUST') must.push({ line: i + 1, cells: row })
    else if (section === 'REASONED') reasoned.push({ line: i + 1, cells: row })
  }
  return { must, reasoned }
}

// "Name: value" on one line. When the value is empty, a list that follows on
// the next lines is taken as the value.
function field(lines, name) {
  const re = new RegExp(`^\\s*(?:[-*]\\s*)?(?:\\*\\*)?${name}(?:\\*\\*)?\\s*:\\s*(.*)$`, 'i')
  for (let i = 0; i < lines.length; i++) {
    const m = re.exec(lines[i])
    if (!m) continue
    let value = m[1].trim()
    if (!value) {
      const items = []
      for (let j = i + 1; j < lines.length && /^\s*(?:[-*]|\d+\.)\s+\S/.test(lines[j]); j++) {
        items.push(lines[j].replace(/^\s*(?:[-*]|\d+\.)\s+/, '').trim())
      }
      value = items.join('; ')
    }
    return { line: i + 1, value }
  }
  return null
}

export function checkVerdict(text) {
  const lines = String(text ?? '').split(/\r?\n/)
  const problems = []
  const add = (level, rule, line, message) => problems.push({ level, rule, line, message })
  const linesOf = (fieldValue, name) => `${name} is missing or empty`

  const verdict = field(lines, 'fiai verdict')
  let overall = null
  if (!verdict) {
    add('error', 'H-01', 1, 'No "fiai verdict: PASS" or "fiai verdict: FAIL" line.')
  } else {
    overall = verdict.value.toUpperCase()
    if (overall !== 'PASS' && overall !== 'FAIL') {
      add('error', 'H-01', verdict.line, `The verdict must be PASS or FAIL, not "${verdict.value}".`)
    }
  }

  const mode = field(lines, 'Mode')
  if (!mode || !mode.value) add('error', 'H-01', mode ? mode.line : 1, 'No "Mode: build" or "Mode: audit" line.')
  else if (!['build', 'audit'].includes(mode.value.toLowerCase())) {
    add('error', 'H-01', mode.line, `Mode must be build or audit, not "${mode.value}".`)
  }

  const scope = field(lines, 'Scope')
  if (!scope || !scope.value) add('error', 'H-01', scope ? scope.line : 1, linesOf(scope, 'Scope'))

  const { must, reasoned } = parseTables(lines)
  const seen = new Set()
  const mustRows = []
  if (must.length === 0) {
    add('error', 'H-01', 1, 'No MUST rules table. List each MUST rule as PASS, FAIL, or N/A with evidence.')
  }
  for (const row of must) {
    const id = clean(row.cells[0]).toUpperCase()
    const result = clean(row.cells[1]).toUpperCase()
    const evidence = row.cells.slice(2).join(' | ').trim()
    const rule = ruleById(id)
    if (!rule) {
      add('error', 'H-01', row.line, `"${row.cells[0] || ''}" is not a rule id. Use ids such as F-01 or P-03.`)
      continue
    }
    if (rule.tier !== 'must') {
      const where = rule.tier === 'reasoned' ? 'REASONED rules, with its reason' : 'TIDY rules'
      add('error', 'H-01', row.line, `${id} is a ${rule.tier.toUpperCase()} rule. It belongs under ${where}.`)
      continue
    }
    if (seen.has(id)) {
      add('error', 'H-01', row.line, `${id} is listed twice.`)
      continue
    }
    seen.add(id)
    mustRows.push({ rule: id, result, evidence, line: row.line })
    if (!RESULTS.has(result)) {
      add('error', 'H-01', row.line, `${id}: the result must be PASS, FAIL, or N/A, not "${row.cells[1] || ''}".`)
      continue
    }
    if (!evidence || VAGUE.test(evidence)) {
      add('error', 'H-01', row.line, `${id}: the evidence is missing or cannot be checked. Name a file, a measurement, or a command.`)
    }
  }

  const failed = mustRows.filter((r) => r.result === 'FAIL')
  if (overall === 'PASS' && failed.length) {
    add('error', 'H-01', verdict.line, `The verdict says PASS, but ${failed.map((r) => r.rule).join(', ')} ${failed.length === 1 ? 'is' : 'are'} FAIL.`)
  }
  if (overall === 'FAIL' && mustRows.length > 0 && failed.length === 0) {
    add('warning', 'H-01', verdict.line, 'The verdict says FAIL, but no MUST rule is marked FAIL. Say what failed.')
  }
  const missing = RULES.filter((r) => r.tier === 'must' && !seen.has(r.id)).map((r) => r.id)
  if (missing.length) {
    add('warning', 'H-01', 1, `${missing.length} MUST rule(s) are not listed: ${missing.join(', ')}. Write N/A and one word of why for the ones that do not apply.`)
  }

  const reasonedRows = []
  for (const row of reasoned) {
    const id = clean(row.cells[0]).toUpperCase()
    const kept = row.cells[1] || ''
    const reason = row.cells.slice(2).join(' | ').trim()
    const rule = ruleById(id)
    if (!rule) {
      add('error', 'H-01', row.line, `"${row.cells[0] || ''}" is not a rule id. Use ids such as F-05 or S-02.`)
      continue
    }
    if (rule.tier !== 'reasoned') {
      add('error', 'H-01', row.line, `${id} is a ${rule.tier.toUpperCase()} rule, not a REASONED one.`)
      continue
    }
    reasonedRows.push({ rule: id, kept: kept.trim(), reason, line: row.line })
    if (!kept.trim() || VAGUE.test(kept.trim())) add('error', 'H-01', row.line, `${id}: say what was kept.`)
    if (!reason || VAGUE.test(reason)) {
      add('error', 'H-01', row.line, `${id}: the reason is missing. A technique that cannot be justified is removed.`)
    }
  }

  const tidy = field(lines, 'TIDY rules')
  if (!tidy || !tidy.value) add('error', 'H-01', tidy ? tidy.line : 1, linesOf(tidy, 'TIDY rules'))

  const ownable = field(lines, 'Ownable detail')
  if (!ownable || !ownable.value || VAGUE.test(ownable.value)) {
    add('error', 'H-01', ownable ? ownable.line : 1, 'No ownable detail. Name the one thing that could only belong to this product.')
  }

  const assumptions = field(lines, 'Assumptions')
  if (!assumptions || !assumptions.value) add('error', 'H-02', assumptions ? assumptions.line : 1, linesOf(assumptions, 'Assumptions') + '. Write "none" if there are none.')
  const questions = field(lines, 'Open questions')
  if (!questions || !questions.value) add('error', 'H-02', questions ? questions.line : 1, linesOf(questions, 'Open questions') + '. Write "none" if there are none.')

  const notDone = field(lines, 'Not done')
  if (!notDone || !notDone.value) add('error', 'H-03', notDone ? notDone.line : 1, linesOf(notDone, 'Not done') + '. Write "none" if nothing was left out.')

  const scanner = field(lines, 'Scanner')
  if (!scanner || !scanner.value) add('warning', 'H-06', scanner ? scanner.line : 1, 'No scanner line. Run "fiai scan" on what you changed and include the summary.')

  for (let i = 0; i < lines.length; i++) {
    if (PLACEHOLDER.test(lines[i])) {
      add('error', 'H-02', i + 1, 'A placeholder is still in the report. Fill it in, or list it under Open questions.')
    }
  }

  problems.sort((a, b) => a.line - b.line || (a.level === b.level ? 0 : a.level === 'error' ? -1 : 1))
  const errors = problems.filter((p) => p.level === 'error')
  const warnings = problems.filter((p) => p.level === 'warning')
  return {
    valid: errors.length === 0,
    verdict: overall,
    mode: mode && mode.value ? mode.value.toLowerCase() : null,
    scope: scope ? scope.value : '',
    must: mustRows,
    reasoned: reasonedRows,
    counts: {
      pass: mustRows.filter((r) => r.result === 'PASS').length,
      fail: failed.length,
      na: mustRows.filter((r) => r.result === 'N/A').length,
    },
    errors,
    warnings,
    problems,
  }
}

export function renderVerdict(result) {
  const lines = []
  if (result.verdict) lines.push(`fiai verdict: ${result.verdict}`)
  if (result.mode) lines.push(`Mode: ${result.mode}`)
  if (result.scope) lines.push(`Scope: ${result.scope}`)
  if (result.must.length || result.reasoned.length) {
    const { pass, fail, na } = result.counts
    lines.push(`MUST rules: ${result.must.length} listed: ${pass} PASS, ${fail} FAIL, ${na} N/A`)
    lines.push(`REASONED rules: ${result.reasoned.length} listed`)
  }
  for (const [label, list] of [
    ['Errors', result.errors],
    ['Warnings', result.warnings],
  ]) {
    if (list.length === 0) continue
    lines.push('', `${label} (${list.length})`)
    for (const p of list) lines.push(`  line ${String(p.line).padEnd(4)} ${p.rule}  ${p.message}`)
  }
  lines.push('')
  lines.push(
    result.valid
      ? 'The verdict report is valid.'
      : `The verdict report is not valid: ${result.errors.length} error(s), ${result.warnings.length} warning(s).`,
  )
  return lines.join('\n') + '\n'
}

// The report to fill in. Every MUST rule has a row, so that nothing is
// forgotten; write N/A and one word of why for the rules that do not apply.
export function verdictTemplate() {
  const lines = [
    'fiai verdict: PASS',
    'Mode: build',
    'Scope: ',
    '',
    'MUST rules',
    '| Rule | Result | Evidence |',
    '|---|---|---|',
  ]
  for (const rule of RULES.filter((r) => r.tier === 'must')) lines.push(`| ${rule.id} |  |  |`)
  lines.push('', 'REASONED rules', '| Rule | Kept | Reason |', '|---|---|---|')
  for (const rule of RULES.filter((r) => r.tier === 'reasoned')) lines.push(`| ${rule.id} |  |  |`)
  lines.push(
    '',
    'TIDY rules: ',
    '',
    'Ownable detail: ',
    '',
    'Assumptions: ',
    'Open questions: ',
    'Not done: ',
    'Scanner: ',
  )
  return lines.join('\n') + '\n'
}
