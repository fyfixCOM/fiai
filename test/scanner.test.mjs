import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { packageRoot } from '../src/build.mjs'
import { saveBaseline } from '../src/core/baseline.mjs'
import { GROUPS } from '../src/core/config.mjs'
import { FORMATS, render } from '../src/report/index.mjs'
import { runScan, scanSource } from '../src/scanner.mjs'
import { has, only, gitRepo, tmpDir, write } from './helpers.mjs'

const PAGE = [
  '<!doctype html>',
  '<html lang="en">',
  '<body>',
  '  <h1>Fast — simple</h1>',
  '  <img src="a.png" />',
  '</body>',
  '</html>',
  '',
].join('\n')

const CSS = '.hero { height: 100vh; animation: spin 2s infinite }\n'

function project() {
  const root = tmpDir()
  write(root, 'index.html', PAGE)
  write(root, 'styles.css', CSS)
  return root
}

const order = (f) => `${f.file}:${String(f.line).padStart(5, '0')}:${String(f.col).padStart(4, '0')}:${f.check}`

test('runScan finds findings, counts them, and fails the gate', async () => {
  const root = project()
  const result = await runScan({ root })
  assert.deepEqual(result.files, ['index.html', 'styles.css'])
  assert.ok(has(result.findings, 'copy/em-dash'))
  assert.ok(has(result.findings, 'a11y/img-no-alt'))
  assert.ok(has(result.findings, 'resp/viewport-height'))
  assert.ok(has(result.findings, 'direction/missing'))
  assert.ok(has(result.findings, 'ui/no-reduced-motion'))
  for (const severity of ['error', 'warning', 'info']) {
    assert.equal(result.counts[severity], result.findings.filter((f) => f.severity === severity).length)
  }
  assert.equal(result.gate.passed, false)
  assert.match(result.gate.reason, /error or above/)
  const keys = result.findings.map(order)
  assert.deepEqual(keys, [...keys].sort())
})

test('a direction file and reduced-motion handling silence the project checks', async () => {
  const root = project()
  write(root, 'fiai.direction.md', '---\nname: Demo\npalette:\n  surface: "#ffffff"\n---\n')
  write(root, 'styles.css', CSS + '@media (prefers-reduced-motion: reduce) { .hero { animation: none } }\n')
  const result = await runScan({ root })
  assert.equal(has(result.findings, 'direction/missing'), false)
  assert.equal(has(result.findings, 'ui/no-reduced-motion'), false)
  assert.equal(result.direction.exists, true)
  assert.deepEqual([...result.direction.palette], ['#ffffff'])
})

test('minSeverity filters the findings', async () => {
  const root = project()
  const errors = await runScan({ root, minSeverity: 'error' })
  assert.ok(errors.findings.length > 0)
  assert.ok(errors.findings.every((f) => f.severity === 'error'))
  const warnings = await runScan({ root, minSeverity: 'warning' })
  assert.ok(warnings.findings.every((f) => f.severity !== 'info'))
  assert.ok(warnings.findings.length >= errors.findings.length)
})

test('the baseline hides accepted findings until a new one appears', async () => {
  const root = project()
  const first = await runScan({ root })
  const saved = saveBaseline(root, first.config, first.findings)
  assert.equal(saved.count, first.findings.length)

  const second = await runScan({ root })
  assert.equal(second.findings.length, 0)
  assert.equal(second.suppressed, first.findings.length)
  assert.equal(second.gate.passed, true)

  write(root, 'index.html', PAGE.replace('</body>', '  <a href="#">x</a>\n</body>'))
  const third = await runScan({ root })
  assert.equal(third.findings.length, 1)
  assert.equal(third.findings[0].check, 'ui/dead-link')
  assert.equal(third.gate.passed, false)

  const fourth = await runScan({ root, useBaseline: false })
  assert.equal(fourth.findings.length, first.findings.length + 1)
})

test('a config file changes severities and disables checks', async () => {
  const root = project()
  write(root, 'fiai.config.json', JSON.stringify({ severities: { 'copy/em-dash': 'info' }, disable: ['a11y/img-no-alt'] }))
  const result = await runScan({ root })
  assert.equal(result.configPath, path.join(root, 'fiai.config.json'))
  assert.equal(only(result.findings, 'copy/em-dash')[0].severity, 'info')
  assert.equal(has(result.findings, 'a11y/img-no-alt'), false)
})

