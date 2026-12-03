import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { AGENTS } from '../agents.mjs'
import { loadBaseline } from '../core/baseline.mjs'
import { loadConfig } from '../core/config.mjs'
import { loadDirection } from '../core/direction.mjs'
import { loadLedger } from '../core/evidence.mjs'
import { VERSION } from '../meta.mjs'
import { SKILL_NAMES } from '../skills/index.mjs'
import { out } from '../term.mjs'
import { HOOK_START, hookPath } from './hook.mjs'
import { MARKER, skillSourceDir } from './install.mjs'

function findInstalls(base, global) {
  const found = []
  for (const agent of AGENTS) {
    const rel = global ? agent.globalDir || agent.dir : agent.dir
    for (const name of SKILL_NAMES) {
      const dir = path.join(base, rel, name)
      const marker = path.join(dir, MARKER)
      if (!fs.existsSync(marker)) continue
      found.push({ dir, version: fs.readFileSync(marker, 'utf8').trim() })
    }
  }
  return found
}

export async function run({ flags, cwd }) {
  const root = path.resolve(cwd, flags.root || '.')
  const { config, path: configPath, warnings } = await loadConfig(root)
  const direction = loadDirection(root, config)
  const ledger = loadLedger(root, config)
  const lines = []
  let problems = 0
  const check = (ok, label, detail = '') => {
    if (!ok) problems++
    lines.push(`${ok ? 'ok  ' : 'warn'} ${label}${detail ? `: ${detail}` : ''}`)
  }

  const [major, minor] = process.versions.node.split('.').map(Number)
  check(major > 20 || (major === 20 && minor >= 12), 'Node.js', process.versions.node)
  check(Boolean(configPath), 'Config', configPath ? path.basename(configPath) : 'none found, using defaults')
  for (const warning of warnings) lines.push(`warn config: ${warning}`)

  check(
    direction.exists,
    'Direction file',
    direction.exists
      ? `${config.direction}${direction.palette.size ? `, ${direction.palette.size} palette color(s)` : ', no palette yet'}`
      : `${config.direction} is missing`,
  )
  if (!ledger.exists) {
    check(false, 'Evidence ledger', `${config.evidence} is missing`)
  } else {
    check(ledger.valid, 'Evidence ledger', ledger.valid ? `${ledger.facts.length} fact(s), ${ledger.claims.length} claim(s), ${ledger.testimonials.length} testimonial(s)` : ledger.errors.join('; '))
    const unsourced = [...ledger.facts, ...ledger.claims, ...ledger.testimonials].filter((e) => !e?.source).length
    check(unsourced === 0, 'Ledger entries have a source', unsourced ? `${unsourced} without one` : '')
  }

  const missing = SKILL_NAMES.filter((n) => !fs.existsSync(path.join(skillSourceDir(), n, 'SKILL.md')))
  check(missing.length === 0, 'Packaged skills', missing.length ? `missing: ${missing.join(', ')}` : `${SKILL_NAMES.length} skills`)

  for (const [label, base, global] of [
    ['Project install', root, false],
    ['Global install', os.homedir(), true],
  ]) {
    const installs = findInstalls(base, global)
    if (installs.length === 0) {
      lines.push(`--   ${label}: none`)
      continue
    }
    const stale = installs.filter((i) => i.version !== VERSION)
    check(stale.length === 0, label, `${installs.length} skill(s) installed${stale.length ? `, ${stale.length} from another version (${[...new Set(stale.map((s) => s.version))].join(', ')}). Run "fiai install" to update` : `, version ${VERSION}`}`)
  }

  const hook = hookPath(root)
  const hookInstalled = fs.existsSync(hook) && fs.readFileSync(hook, 'utf8').includes(HOOK_START)
  lines.push(`${hookInstalled ? 'ok  ' : '--  '}Pre-commit hook${hookInstalled ? '' : ': not installed'}`)

  const baseline = loadBaseline(root, config)
  lines.push(`${baseline ? 'ok  ' : '--  '}Baseline${baseline ? `: ${baseline.size} fingerprint(s)` : ': none'}`)

  out(lines.join('\n') + '\n')
  out(problems ? `\n${problems} problem(s).\n` : '\nEverything is in place.\n')
  return problems ? 1 : 0
}
