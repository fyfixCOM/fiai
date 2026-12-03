import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { parseArgs, run } from '../src/cli.mjs'
import { packageRoot } from '../src/build.mjs'
import { VERSION } from '../src/meta.mjs'
import { SKILL_NAMES } from '../src/skills/index.mjs'
import { capture, gitRepo, read, tmpDir, write } from './helpers.mjs'

const PAGE = '<!doctype html>\n<html lang="en">\n<body>\n  <h1>Fast — simple</h1>\n  <img src="a.png" />\n</body>\n</html>\n'

function project() {
  const root = tmpDir()
  write(root, 'index.html', PAGE)
  write(root, 'styles.css', '.hero { height: 100vh }\n')
  return root
}

const cli = (argv, root) => capture(() => run(argv, root))

test('parseArgs reads flags, short flags, and positionals', () => {
  assert.deepEqual(parseArgs(['scan', 'src', '--format', 'json']), {
    flags: { format: 'json' },
    positional: ['scan', 'src'],
  })
  assert.deepEqual(parseArgs(['install', '--agent', 'claude', '--agent', 'codex']).flags.agent, ['claude', 'codex'])
  assert.deepEqual(parseArgs(['scan', '--changed']).flags, { changed: true })
  assert.deepEqual(parseArgs(['scan', '--format=json']).flags, { format: 'json' })
  assert.deepEqual(parseArgs(['scan', '-q', '-s', 'error']).flags, { quiet: true, severity: 'error' })
  assert.deepEqual(parseArgs(['scan', '--', '--not-a-flag']).positional, ['scan', '--not-a-flag'])
  assert.deepEqual(parseArgs(['-v']).flags, { version: true })
  assert.deepEqual(parseArgs(['scan', '--root']).flags, { root: true })
})

test('version, help, and unknown commands', async () => {
  const version = await cli(['--version'])
  assert.equal(version.code, 0)
  assert.equal(version.stdout, `fiai ${VERSION}\n`)

  const help = await cli([])
  assert.equal(help.code, 0)
  assert.match(help.stdout, /Usage/)

  const unknown = await cli(['frobnicate'])
  assert.equal(unknown.code, 2)
  assert.match(unknown.stderr, /Unknown command "frobnicate"/)
})

test('init creates the three project files once', async () => {
  const root = tmpDir()
  const first = await cli(['init'], root)
  assert.equal(first.code, 0)
  for (const file of ['fiai.config.json', 'fiai.direction.md', 'fiai.evidence.json']) {
    assert.ok(fs.existsSync(path.join(root, file)), file)
  }
  assert.equal(JSON.parse(read(root, 'fiai.config.json')).profile, 'product')

  const again = await cli(['init'], root)
  assert.match(again.stdout, /kept\s+fiai\.config\.json/)

  write(root, 'fiai.config.json', '{}')
  await cli(['init', '--force'], root)
  assert.equal(JSON.parse(read(root, 'fiai.config.json')).profile, 'product')

  const bad = await cli(['init', '--profile', 'nope'], root)
  assert.equal(bad.code, 2)
  assert.match(bad.stderr, /Unknown profile/)
})

test('scan reports, filters, and sets the exit code', async () => {
  const root = project()
  const text = await cli(['scan'], root)
  assert.equal(text.code, 1)
  assert.match(text.stdout, /Gate: FAIL/)

  const json = await cli(['scan', '--format', 'json'], root)
  assert.equal(json.code, 1)
  const parsed = JSON.parse(json.stdout)
  assert.ok(parsed.findings.length > 0)
  assert.deepEqual(parsed.files, ['index.html', 'styles.css'])

  const errors = await cli(['scan', '--severity', 'error', '--quiet'], root)
  assert.match(errors.stdout, /Gate: FAIL/)

  const scoped = await cli(['scan', 'styles.css', '--format', 'json'], root)
  assert.deepEqual(JSON.parse(scoped.stdout).files, ['styles.css'])

  const bad = await cli(['scan', '--format', 'xml'], root)
  assert.equal(bad.code, 2)
  assert.match(bad.stderr, /Unknown format/)
})

