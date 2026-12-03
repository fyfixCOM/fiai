import assert from 'node:assert/strict'
import test from 'node:test'
import { checkVerdict, renderVerdict, verdictTemplate } from '../src/core/verdict.mjs'
import { RULES } from '../src/rules/index.mjs'

const GOOD = `fiai verdict: PASS
Mode: build
Scope: Invoice card and the pay flow

MUST rules
| Rule | Result | Evidence |
|---|---|---|
| F-01 | PASS | No invented assets; the logo is a placeholder, listed below. |
| P-01 | PASS | Body text 7.4:1, muted text 4.6:1, measured. |
| P-09 | N/A | no test suite |

REASONED rules
| Rule | Kept | Reason |
|---|---|---|
| F-05 | One gradient in the hero | Separates the hero on small screens. |

TIDY rules: all fixed
Ownable detail: the pay button shows the invoice total
Assumptions: none
Open questions: logo and customer quote
Not done: export
Scanner: fiai scan: 0 errors, 2 warnings (src/Hero.tsx)
`

const withLine = (from, to) => GOOD.replace(from, to)

test('a complete report is valid, with the parts counted', () => {
  const result = checkVerdict(GOOD)
  assert.equal(result.valid, true)
  assert.equal(result.verdict, 'PASS')
  assert.equal(result.mode, 'build')
  assert.equal(result.scope, 'Invoice card and the pay flow')
  assert.deepEqual(result.counts, { pass: 2, fail: 0, na: 1 })
  assert.equal(result.must.length, 3)
  assert.equal(result.reasoned.length, 1)
  assert.deepEqual(result.errors, [])
  // Not every MUST rule applies to this task; that is a warning, not an error.
  assert.equal(result.warnings.length, 1)
  assert.match(result.warnings[0].message, /22 MUST rule\(s\) are not listed/)
  assert.match(renderVerdict(result), /MUST rules: 3 listed: 2 PASS, 0 FAIL, 1 N\/A/)
  assert.match(renderVerdict(result), /The verdict report is valid\./)
})

test('evidence has to be checkable, and a FAIL cannot sit under a PASS', () => {
  for (const vague of ['', 'looks good', 'done', '-']) {
    const result = checkVerdict(withLine('No invented assets; the logo is a placeholder, listed below.', vague || ' '))
    assert.equal(result.valid, false, `"${vague}" is not evidence`)
    assert.ok(result.errors.some((e) => e.rule === 'H-01' && /F-01/.test(e.message)))
  }
  const failed = checkVerdict(withLine('| F-01 | PASS |', '| F-01 | FAIL |'))
  assert.ok(failed.errors.some((e) => /says PASS, but F-01 is FAIL/.test(e.message)))
  const wrong = checkVerdict(withLine('| P-01 | PASS |', '| P-01 | maybe |'))
  assert.ok(wrong.errors.some((e) => /must be PASS, FAIL, or N\/A/.test(e.message)))
  const unknown = checkVerdict(withLine('| P-01 | PASS |', '| Q-01 | PASS |'))
  assert.ok(unknown.errors.some((e) => /is not a rule id/.test(e.message)))
  const twice = checkVerdict(withLine('| P-01 | PASS |', '| P-01 | PASS |\n| P-01 | PASS |'))
  assert.ok(twice.errors.some((e) => /listed twice/.test(e.message)))
})

test('a rule goes in the table for its tier', () => {
  const reasoned = checkVerdict(withLine('| P-01 | PASS |', '| F-05 | PASS |'))
  assert.ok(reasoned.errors.some((e) => /F-05 is a REASONED rule/.test(e.message)))
  const tidy = checkVerdict(withLine('| P-01 | PASS |', '| H-04 | PASS |'))
  assert.ok(tidy.errors.some((e) => /H-04 is a TIDY rule/.test(e.message)))
  const noReason = checkVerdict(withLine('Separates the hero on small screens.', ''))
  assert.ok(noReason.errors.some((e) => /F-05: the reason is missing/.test(e.message)))
  const noKept = checkVerdict(withLine('| F-05 | One gradient in the hero |', '| F-05 |  |'))
  assert.ok(noKept.errors.some((e) => /F-05: say what was kept/.test(e.message)))
})

test('assumptions, open questions, and what was not done are required', () => {
  const assumptions = checkVerdict(withLine('Assumptions: none', 'Assumptions: '))
  assert.ok(assumptions.errors.some((e) => e.rule === 'H-02' && /Assumptions/.test(e.message)))
  const questions = checkVerdict(withLine('Open questions: logo and customer quote', 'Open questions:'))
  assert.ok(questions.errors.some((e) => e.rule === 'H-02' && /Open questions/.test(e.message)))
  const notDone = checkVerdict(withLine('Not done: export', 'Not done: '))
  assert.ok(notDone.errors.some((e) => e.rule === 'H-03'))
  const scanner = checkVerdict(withLine('Scanner: fiai scan: 0 errors, 2 warnings (src/Hero.tsx)', ''))
  assert.equal(scanner.valid, true)
  assert.ok(scanner.warnings.some((e) => e.rule === 'H-06'))
  // A list under the label counts as the answer.
  const listed = checkVerdict(withLine('Assumptions: none', 'Assumptions:\n- the invoice is in USD\n- the logo is a placeholder'))
  assert.equal(listed.valid, true)
})

test('a placeholder, a missing header, and an empty report are errors', () => {
  const placeholder = checkVerdict(withLine('Scope: Invoice card and the pay flow', 'Scope: <what you built or reviewed>'))
  assert.ok(placeholder.errors.some((e) => e.rule === 'H-02' && /placeholder/.test(e.message)))
  const header = checkVerdict(withLine('fiai verdict: PASS', 'fiai verdict: fine'))
  assert.ok(header.errors.some((e) => /must be PASS or FAIL/.test(e.message)))
  const mode = checkVerdict(withLine('Mode: build', 'Mode: review'))
  assert.ok(mode.errors.some((e) => /Mode must be build or audit/.test(e.message)))
  const ownable = checkVerdict(withLine('Ownable detail: the pay button shows the invoice total', 'Ownable detail: none'))
  assert.ok(ownable.errors.some((e) => /No ownable detail/.test(e.message)))

  const empty = checkVerdict('')
  assert.equal(empty.valid, false)
  assert.equal(empty.verdict, null)
  assert.equal(empty.errors.length, 9)
  assert.equal(empty.warnings.length, 2)
  assert.match(renderVerdict(empty), /not valid: 9 error\(s\), 2 warning\(s\)/)
  assert.equal(checkVerdict(null).valid, false)
})

test('the template lists every rule and is invalid until it is filled in', () => {
  const template = verdictTemplate()
  const must = RULES.filter((r) => r.tier === 'must').map((r) => r.id)
  const reasoned = RULES.filter((r) => r.tier === 'reasoned').map((r) => r.id)
  for (const id of must) assert.ok(template.includes(`| ${id} |  |  |`), id)
  for (const id of reasoned) assert.ok(template.includes(`| ${id} |  |  |`), id)
  const result = checkVerdict(template)
  assert.equal(result.valid, false)
  assert.equal(result.must.length, must.length)
  assert.equal(result.reasoned.length, reasoned.length)
  assert.ok(result.errors.some((e) => /the result must be PASS, FAIL, or N\/A/.test(e.message)))
  assert.equal(result.warnings.length, 1)
  assert.equal(result.warnings[0].rule, 'H-06')
})
