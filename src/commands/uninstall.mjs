import fs from 'node:fs'
import path from 'node:path'
import { AGENTS } from '../agents.mjs'
import { SKILL_NAMES } from '../skills/index.mjs'
import { out } from '../term.mjs'
import { MARKER, removePointer, resolveTargets, selectedAgents } from './install.mjs'

export async function run({ flags, cwd }) {
  const root = path.resolve(cwd, flags.root || '.')
  const location = flags.global ? 'global' : 'project'
  const dryRun = Boolean(flags['dry-run'])
  const explicit = Boolean(flags.agent || flags.dir)
  // Without a selection, look in every folder an agent could have used, so
  // that a skill installed earlier is still found.
  const agents = selectedAgents(flags) ?? (flags.dir ? null : AGENTS)
  const targets = resolveTargets({ root, location, agents, dir: flags.dir })
  let removed = 0
  for (const target of targets) {
    for (const name of SKILL_NAMES) {
      const dest = path.join(target.path, name)
      if (!fs.existsSync(path.join(dest, MARKER))) continue
      if (!dryRun) fs.rmSync(dest, { recursive: true, force: true })
      removed++
      out(`${dryRun ? 'would remove' : 'removed'} ${dest}\n`)
    }
  }
  if (!flags['no-pointer'] && location === 'project') {
    const entries = explicit
      ? [...new Set(targets.map((t) => t.entry).filter(Boolean))]
      : [...new Set(AGENTS.map((a) => a.entry))]
    for (const entry of entries) {
      const file = path.join(root, entry)
      if (dryRun) {
        if (fs.existsSync(file)) out(`would clean the pointer in ${entry}\n`)
        continue
      }
      if (removePointer(file)) out(`cleaned the pointer in ${entry}\n`)
    }
  }
  out(
    removed
      ? `\n${removed} skill folder(s) ${dryRun ? 'ready to remove' : 'removed'}.\n`
      : 'No installed fiai skills found.\n',
  )
  return 0
}
