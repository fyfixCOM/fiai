// Metadata for the generated skills. The prose of each skill lives in
// playbooks/<file>; this file says which rules and which machine checks
// belong to it.

export const SKILLS = [
  {
    name: 'fiai',
    title: 'Core rules',
    scope: 'core',
    groups: ['copy', 'ui', 'a11y', 'resp', 'perf', 'code', 'proof', 'project'],
    description:
      'fiai core rules for AI coding agents. Load for any task that produces an interface, copy, or code, so the result is specific, works for everyone, and is reported with evidence.',
    intro:
      'The core of fiai: forty rules in four stages, a reason test, and a verdict report. Every other fiai skill adds depth for one concern and refers back to these rules by number.',
    playbook: 'core.md',
  },
  {
    name: 'fiai-interface',
    title: 'Interface',
    scope: 'interface',
    groups: ['ui', 'perf'],
    description:
      'fiai rules for interface work: layout, color, type, components, motion, and page performance. Load with the core when building or editing any UI.',
    intro:
      'Depth for visual work: the patterns that make an interface read as generic, and what to do instead. The rules are in the core; this skill is the catalogue.',
    playbook: 'interface.md',
  },
  {
    name: 'fiai-copy',
    title: 'Copy',
    scope: 'copy',
    groups: ['copy'],
    description:
      'fiai rules for writing: headlines, calls to action, tone, and the patterns that mark text as machine-written. Load with the core when writing or editing copy.',
    intro:
      'Depth for text: what makes prose read as machine-written, and how to write the plain version without losing the voice.',
    playbook: 'copy.md',
  },
  {
    name: 'fiai-access',
    title: 'Access',
    scope: 'access',
    groups: ['a11y'],
    description:
      'fiai rules for accessibility: contrast, keyboard, focus, semantics, names, and states. Load with the core when building or reviewing an interface.',
    intro:
      'Depth for accessibility: the defects that appear most often in generated UI, the thresholds that decide them, and a short manual test you can run without tools.',
    playbook: 'access.md',
  },
  {
    name: 'fiai-responsive',
    title: 'Responsive',
    scope: 'responsive',
    groups: ['resp'],
    description:
      'fiai rules for small screens: reflow, tap targets, touch parity, and text scaling. Load with the core for responsive work.',
    intro:
      'Depth for small screens: how layouts break on a phone, what to do instead, and a testing recipe that finds the breaks quickly.',
    playbook: 'responsive.md',
  },
  {
    name: 'fiai-code',
    title: 'Code',
    scope: 'code',
    groups: ['code'],
    description:
      'fiai rules for source code: comment hygiene, stubs, debug leftovers, secrets, and diff discipline. Load with the core when writing or reviewing code.',
    intro:
      'Depth for source code: which comments earn their place, which stubs and leftovers must go, and how to keep a diff reviewable.',
    playbook: 'code.md',
  },
  {
    name: 'fiai-proof',
    title: 'Proof',
    scope: 'proof',
    groups: ['proof'],
    description:
      'fiai rules for evidence: numbers, claims, testimonials, and the evidence ledger. Load with the core when copy states facts, or when auditing a page.',
    intro:
      'Depth for evidence: what counts as a source, how to keep the ledger, and what to do when a page needs a number that nobody has.',
    playbook: 'proof.md',
  },
  {
    name: 'fiai-audit',
    title: 'Audit',
    scope: 'audit',
    groups: [],
    description:
      'fiai audit procedure: review existing work against the rules, list numbered findings, and fix only after approval. Load with the core when asked to review or audit.',
    intro:
      'The procedure for reviewing work that already exists: how to look, how to write a finding, and when to stop and wait.',
    playbook: 'audit.md',
  },
]

export const SKILL_NAMES = SKILLS.map((s) => s.name)
