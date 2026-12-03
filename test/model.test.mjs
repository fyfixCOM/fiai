import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { AGENTS, AGENT_IDS, agentById } from '../src/agents.mjs'
import { buildAll, packageRoot, renderSkill } from '../src/build.mjs'
import { CHECKS, checkById, checksForRule } from '../src/checks/index.mjs'
import { GROUPS, PACK_KEYS, PROFILES, SEVERITIES, defaultConfig } from '../src/core/config.mjs'
import { EMPTY_LEDGER } from '../src/core/evidence.mjs'
import { NAME, REPO, VERSION } from '../src/meta.mjs'
import { RULES, STAGES, TIERS, ruleById, rulesByStage, stageOf } from '../src/rules/index.mjs'
import { SKILLS, SKILL_NAMES } from '../src/skills/index.mjs'

const SCOPES = new Set(['copy', 'proof', 'interface', 'code', 'access', 'responsive', 'audit', 'core'])

test('identity', () => {
  assert.equal(NAME, 'fiai')
  assert.match(VERSION, /^\d+\.\d+\.\d+$/)
  assert.equal(REPO, 'https://github.com/fyfixCOM/fiai')
})

test('the rule model is well formed', () => {
  assert.equal(RULES.length, 40)
  assert.deepEqual(
    STAGES.map((s) => s.id),
    ['filter', 'shape', 'prove', 'hand-over'],
  )
  const ids = RULES.map((r) => r.id)
  assert.equal(new Set(ids).size, ids.length)
  for (const rule of RULES) {
    assert.match(rule.id, /^[FSPH]-\d{2}$/)
    assert.ok(TIERS[rule.tier], `${rule.id} has a known tier`)
    assert.ok(rule.title && rule.rule && rule.why, `${rule.id} has text`)
    assert.ok(rule.fails.length > 0, `${rule.id} has a failing example`)
    assert.ok(rule.passes.length > 0, `${rule.id} has a passing example`)
    assert.ok(rule.scopes.length > 0 && rule.scopes.every((s) => SCOPES.has(s)), `${rule.id} scopes`)
    assert.ok(STAGES.includes(stageOf(rule)), `${rule.id} has a stage`)
  }
  assert.deepEqual(
    STAGES.map((s) => rulesByStage(s.id).length),
    [12, 10, 12, 6],
  )
  assert.equal(ruleById('F-01').title, 'Nothing is invented')
  assert.equal(ruleById('nope'), null)
  assert.equal(rulesByStage('hand-over')[0].id, 'H-01')
})

test('the checks are well formed and point at real rules', () => {
  const ids = CHECKS.map((c) => c.id)
  assert.equal(new Set(ids).size, ids.length)
  assert.ok(CHECKS.length >= 50)
  for (const check of CHECKS) {
    assert.match(check.id, /^[a-z0-9]+\/[a-z0-9-]+$/)
    assert.ok(GROUPS.includes(check.group), `${check.id} group`)
    assert.ok(SEVERITIES.includes(check.severity), `${check.id} severity`)
    assert.ok(ruleById(check.rule), `${check.id} rule`)
    assert.ok(check.summary.length > 10, `${check.id} summary`)
    assert.ok(check.advice && check.advice.length > 10, `${check.id} advice`)
    assert.equal(typeof check.run, 'function')
    if (check.group === 'project') assert.equal(check.langs, undefined)
    else assert.ok(Array.isArray(check.langs) && check.langs.length > 0, `${check.id} langs`)
  }
  assert.equal(checkById('copy/em-dash').rule, 'S-09')
  assert.equal(checkById('nope/check'), null)
  assert.ok(checksForRule('F-02').some((c) => c.id === 'proof/unverified-number'))
  assert.equal(checksForRule('H-06').length, 0)
})