test('paths narrow the scan', async () => {
  const root = project()
  const result = await runScan({ root, paths: ['styles.css'] })
  assert.deepEqual(result.files, ['styles.css'])
  assert.equal(has(result.findings, 'copy/em-dash'), false)
  assert.equal(has(result.findings, 'direction/missing'), false)
  assert.equal(has(result.findings, 'ui/no-reduced-motion'), true)
})

test('a path named on the command line is scanned even when it is excluded', async () => {
  const root = tmpDir()
  write(root, 'fiai.config.json', JSON.stringify({ exclude: ['**/node_modules/**', '**/dist/**', 'demo/**'] }))
  write(root, 'demo/page.html', '<img src="a.png" />\n')
  write(root, 'src/page.html', '<img src="b.png" />\n')
  const all = await runScan({ root })
  assert.deepEqual(all.files, ['src/page.html'])
  const named = await runScan({ root, paths: ['demo'] })
  assert.deepEqual(named.files, ['demo/page.html'])
  assert.equal(only(named.findings, 'a11y/img-no-alt')[0].file, 'demo/page.html')
})

test('the demo has the findings its README and the project README state', async () => {
  const root = packageRoot()
  const result = await runScan({ root, paths: ['examples/slop-demo'], useBaseline: false })
  const { error, warning, info } = result.counts
  const total = error + warning + info
  assert.ok(total > 0)
  // Every group is represented, which is what the README says.
  assert.deepEqual([...new Set(result.findings.map((f) => f.group))].sort(), [...GROUPS].sort())
  const demo = fs.readFileSync(path.join(root, 'examples/slop-demo/README.md'), 'utf8')
  assert.ok(demo.includes(`${total} findings: ${error} errors, ${warning} warnings, and ${info} notes`), 'demo README')
  const readme = fs.readFileSync(path.join(root, 'README.md'), 'utf8')
  assert.ok(readme.includes(`${total} findings across every group`), 'README')
})

test('findings are capped per check per file', async () => {
  const root = tmpDir()
  write(root, 'a.html', Array.from({ length: 60 }, () => '<p>Fast — simple</p>').join('\n'))
  const result = await runScan({ root })
  assert.equal(only(result.findings, 'copy/em-dash').length, 40)
})

test('fiai-ignore-next-line silences the next line', async () => {
  const root = tmpDir()
  write(root, 'a.html', '<!-- fiai-ignore-next-line copy/em-dash -->\n<p>Fast — simple</p>\n<p>Fast — simple</p>')
  const result = await runScan({ root })
  const found = only(result.findings, 'copy/em-dash')
  assert.equal(found.length, 1)
  assert.equal(found[0].line, 3)
})

test('reports render in every format', async () => {
  const root = project()
  const result = await runScan({ root })
  assert.deepEqual(FORMATS, ['text', 'json', 'sarif', 'markdown', 'github'])
  for (const format of FORMATS) assert.ok(render(result, format).length > 0)

  const text = render(result, 'text')
  assert.match(text, /copy\/em-dash/)
  assert.match(text, /2 file\(s\) scanned/)
  assert.match(text, /Gate: FAIL/)

  const json = JSON.parse(render(result, 'json'))
  assert.equal(json.tool, 'fiai')
  assert.equal(json.findings.length, result.findings.length)
  assert.equal(json.findings[0].fixable, Boolean(result.findings[0].fix))

  const sarif = JSON.parse(render(result, 'sarif'))
  assert.equal(sarif.version, '2.1.0')
  assert.equal(sarif.runs[0].results.length, result.findings.length)
  assert.ok(sarif.runs[0].tool.driver.rules.length > 40)
  const first = sarif.runs[0].results[0]
  assert.equal(first.ruleId, result.findings[0].check)
  assert.equal(first.locations[0].physicalLocation.region.startLine, result.findings[0].line)

  const md = render(result, 'markdown')
  assert.match(md, /\| Severity \| File \| Line \| Check \| Rule \| Message \|/)
  assert.match(md, /Gate: FAIL/)

  const gh = render(result, 'github').trim().split('\n')
  const annotation = gh.find((line) => line.startsWith('::error '))
  assert.match(annotation, /^::error file=index\.html,line=\d+,col=\d+,endColumn=\d+,title=fiai [a-z0-9/-]+ \([FSPH]-\d{2}\)::/)
  assert.ok(gh.some((line) => line.startsWith('::warning ')))
  assert.match(gh[gh.length - 1], /Gate: FAIL/)

  assert.throws(() => render(result, 'xml'), /Unknown format/)
})

