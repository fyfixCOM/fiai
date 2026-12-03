import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { AGENTS, AGENT_IDS, agentById } from '../agents.mjs'
import { packageRoot } from '../build.mjs'
import { NAME, VERSION } from '../meta.mjs'
import { SKILLS, SKILL_NAMES } from '../skills/index.mjs'
import { err, out } from '../term.mjs'

export const MARKER = 'FIAI_VERSION'
export const BEGIN = '<!-- fiai:start -->'
export const END = '<!-- fiai:end -->'

export function toPosix(p) {
  return p.split(path.sep).join('/')
}

export function skillSourceDir() {
  return path.join(packageRoot(), 'skills')
}

export function selectedAgents(flags) {
  const list = flags.agent ? [].concat(flags.agent) : null
  if (!list) return null
  if (list.includes('all')) return AGENTS
  const agents = []
  for (const id of list) {
    const agent = agentById(id)
    if (!agent) throw new Error(`Unknown agent "${id}". Known agents: ${AGENT_IDS.join(', ')}, or "all".`)
    if (!agents.includes(agent)) agents.push(agent)
  }
  return agents
}

export function detectAgents(root, location) {
  const base = location === 'global' ? os.homedir() : root
  return AGENTS.filter((agent) => {
    const dirs = [agent.dir, agent.globalDir].filter(Boolean)
    return dirs.some((d) => fs.existsSync(path.join(base, d.split('/')[0])))
  })
}

// One target per folder. Agents that share a folder share the target, so the
// skills are copied once.
export function resolveTargets({ root, location = 'project', agents = null, dir = null }) {
  if (dir) {
    const abs = path.resolve(root, dir)
    return [
      {
        path: abs,
        rel: toPosix(path.relative(root, abs)) || '.',
        agents: [{ id: 'custom', label: 'Custom folder' }],
        entry: null,
      },
    ]
  }
  const list = agents ?? detectAgents(root, location)
  if (list.length === 0) {
    // Nothing was detected, so use the folder most agents read.
    const rel = '.agents/skills'
    const abs = location === 'global' ? path.join(os.homedir(), rel) : path.join(root, rel)
    return [
      {
        path: abs,
        rel,
        agents: [{ id: 'agents', label: 'Shared .agents folder' }],
        entry: location === 'global' ? null : 'AGENTS.md',
      },
    ]
  }
  const targets = new Map()
  for (const agent of list) {
    const rel = location === 'global' ? agent.globalDir || agent.dir : agent.dir
    const abs = location === 'global' ? path.join(os.homedir(), rel) : path.join(root, rel)
    const existing = targets.get(abs)
    if (existing) {
      existing.agents.push(agent)
      continue
    }
    targets.set(abs, {
      path: abs,
      rel: toPosix(rel),
      agents: [agent],
      entry: location === 'global' ? null : agent.entry,
    })
  }
  return [...targets.values()]
}

export function collisions(targets) {
  const warnings = new Set()
  for (const a of targets) {
    for (const b of targets) {
      if (a === b) continue
      for (const agent of a.agents) {
        if ((agent.readsAlso || []).includes(b.rel)) {
          warnings.add(`${agent.label} reads both ${a.rel} and ${b.rel}, so it will see the same skills twice.`)
        }
      }
    }
  }
  return [...warnings]
}

export function installSkills(target, names, dryRun) {
  const installed = []
  for (const name of names) {
    const src = path.join(skillSourceDir(), name)
    if (!fs.existsSync(src)) throw new Error(`Skill "${name}" is missing from the package. Run "fiai build".`)
    const dest = path.join(target.path, name)
    if (!dryRun) {
      fs.rmSync(dest, { recursive: true, force: true })
      fs.cpSync(src, dest, { recursive: true })
      fs.writeFileSync(path.join(dest, MARKER), `${VERSION}\n`)
    }
    installed.push({ name, dest })
  }
  return installed
}

