import { CHECKS } from '../checks/index.mjs'
import { renderRule } from '../build.mjs'
import { RULES, STAGES, TIERS, ruleById, stageOf } from '../rules/index.mjs'
import { err, out } from '../term.mjs'

export async function run({ flags, positional }) {
  if (flags.checks) {
    if (flags.json) {
      out(JSON.stringify(CHECKS.map(({ id, rule, group, severity, summary, langs }) => ({ id, rule, group, severity, summary, langs })), null, 2) + '\n')
      return 0
    }
    out(`${CHECKS.length} machine checks\n\n`)
    out('Check                      Severity  Rule  Catches\n')
    for (const c of CHECKS) {
      out(`${c.id.padEnd(26)} ${c.severity.padEnd(9)} ${c.rule.padEnd(5)} ${c.summary}\n`)
    }
    return 0
  }
  const id = positional[0] ? positional[0].toUpperCase() : null
  if (id) {
    const rule = ruleById(id)
    if (!rule) {
      err(`Unknown rule "${id}". Run "fiai rules" for the list.\n`)
      return 2
    }
    const stage = stageOf(rule)
    out(`Stage ${STAGES.indexOf(stage) + 1} · ${stage.name}\n\n`)
    out(renderRule(rule, { full: true }) + '\n')
    return 0
  }
  if (flags.json) {
    out(JSON.stringify(RULES, null, 2) + '\n')
    return 0
  }
  out(`${RULES.length} rules in ${STAGES.length} stages\n`)
  for (const stage of STAGES) {
    const rules = RULES.filter((r) => stageOf(r) === stage)
    out(`\nStage ${STAGES.indexOf(stage) + 1} · ${stage.name}: ${stage.question}\n`)
    for (const rule of rules) {
      out(`  ${rule.id}  ${TIERS[rule.tier].label.padEnd(9)} ${rule.title}\n`)
    }
  }
  out('\nRun "fiai rules <id>" for one rule, or "fiai rules --checks" for the machine checks.\n')
  return 0
}