test('the skills are well formed and render without leftovers', () => {
  assert.equal(SKILLS.length, 8)
  assert.equal(new Set(SKILL_NAMES).size, SKILLS.length)
  const root = packageRoot()
  for (const skill of SKILLS) {
    const file = path.join(root, 'src/skills/playbooks', skill.playbook)
    assert.ok(fs.existsSync(file), `${skill.name} playbook`)
    const text = renderSkill(skill)
    assert.ok(text.startsWith('---\nname: ' + skill.name + '\n'), skill.name)
    assert.equal(text.includes('<!-- rules -->'), false)
    assert.equal(text.includes('<!-- checks -->'), false)
    const ids = [...text.matchAll(/^#### ([FSPH]-\d{2}) ·/gm)].map((m) => m[1])
    if (skill.scope === 'core') {
      assert.equal(ids.length, RULES.length, 'the core skill carries every rule')
    } else {
      const expected = RULES.filter((r) => r.scopes.includes(skill.scope)).map((r) => r.id)
      assert.deepEqual(ids, expected, `${skill.name} rules`)
    }
    for (const id of ids) assert.ok(ruleById(id), `${skill.name} mentions ${id}`)
  }
})

test('the agent table is well formed', () => {
  assert.equal(new Set(AGENT_IDS).size, AGENTS.length)
  // Several agents read the same shared folder; they must agree on the
  // pointer file, because the installer writes one pointer per folder.
  const entryOf = new Map()
  for (const agent of AGENTS) {
    assert.equal(entryOf.get(agent.dir) ?? agent.entry, agent.entry, `${agent.id} entry for ${agent.dir}`)
    entryOf.set(agent.dir, agent.entry)
  }
  for (const agent of AGENTS) {
    assert.match(agent.id, /^[a-z]+$/)
    assert.ok(agent.label && agent.dir && agent.entry, agent.id)
    assert.match(agent.dir, /^[\w.-]+\/skills$/)
    assert.match(agent.entry, /\.md$/)
    if (agent.globalDir) assert.match(agent.globalDir, /^[\w./-]+\/skills$/)
    if (agent.readsAlso) assert.ok(agent.readsAlso.every((d) => AGENTS.some((a) => a.dir === d)), agent.id)
  }
  assert.equal(agentById('claude').dir, '.claude/skills')
  assert.equal(agentById('nope'), null)
})

test('the shipped JSON files agree with the code', () => {
  const root = packageRoot()
  const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8'))

  const pkg = readJson('package.json')
  assert.equal(pkg.name, `@fyfix/${NAME}`)
  assert.equal(pkg.version, VERSION)
  assert.equal(pkg.license, 'MIT')
  assert.equal(pkg.bin.fiai, 'bin/fiai.mjs')
  assert.equal(pkg.type, 'module')

  const plugin = readJson('.claude-plugin/plugin.json')
  assert.equal(plugin.name, NAME)
  assert.equal(plugin.version, VERSION)
  assert.equal(plugin.license, pkg.license)
  assert.equal(plugin.homepage, REPO)
  assert.equal(plugin.repository, REPO)
  assert.ok(pkg.repository.url.includes(REPO), 'package.json names the repository')
  assert.ok(pkg.files.includes('playground'), 'the playground is packaged')
  assert.ok(fs.existsSync(path.join(root, plugin.skills)), 'the plugin points at the skills folder')

  const configSchema = readJson('schema/fiai.config.schema.json')
  const defaults = defaultConfig()
  assert.deepEqual(Object.keys(configSchema.properties).sort(), Object.keys(defaults).sort())
  assert.deepEqual(configSchema.properties.profile.enum, Object.keys(PROFILES))
  assert.deepEqual(configSchema.properties.gate.properties.failOn.enum, ['info', 'warning', 'error'])
  assert.deepEqual(Object.keys(configSchema.properties.lexicon.properties).sort(), Object.keys(defaults.lexicon).sort())

  const packSchema = readJson('schema/fiai.lexicon-pack.schema.json')
  assert.deepEqual(
    Object.keys(packSchema.properties).filter((k) => k !== '$schema').sort(),
    [...PACK_KEYS].sort(),
  )
  for (const key of Object.keys(defaults)) {
    const prop = configSchema.properties[key]
    if (prop && 'default' in prop) assert.deepEqual(prop.default, defaults[key], key)
  }

  const evidenceSchema = readJson('schema/fiai.evidence.schema.json')
  assert.deepEqual(Object.keys(evidenceSchema.properties).sort(), ['$schema', 'claims', 'facts', 'testimonials', 'version'])
  assert.equal(evidenceSchema.properties.version.const, EMPTY_LEDGER.version)
  for (const key of ['facts', 'claims', 'testimonials']) {
    assert.equal(evidenceSchema.properties[key].default.length, 0)
    assert.ok(evidenceSchema.properties[key].items.$ref.endsWith(key.replace(/s$/, '')), key)
  }
})

test('the README states the real counts', () => {
  const readme = fs.readFileSync(path.join(packageRoot(), 'README.md'), 'utf8')
  assert.ok(readme.includes(`${RULES.length} rules`), 'rules')
  assert.ok(readme.includes(`${CHECKS.length} machine checks`), 'checks')
  assert.ok(readme.includes(`${SKILLS.length} skills`), 'skills')
  assert.ok(readme.includes(`${AGENTS.length} coding agents`), 'agents')
})

test('the build produces skills, the rulebook, and the rules reference', () => {
  const files = buildAll()
  assert.deepEqual(
    [...files.keys()].sort(),
    [
      'dist/fiai.md',
      'docs/checks.md',
      'docs/rules.md',
      'playground/index.html',
      ...SKILL_NAMES.map((n) => `skills/${n}/SKILL.md`),
      'skills/fiai/VERSION',
    ].sort(),
  )
  const rulebook = files.get('dist/fiai.md')
  for (const rule of RULES) assert.ok(rulebook.includes(`#### ${rule.id} ·`), rule.id)
  assert.ok(rulebook.includes('## Running the scanner'))
  const reference = files.get('docs/rules.md')
  for (const rule of RULES) assert.ok(reference.includes(`| ${rule.id} |`), rule.id)
  assert.match(reference, /40 rules: \d+ MUST, \d+ REASONED, \d+ TIDY/)
  const checksDoc = files.get('docs/checks.md')
  for (const check of CHECKS) assert.ok(checksDoc.includes(`\`${check.id}\``), check.id)
  const playground = files.get('playground/index.html')
  assert.ok(playground.startsWith('<!doctype html>'))
  assert.equal(playground.includes('/*__FIAI_BUNDLE__*/'), false)
})