export function pointerBlock(entries) {
  const lines = [
    BEGIN,
    `## ${NAME}`,
    '',
    'This project uses fiai. For interface, copy, code, accessibility, or responsive work, read the matching skill before you start:',
    '',
  ]
  for (const { name, rel } of entries) {
    const skill = SKILLS.find((s) => s.name === name)
    lines.push(`- ${skill.title}: \`${rel}\``)
  }
  lines.push(
    '',
    'Direction for visual work is in `fiai.direction.md`. Facts that may appear in copy are in `fiai.evidence.json`. Run `npx fiai scan` before handing work over.',
    END,
  )
  return lines.join('\n')
}

// The block is replaced when it is already there, so installing twice does
// not duplicate it.
export function writePointer(file, block) {
  const lines = fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split(/\r?\n/) : []
  const start = lines.indexOf(BEGIN)
  const end = start === -1 ? -1 : lines.indexOf(END, start)
  const blockLines = block.split('\n')
  if (start !== -1 && end !== -1) {
    lines.splice(start, end - start + 1, ...blockLines)
  } else {
    if (lines.length && lines[lines.length - 1] !== '') lines.push('')
    lines.push(...blockLines)
  }
  fs.writeFileSync(file, lines.join('\n').replace(/\n+$/, '') + '\n')
}

export function removePointer(file) {
  if (!fs.existsSync(file)) return false
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/)
  const start = lines.indexOf(BEGIN)
  const end = start === -1 ? -1 : lines.indexOf(END, start)
  if (start === -1 || end === -1) return false
  lines.splice(start, end - start + 1)
  const text = lines
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/^\n+/, '')
  if (text.trim() === '') {
    fs.rmSync(file)
    return true
  }
  fs.writeFileSync(file, text.endsWith('\n') ? text : `${text}\n`)
  return true
}

export async function run({ flags, cwd }) {
  const root = path.resolve(cwd, flags.root || '.')
  const location = flags.global ? 'global' : 'project'
  const dryRun = Boolean(flags['dry-run'])
  const agents = selectedAgents(flags)
  const names = flags.skill ? [].concat(flags.skill) : SKILL_NAMES
  for (const name of names) {
    if (!SKILL_NAMES.includes(name)) {
      throw new Error(`Unknown skill "${name}". Known skills: ${SKILL_NAMES.join(', ')}.`)
    }
  }
  const targets = resolveTargets({ root, location, agents, dir: flags.dir })
  for (const warning of collisions(targets)) err(`warning: ${warning}\n`)
  const byEntry = new Map()
  for (const target of targets) {
    const installed = installSkills(target, names, dryRun)
    out(
      `${dryRun ? 'would install' : 'installed'} ${names.length} skill(s) to ${target.path} (${target.agents
        .map((a) => a.label)
        .join(', ')})\n`,
    )
    if (!target.entry || flags['no-pointer']) continue
    if (!byEntry.has(target.entry)) byEntry.set(target.entry, new Map())
    const entries = byEntry.get(target.entry)
    for (const { name, dest } of installed) {
      if (!entries.has(name)) entries.set(name, { name, rel: toPosix(path.relative(root, dest)) })
    }
  }
  if (flags['no-pointer']) out('No pointer written (--no-pointer).\n')
  for (const [entry, entries] of byEntry) {
    if (!dryRun) writePointer(path.join(root, entry), pointerBlock([...entries.values()]))
    out(`${dryRun ? 'would write' : 'wrote'} the pointer in ${entry}\n`)
  }
  if (flags.mcp) {
    const mcpPath = path.join(root, '.mcp.json')
    let config = {}
    if (fs.existsSync(mcpPath)) {
      try {
        config = JSON.parse(fs.readFileSync(mcpPath, 'utf8')) || {}
      } catch {
        throw new Error('.mcp.json exists but is not valid JSON.')
      }
    }
    config.mcpServers = config.mcpServers || {}
    config.mcpServers.fiai = { command: 'npx', args: ['--yes', '@fyfix/fiai', 'mcp'] }
    if (!dryRun) fs.writeFileSync(mcpPath, `${JSON.stringify(config, null, 2)}\n`)
    out(`${dryRun ? 'would write' : 'wrote'} MCP server entry to .mcp.json\n`)
  }
  if (location === 'global') out('A global install has no project pointer; agents load the skills from their user folder.\n')
  out(dryRun ? '\nDry run: nothing was written.\n' : '\nStart a new agent session so it loads the skills.\n')
  return 0
}