test('a clean project passes', async () => {
  const root = tmpDir()
  write(root, 'fiai.direction.md', '---\nname: Demo\n---\n')
  write(root, 'a.md', '# Title\n\nA sentence about the product.\n')
  const result = await runScan({ root })
  assert.deepEqual(result.findings, [])
  assert.equal(result.gate.passed, true)
  assert.match(render(result, 'text'), /No findings/)
})

test('scanSource rejects a file type it does not know', () => {
  assert.throws(() => scanSource({ source: 'x', rel: 'a.png' }), /Unknown file type/)
})

test('base: only the findings that are new since a ref are reported', async () => {
  const repo = gitRepo()
  write(repo.root, 'index.html', PAGE)
  repo.commit('first')
  write(repo.root, 'index.html', PAGE.replace('</body>', '  <a href="#">x</a>\n</body>'))

  const all = await runScan({ root: repo.root, useBaseline: false })
  const next = await runScan({ root: repo.root, useBaseline: false, base: 'HEAD' })
  assert.deepEqual(next.findings.map((f) => f.check), ['ui/dead-link'])
  assert.equal(next.base.hidden, all.findings.length - 1)
  assert.equal(next.base.ref, 'HEAD')
  assert.match(next.base.commit, /^[0-9a-f]{40}$/)
  assert.equal(next.gate.passed, false)
  assert.deepEqual(next.files, all.files)

  // The same commit compared with itself has nothing new, and the temporary
  // worktree is gone again.
  repo.commit('second')
  const same = await runScan({ root: repo.root, useBaseline: false, base: 'HEAD' })
  assert.deepEqual(same.findings, [])
  assert.equal(same.gate.passed, true)
  const worktrees = path.join(repo.root, '.git', 'worktrees')
  assert.equal(fs.existsSync(worktrees) && fs.readdirSync(worktrees).length > 0, false)

  await assert.rejects(() => runScan({ root: repo.root, base: 'nope' }), /Cannot resolve "nope"/)
  await assert.rejects(() => runScan({ root: repo.root, base: 'HEAD', changed: true }), /not both/)
})

test('the cache reuses the findings of files that have not changed', async () => {
  const root = project()
  const first = await runScan({ root, useCache: true })
  assert.deepEqual(first.cache, { hits: 0, misses: 2, entries: 2 })
  const second = await runScan({ root, useCache: true })
  assert.equal(second.cache.hits, 2)
  assert.deepEqual(second.findings, first.findings)
  assert.deepEqual(second.counts, first.counts)

  write(root, 'styles.css', '.hero { height: 100dvh }\n')
  const third = await runScan({ root, useCache: true })
  assert.equal(third.cache.hits, 1)
  assert.equal(has(third.findings, 'resp/viewport-height'), false)

  // A changed setting makes every entry stale.
  write(root, 'fiai.config.json', JSON.stringify({ disable: ['copy/em-dash'] }))
  const fourth = await runScan({ root, useCache: true })
  assert.equal(fourth.cache.hits, 0)
  assert.equal(has(fourth.findings, 'copy/em-dash'), false)

  // A scan of one path updates the cache and keeps the rest.
  const part = await runScan({ root, paths: ['styles.css'], useCache: true })
  assert.equal(part.cache.hits, 1)
  const again = await runScan({ root, useCache: true })
  assert.equal(again.cache.hits, 2)

  // A fact that no per-file check reads does not make an entry stale; a fact
  // that another file's checks read does.
  write(root, 'notes.md', 'Fast — simple\n')
  const notes = await runScan({ root, useCache: true })
  assert.deepEqual(notes.cache, { hits: 2, misses: 1, entries: 3 })
  write(root, 'styles.css', ':root { --brand: #ff0000 }\n')
  const palette = await runScan({ root, useCache: true })
  assert.equal(palette.cache.hits, 1)
  assert.deepEqual(palette.cache, { hits: 1, misses: 2, entries: 3 })

  // Without the option nothing is read or written.
  const plain = await runScan({ root })
  assert.equal(plain.cache, null)
  assert.equal(fs.existsSync(path.join(root, '.fiai', 'cache')), true)
})
