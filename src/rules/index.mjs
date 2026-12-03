import { filterRules } from './filter.mjs'
import { shapeRules } from './shape.mjs'
import { proveRules } from './prove.mjs'
import { handOverRules } from './hand-over.mjs'

export const STAGES = [
  {
    id: 'filter',
    name: 'Filter',
    question: 'Does this belong here at all?',
    summary:
      'Remove what has no reason to exist. Invented facts, dead controls, default looks, filler text, and noise in code.',
  },
  {
    id: 'shape',
    name: 'Shape',
    question: 'Could this belong to any product, or does it belong to this one?',
    summary:
      'Give the work a point of view. Direction, focus, rhythm, type, color, and voice come from the product, not from the average of everything.',
  },
  {
    id: 'prove',
    name: 'Prove',
    question: 'Does it work, for everyone, and is it true?',
    summary:
      'Show that it works and that it is true. Contrast, keyboard, states, responsiveness, performance, security, and sources.',
  },
  {
    id: 'hand-over',
    name: 'Hand over',
    question: 'Can the user check what I claim?',
    summary:
      'Report honestly. Verdict, evidence, reasons, assumptions, and what was not done.',
  },
]

export const TIERS = {
  must: { label: 'MUST', meaning: 'Absolute.', effect: 'One violation is a FAIL.' },
  reasoned: {
    label: 'REASONED',
    meaning: 'Allowed with a reason.',
    effect: 'Keep it only with a one-line reason in the verdict.',
  },
  tidy: {
    label: 'TIDY',
    meaning: 'Consistency and craft.',
    effect: 'Fix it unless you have a reason.',
  },
}

// A rule id starts with the letter of its stage, so the letter is the stage.
const stageLetter = { F: 'filter', S: 'shape', P: 'prove', H: 'hand-over' }

export const RULES = [...filterRules, ...shapeRules, ...proveRules, ...handOverRules]

const byId = new Map(RULES.map((r) => [r.id, r]))

export function ruleById(id) {
  return byId.get(id) || null
}

export function stageOf(rule) {
  return STAGES.find((s) => s.id === stageLetter[rule.id[0]])
}

export function rulesByStage(stageId) {
  return RULES.filter((r) => stageLetter[r.id[0]] === stageId)
}
