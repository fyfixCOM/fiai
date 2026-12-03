// One machine check, explained: what it catches, how to fix it, and the rule
// it proves. Shared by "fiai explain" and the MCP server.

import { renderRule } from '../build.mjs'
import { CHECKS, checkById, checksForRule } from '../checks/index.mjs'
import { RULES, ruleById } from '../rules/index.mjs'

// Finds the check a user meant. An exact id wins; then the checks whose id
// ends with the query ("button-no-type" or "a11y/button-no-type"); then the
// checks that start a segment with it ("button"); then a plain substring.
export function findCheck(query) {
  const q = String(query || '').trim().toLowerCase()
  if (!q) return { check: null, matches: [] }
  const exact = checkById(q)
  if (exact) return { check: exact, matches: [exact] }
  const tiers = [
    (id) => id.endsWith(`/${q}`),
    (id) => id.includes(`/${q}`),
    (id) => id.includes(q),
  ]
  for (const test of tiers) {
    const matches = CHECKS.filter((c) => test(c.id))
    if (matches.length === 1) return { check: matches[0], matches }
    if (matches.length > 1) return { check: null, matches }
  }
  return { check: null, matches: [] }
}

export function checkFacts(check) {
  const rule = ruleById(check.rule)
  return {
    id: check.id,
    severity: check.severity,
    group: check.group,
    rule: check.rule,
    summary: check.summary,
    advice: check.advice || '',
    langs: check.langs || ['project'],
    fixable: Boolean(check.fixable),
    ruleTitle: rule ? rule.title : '',
    ruleText: rule ? renderRule(rule, { full: true }) : '',
    related: checksForRule(check.rule)
      .filter((c) => c.id !== check.id)
      .map((c) => c.id),
  }
}

export function explainCheck(check) {
  const f = checkFacts(check)
  const lines = [
    f.id,
    `Severity: ${f.severity}    Group: ${f.group}    Rule: ${f.rule}`,
    f.summary,
    '',
    `Languages: ${f.langs.join(', ')}`,
    `Fixable: ${f.fixable ? 'yes, "fiai fix" applies it' : 'no, this one needs a decision'}`,
    '',
    'How to fix',
    `  ${f.advice}`,
    '',
    'The rule it proves',
    f.ruleText,
  ]
  if (f.related.length) lines.push('', `Other checks for ${f.rule}: ${f.related.join(', ')}`)
  lines.push('', `Silence one line with a comment that says: fiai-ignore ${f.id}`)
  return lines.join('\n') + '\n'
}

export function listChecks() {
  const lines = [`${CHECKS.length} machine checks`, '', 'Check                      Severity  Rule  Catches']
  for (const c of CHECKS) {
    lines.push(`${c.id.padEnd(26)} ${c.severity.padEnd(9)} ${c.rule.padEnd(5)} ${c.summary}`)
  }
  lines.push('', 'Run "fiai explain <check>" for one check, or "fiai rules <rule>" for the rule behind it.')
  return lines.join('\n') + '\n'
}

export function listRules() {
  const lines = [`${RULES.length} rules`, '']
  for (const rule of RULES) lines.push(`${rule.id}  ${rule.title}`)
  lines.push('', 'Run "fiai rules <id>" for one rule.')
  return lines.join('\n') + '\n'
}