test('fix applies the mechanical fixes, and a dry run writes nothing', async () => {
  const root = tmpDir()
  write(root, 'a.html', '<p>Fast — simple</p>\n')
  const dry = await cli(['fix', '--dry-run'], root)
  assert.equal(dry.code, 0)
  assert.match(dry.stdout, /would fix a\.html/)
  assert.equal(read(root, 'a.html'), '<p>Fast — simple</p>\n')

  const real = await cli(['fix'], root)
  assert.equal(real.code, 0)
  assert.equal(read(root, 'a.html'), '<p>Fast, simple</p>\n')

  const none = await cli(['fix'], root)
  assert.match(none.stdout, /Nothing to fix/)
})

test('baseline records the findings, then the gate passes until one is new', async () => {
  const root = project()
  const saved = await cli(['baseline'], root)
  assert.equal(saved.code, 0)
  assert.ok(fs.existsSync(path.join(root, '.fiai/baseline.json')))

  const clean = await cli(['scan', '--quiet'], root)
  assert.equal(clean.code, 0)
  assert.match(clean.stdout, /Gate: PASS/)

  const cleared = await cli(['baseline', '--clear'], root)
  assert.equal(cleared.code, 0)
  assert.equal(fs.existsSync(path.join(root, '.fiai/baseline.json')), false)
})

test('rules lists the model and explains one rule', async () => {
  const list = await cli(['rules'])
  assert.equal(list.code, 0)
  assert.match(list.stdout, /40 rules in 4 stages/)
  assert.match(list.stdout, /F-01/)

  const one = await cli(['rules', 'f-02'])
  assert.match(one.stdout, /Every number has a source/)
  assert.match(one.stdout, /Machine check/)

  const unknown = await cli(['rules', 'Z-99'])
  assert.equal(unknown.code, 2)

  const checks = await cli(['rules', '--checks'])
  assert.match(checks.stdout, /copy\/em-dash/)

  const json = JSON.parse((await cli(['rules', '--json'])).stdout)
  assert.equal(json.length, 40)
})

test('build is in sync with the rule source', async () => {
  const check = await cli(['build', '--check'])
  assert.equal(check.code, 0)
  assert.match(check.stdout, /up to date/)

  const root = tmpDir()
  const missing = await cli(['build', '--check', '--root', root])
  assert.equal(missing.code, 1)
  assert.match(missing.stderr, /out of date/)

  const built = await cli(['build', '--root', root])
  assert.equal(built.code, 0)
  for (const name of SKILL_NAMES) assert.ok(fs.existsSync(path.join(root, 'skills', name, 'SKILL.md')))
  assert.ok(fs.existsSync(path.join(root, 'dist/fiai.md')))
  assert.ok(fs.existsSync(path.join(root, 'docs/rules.md')))
  assert.ok(fs.existsSync(path.join(root, 'docs/checks.md')))
  assert.equal((await cli(['build', '--check', '--root', root])).code, 0)
})

test('install copies the skills for a detected agent and writes a pointer', async () => {
  const root = tmpDir()
  fs.mkdirSync(path.join(root, '.claude'))
  write(root, 'CLAUDE.md', '# Project\n\nKeep this.\n')

  const first = await cli(['install'], root)
  assert.equal(first.code, 0)
  assert.match(first.stdout, /\.claude\/skills/)
  for (const name of SKILL_NAMES) {
    assert.ok(fs.existsSync(path.join(root, '.claude/skills', name, 'SKILL.md')), name)
  }
  assert.equal(read(root, '.claude/skills/fiai/VERSION'), `${VERSION}\n`)
  let pointer = read(root, 'CLAUDE.md')
  assert.match(pointer, /Keep this\./)
  assert.match(pointer, /<!-- fiai:start -->/)
  assert.match(pointer, /fiai-interface/)

  const second = await cli(['install'], root)
  assert.equal(second.code, 0)
  pointer = read(root, 'CLAUDE.md')
  assert.equal(pointer.match(/fiai:start/g).length, 1)

  const removed = await cli(['uninstall'], root)
  assert.equal(removed.code, 0)
  assert.equal(fs.existsSync(path.join(root, '.claude/skills/fiai')), false)
  pointer = read(root, 'CLAUDE.md')
  assert.match(pointer, /Keep this\./)
  assert.equal(pointer.includes('fiai'), false)
})

test('install falls back to the shared folder when no agent is detected', async () => {
  const root = tmpDir()
  const result = await cli(['install'], root)
  assert.equal(result.code, 0)
  assert.ok(fs.existsSync(path.join(root, '.agents/skills/fiai/SKILL.md')))
  assert.match(read(root, 'AGENTS.md'), /fiai:start/)
})

