import { copyChecks } from './copy.mjs'
import { uiChecks } from './ui.mjs'
import { a11yChecks } from './a11y.mjs'
import { responsiveChecks, perfChecks } from './resp.mjs'
import { codeChecks } from './code.mjs'
import { proofChecks } from './proof.mjs'
import { projectChecks } from './project.mjs'
import { ruleById } from '../rules/index.mjs'

export const CHECKS = [
  ...copyChecks,
  ...uiChecks,
  ...a11yChecks,
  ...responsiveChecks,
  ...perfChecks,
  ...codeChecks,
  ...proofChecks,
  ...projectChecks,
]

for (const check of CHECKS) {
  if (!ruleById(check.rule)) throw new Error(`Check ${check.id} points at unknown rule ${check.rule}`)
  if (!check.summary) throw new Error(`Check ${check.id} has no summary`)
}

const byId = new Map(CHECKS.map((c) => [c.id, c]))

export function checkById(id) {
  return byId.get(id) || null
}

export function checksForRule(ruleId) {
  return CHECKS.filter((c) => c.rule === ruleId)
}
