// Stage 4 · Hand over: report honestly.

export const handOverRules = [
  {
    id: 'H-01',
    title: 'Verdict report',
    tier: 'must',
    scopes: ['audit', 'core'],
    rule:
      'End every delivery with the verdict: each MUST rule as PASS or FAIL with evidence, each REASONED rule with its one-line reason, and the overall result. A report without evidence is not a report.',
    why:
      "The report is where the agent's claims meet the user's ability to check them.",
    fails: ['"All done, everything looks good."'],
    passes: ['A table of rules with a file, a measurement, or a command behind each result.'],
  },
  {
    id: 'H-02',
    title: 'Assumptions and open questions',
    tier: 'must',
    scopes: ['audit', 'proof'],
    rule:
      'List what you assumed, what you could not verify, and what you need from the user. Every placeholder appears here.',
    why: 'Hidden assumptions become surprises after launch.',
    fails: ['A placeholder left in the page and not mentioned in the handover.'],
    passes: ['"Two placeholders: logo and customer quote. Both need your input."'],
  },
  {
    id: 'H-03',
    title: 'Scope honesty',
    tier: 'must',
    scopes: ['audit'],
    rule:
      'State what was not done. Do not describe planned work as delivered.',
    why: 'A clear no is more useful than a vague yes.',
    fails: ['"The dashboard is complete" when the export button is a stub.'],
    passes: ['"The dashboard is complete except export, which is not started."'],
  },
  {
    id: 'H-04',
    title: 'Scoped diff',
    tier: 'tidy',
    scopes: ['code'],
    rule:
      'No unrelated reformatting, no generated artefacts unless asked, no lockfile churn without need.',
    why:
      'A clean diff is the fastest way for a reviewer to trust the change.',
    fails: ['A one-line fix that also reformats the whole file.'],
    passes: ['Only the lines the task needs.'],
  },
  {
    id: 'H-05',
    title: 'Mode: build or audit',
    tier: 'tidy',
    scopes: ['audit', 'core'],
    rule:
      'There are two modes. In build mode, apply the rules while you work and finish with the report. In audit mode, review existing work, list numbered findings, and fix only after approval. If it is unclear which one the user wants, ask once.',
    why:
      'Mixing the two leads to unrequested rewrites or to silent reviews.',
    fails: ['Rewriting a page during a review the user asked for.'],
    passes: ['A numbered findings list, then a wait for approval.'],
  },
  {
    id: 'H-06',
    title: 'The scanner is evidence',
    tier: 'tidy',
    scopes: ['audit', 'core'],
    rule:
      'When fiai is available, run fiai scan on the files you changed and include the summary in the report. The scanner proves the mechanical rules; it does not replace judgement.',
    why:
      'Deterministic checks catch what a tired reviewer misses, and they are cheap to run.',
    fails: ['A verdict that ignores a failing scan.'],
    passes: ['"fiai scan: 0 errors, 2 warnings (src/Hero.tsx)."'],
  },
]