test('install --mcp writes and merges .mcp.json', async () => {
  const root = tmpDir()
  write(root, '.mcp.json', JSON.stringify({ mcpServers: { other: { command: 'node' } } }))
  const dry = await cli(['install', '--mcp', '--dry-run'], root)
  assert.equal(dry.code, 0)
  assert.equal(JSON.parse(read(root, '.mcp.json')).mcpServers.fiai, undefined)

  const result = await cli(['install', '--mcp'], root)
  assert.equal(result.code, 0)
  const mcp = JSON.parse(read(root, '.mcp.json'))
  assert.deepEqual(mcp.mcpServers.other, { command: 'node' })
  assert.deepEqual(mcp.mcpServers.fiai, { command: 'npx', args: ['--yes', '@fyfix/fiai', 'mcp'] })
})

test('install accepts an agent, a skill, a folder, and a dry run', async () => {
  const root = tmpDir()
  const picked = await cli(['install', '--agent', 'claude', '--skill', 'fiai-copy'], root)
  assert.equal(picked.code, 0)
  assert.ok(fs.existsSync(path.join(root, '.claude/skills/fiai-copy/SKILL.md')))
  assert.equal(fs.existsSync(path.join(root, '.claude/skills/fiai')), false)

  const before = read(root, 'CLAUDE.md')
  const custom = await cli(['install', '--dir', 'custom/skills', '--no-pointer'], root)
  assert.equal(custom.code, 0)
  assert.ok(fs.existsSync(path.join(root, 'custom/skills/fiai/SKILL.md')))
  assert.match(custom.stdout, /No pointer written/)
  assert.equal(read(root, 'CLAUDE.md'), before)

  const dry = await cli(['install', '--agent', 'cursor', '--dry-run'], root)
  assert.equal(dry.code, 0)
  assert.match(dry.stdout, /Dry run/)
  assert.equal(fs.existsSync(path.join(root, '.cursor')), false)

  const unknown = await cli(['install', '--agent', 'nope'], root)
  assert.equal(unknown.code, 2)
  assert.match(unknown.stderr, /Unknown agent/)
})

test('the hook is installed once and can be removed', async () => {
  const root = tmpDir()
  const noGit = await cli(['hook'], root)
  assert.equal(noGit.code, 2)
  assert.match(noGit.stderr, /git repository/)

  fs.mkdirSync(path.join(root, '.git/hooks'), { recursive: true })
  const first = await cli(['hook'], root)
  assert.equal(first.code, 0)
  const file = path.join(root, '.git/hooks/pre-commit')
  assert.match(read(root, '.git/hooks/pre-commit'), /# fiai:start/)
  assert.match(read(root, '.git/hooks/pre-commit'), /scan --staged --severity error/)
  assert.ok(fs.statSync(file).mode & 0o111)

  await cli(['hook'], root)
  assert.equal(read(root, '.git/hooks/pre-commit').match(/fiai:start/g).length, 1)

  const removed = await cli(['hook', 'uninstall'], root)
  assert.equal(removed.code, 0)
  assert.equal(fs.existsSync(file), false)
})

test('the hook leaves an existing hook in place', async () => {
  const root = tmpDir()
  fs.mkdirSync(path.join(root, '.git/hooks'), { recursive: true })
  write(root, '.git/hooks/pre-commit', '#!/bin/sh\necho "other hook"\n')
  await cli(['hook'], root)
  let hook = read(root, '.git/hooks/pre-commit')
  assert.match(hook, /echo "other hook"/)
  assert.match(hook, /fiai:start/)
  await cli(['hook', 'uninstall'], root)
  hook = read(root, '.git/hooks/pre-commit')
  assert.match(hook, /echo "other hook"/)
  assert.equal(hook.includes('fiai'), false)
})

test('doctor reports what is missing and what is in place', async () => {
  const root = tmpDir()
  const empty = await cli(['doctor'], root)
  assert.equal(empty.code, 1)
  assert.match(empty.stdout, /Direction file/)
  assert.match(empty.stdout, /problem\(s\)/)

  await cli(['init'], root)
  const ready = await cli(['doctor'], root)
  assert.equal(ready.code, 0)
  assert.match(ready.stdout, /Everything is in place/)
})

test('explain describes one check and refuses a guess', async () => {
  const one = await cli(['explain', 'a11y/contrast'])
  assert.equal(one.code, 0)
  assert.match(one.stdout, /^a11y\/contrast\n/)
  assert.match(one.stdout, /Severity: error {4}Group: a11y {4}Rule: P-01/)
  assert.match(one.stdout, /How to fix\n {2}Darken the text/)
  assert.match(one.stdout, /#### P-01 ·/)
  assert.match(one.stdout, /fiai-ignore a11y\/contrast/)
  // P-01 has one check, so there is nothing else to list.
  assert.equal(one.stdout.includes('Other checks'), false)

  const short = await cli(['explain', 'em-dash'])
  assert.match(short.stdout, /^copy\/em-dash/)
  const shared = await cli(['explain', 'a11y/button-no-type'])
  assert.match(shared.stdout, /Other checks for P-03: a11y\/img-no-alt, a11y\/icon-button-no-name, a11y\/input-no-label/)

  const json = JSON.parse((await cli(['explain', 'button-no-type', '--json'])).stdout)
  assert.equal(json.id, 'a11y/button-no-type')
  assert.equal(json.fixable, true)
  assert.ok(json.advice.length > 10)
  assert.ok(json.related.includes('a11y/img-no-alt'))

  // A name that is the whole group, or fits several checks, needs an id.
  const many = await cli(['explain', 'a11y'])
  assert.equal(many.code, 2)
  assert.match(many.stderr, /matches 9 checks/)
  const oneName = await cli(['explain', 'button'])
  assert.match(oneName.stdout, /^a11y\/button-no-type/)

  const unknown = await cli(['explain', 'nope'])
  assert.equal(unknown.code, 2)
  assert.match(unknown.stderr, /Unknown check/)

  const none = await cli(['explain'])
  assert.equal(none.code, 2)
  assert.match(none.stderr, /Give a check id/)
})

const REPORT = `fiai verdict: FAIL
Mode: audit
Scope: The pricing page

MUST rules
| Rule | Result | Evidence |
|---|---|---|
| F-01 | PASS | No invented assets; the logo is a placeholder. |
| P-01 | FAIL | Muted text is 3.1:1 on white. |

REASONED rules
| Rule | Kept | Reason |
|---|---|---|
| S-02 | One gradient | Separates the hero on small screens. |

TIDY rules: all fixed
Ownable detail: the price table shows the annual saving
Assumptions: none
Open questions: the logo
Not done: the comparison table
Scanner: fiai scan: 1 error, 2 warnings (pricing.html)
`

test('verdict checks a report file and prints the template', async () => {
  const root = tmpDir()
  write(root, 'good.md', REPORT)
  write(root, 'bad.md', REPORT.replace('| P-01 | FAIL | Muted text is 3.1:1 on white. |', '| P-01 | FAIL | looks good |'))

  const good = await cli(['verdict', 'good.md'], root)
  assert.equal(good.code, 0)
  assert.match(good.stdout, /fiai verdict: FAIL/)
  assert.match(good.stdout, /MUST rules: 2 listed: 1 PASS, 1 FAIL, 0 N\/A/)
  assert.match(good.stdout, /The verdict report is valid\./)

  const bad = await cli(['verdict', 'bad.md'], root)
  assert.equal(bad.code, 1)
  assert.match(bad.stdout, /P-01: the evidence is missing/)
  assert.match(bad.stdout, /not valid: 1 error\(s\)/)

  const json = JSON.parse((await cli(['verdict', 'bad.md', '--json'], root)).stdout)
  assert.equal(json.valid, false)
  assert.equal(json.counts.fail, 1)

  const missing = await cli(['verdict', 'nope.md'], root)
  assert.equal(missing.code, 2)
  assert.match(missing.stderr, /file not found/)

  const template = await cli(['verdict', '--template'], root)
  assert.equal(template.code, 0)
  assert.match(template.stdout, /^fiai verdict: PASS/)
  assert.match(template.stdout, /\| H-03 \|  \|  \|/)
  assert.match(template.stdout, /\| F-01 \|  \|  \|/)
})

test('the cache reuses findings until a file or a setting changes', async () => {
  const root = project()
  const first = await cli(['scan', '--cache'], root)
  assert.match(first.stdout, /cache: 0 file\(s\) reused, 2 scanned/)
  const second = await cli(['scan', '--cache'], root)
  assert.match(second.stdout, /cache: 2 file\(s\) reused, 0 scanned/)
  assert.equal(second.code, first.code)

  write(root, 'styles.css', '.hero { height: 100dvh }\n')
  const third = await cli(['scan', '--cache'], root)
  assert.match(third.stdout, /cache: 1 file\(s\) reused, 1 scanned/)

  write(root, 'fiai.config.json', JSON.stringify({ severities: { 'copy/em-dash': 'info' } }))
  const fourth = await cli(['scan', '--cache'], root)
  assert.match(fourth.stdout, /cache: 0 file\(s\) reused, 2 scanned/)

  const status = await cli(['cache'], root)
  assert.match(status.stdout, /2 file\(s\) cached/)
  const cleared = await cli(['cache', '--clear'], root)
  assert.match(cleared.stdout, /Removed \.fiai\/cache\/scan\.json/)
  assert.match((await cli(['cache'], root)).stdout, /No cache/)
})

test('the github format writes one annotation per finding', async () => {
  const root = project()
  const gh = await cli(['scan', '--format', 'github'], root)
  assert.equal(gh.code, 1)
  const lines = gh.stdout.trim().split('\n')
  assert.ok(lines.some((line) => line.startsWith('::error file=index.html,line=4,')))
  assert.ok(lines.some((line) => line.startsWith('::notice file=styles.css,')))
  assert.match(lines[lines.length - 1], /Gate: FAIL/)
})

test('playground writes one self-contained page', async () => {
  const root = tmpDir()
  const written = await cli(['playground', '--out', 'pg.html'], root)
  assert.equal(written.code, 0)
  assert.match(written.stdout, /Wrote pg\.html/)
  const html = read(root, 'pg.html')
  assert.ok(html.startsWith('<!doctype html>'))
  assert.ok(html.includes('FiaiPlayground'))

  const where = await cli(['playground'], root)
  assert.match(where.stdout, /playground\/index\.html/)

  const bad = await cli(['playground', '--out'], root)
  assert.equal(bad.code, 2)
  assert.match(bad.stderr, /Give a file after --out/)
})

test('--base reports only what is new since a git ref', async () => {
  const repo = gitRepo()
  write(repo.root, 'page.html', PAGE)
  repo.commit('first')
  write(repo.root, 'page.html', PAGE.replace('</body>', '  <a href="#">x</a>\n</body>'))

  const all = await cli(['scan', '--no-baseline', '--format', 'json'], repo.root)
  const base = await cli(['scan', '--base', 'HEAD', '--format', 'json'], repo.root)
  assert.equal(base.code, 1)
  const before = JSON.parse(all.stdout)
  const after = JSON.parse(base.stdout)
  assert.deepEqual(after.findings.map((f) => f.check), ['ui/dead-link'])
  assert.equal(after.base.ref, 'HEAD')
  assert.equal(after.base.commit.length, 40)
  assert.equal(after.base.hidden, before.findings.length - 1)

  const text = await cli(['scan', '--base', 'HEAD'], repo.root)
  assert.match(text.stdout, /finding\(s\) already in HEAD \([0-9a-f]{7}\) are not shown/)

  const unknown = await cli(['scan', '--base', 'nope'], repo.root)
  assert.equal(unknown.code, 2)
  assert.match(unknown.stderr, /Cannot resolve "nope"/)
  const both = await cli(['scan', '--base', 'HEAD', '--changed'], repo.root)
  assert.equal(both.code, 2)
  assert.match(both.stderr, /not both/)
  const noRef = await cli(['scan', '--base'], repo.root)
  assert.equal(noRef.code, 2)
  assert.match(noRef.stderr, /Give a git ref/)
  const watching = await cli(['scan', '--watch', '--staged'], repo.root)
  assert.equal(watching.code, 2)
})

test('a reader that goes away is not a crash', async () => {
  const bin = path.join(packageRoot(), 'bin', 'fiai.mjs')
  const child = spawn(process.execPath, [bin, 'rules'], { stdio: ['ignore', 'pipe', 'pipe'] })
  let stderr = ''
  child.stderr.setEncoding('utf8')
  child.stderr.on('data', (chunk) => {
    stderr += chunk
  })
  child.stdout.once('data', () => child.stdout.destroy())
  const code = await new Promise((resolve) => child.on('close', resolve))
  assert.equal(code, 0)
  assert.equal(stderr, '')
})
