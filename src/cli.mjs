import { NAME, VERSION } from './meta.mjs'
import { err, out } from './term.mjs'
import * as init from './commands/init.mjs'
import * as scan from './commands/scan.mjs'
import * as fix from './commands/fix.mjs'
import * as build from './commands/build.mjs'
import * as rules from './commands/rules.mjs'
import * as explain from './commands/explain.mjs'
import * as verdict from './commands/verdict.mjs'
import * as install from './commands/install.mjs'
import * as uninstall from './commands/uninstall.mjs'
import * as doctor from './commands/doctor.mjs'
import * as baseline from './commands/baseline.mjs'
import * as cache from './commands/cache.mjs'
import * as hook from './commands/hook.mjs'
import * as mcp from './commands/mcp.mjs'
import * as playground from './commands/playground.mjs'

const COMMANDS = {
  init,
  scan,
  fix,
  build,
  rules,
  explain,
  verdict,
  install,
  uninstall,
  doctor,
  baseline,
  cache,
  hook,
  mcp,
  playground,
}

const BOOLEAN = new Set([
  'help',
  'version',
  'quiet',
  'json',
  'checks',
  'changed',
  'staged',
  'no-baseline',
  'cache',
  'no-cache',
  'watch',
  'dry-run',
  'global',
  'force',
  'clear',
  'no-pointer',
  'template',
])
const MULTI = new Set(['agent', 'skill'])
const SHORT = { h: 'help', v: 'version', q: 'quiet', f: 'format', s: 'severity', a: 'agent' }

export function parseArgs(argv) {
  const flags = {}
  const positional = []
  const set = (name, value) => {
    if (MULTI.has(name)) flags[name] = [...(flags[name] || []), value]
    else flags[name] = value
  }
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === '--') {
      positional.push(...argv.slice(i + 1))
      break
    }
    if (arg.startsWith('--')) {
      const eq = arg.indexOf('=')
      if (eq !== -1) {
        set(arg.slice(2, eq), arg.slice(eq + 1))
        continue
      }
      const name = arg.slice(2)
      if (BOOLEAN.has(name)) {
        set(name, true)
        continue
      }
      const next = argv[i + 1]
      if (next === undefined || next.startsWith('--')) {
        set(name, true)
        continue
      }
      set(name, next)
      i++
      continue
    }
    if (arg.startsWith('-') && arg.length > 1) {
      const name = SHORT[arg.slice(1)]
      if (!name) {
        positional.push(arg)
        continue
      }
      if (BOOLEAN.has(name)) {
        set(name, true)
        continue
      }
      const next = argv[i + 1]
      set(name, next === undefined || next.startsWith('-') ? true : next)
      if (next !== undefined && !next.startsWith('-')) i++
      continue
    }
    positional.push(arg)
  }
  return { flags, positional }
}

export function help() {
  return `${NAME} ${VERSION}
Rules and a scanner that keep AI coding agents from shipping generic UI, copy, and code.

Usage
  ${NAME} <command> [options]

Commands
  init        Create fiai.config.json, fiai.direction.md, and fiai.evidence.json
  scan        Scan files for slop and rule violations
  fix         Apply the mechanical fixes
  build       Regenerate skills/, dist/fiai.md, docs/rules.md, docs/checks.md, and the playground
  rules       List the rules, or explain one
  explain     Explain one machine check: what it catches, how to fix it, and its rule
  verdict     Check an agent's verdict report against the hand-over rules
  install     Copy the skills into an agent's skills folder
  uninstall   Remove installed skills and the pointer block
  doctor      Check the setup
  baseline    Record the current findings so the gate fails only on new ones
  cache       Show or clear the per-file scan cache
  hook        Install or remove the pre-commit hook
  mcp         Run the MCP server on standard input and output
  playground  Print or write the browser playground

Scan options
  --format text|json|sarif|markdown|github  Output format (default: text)
  --severity info|warning|error     Lowest severity to report (default: info)
  --changed                         Scan files changed since the last commit
  --staged                          Scan files staged for commit
  --base <ref>                      Report only the findings that are new since a git ref
  --no-baseline                     Ignore the baseline
  --cache                           Reuse the findings of files that have not changed
  --no-cache                        Do not use the cache, whatever the config says
  --watch                           Scan again whenever a file changes
  --quiet                           Print only the summary
  --root <dir>                      Project root (default: current directory)

Fix options
  --dry-run                          Show what would change without writing

Verdict options
  --template                         Print the report to fill in
  --json                             Print the result as JSON

Install options
  --agent <id>    Agent to install for; repeatable. "all" for every agent.
  --skill <name>  Skill to install; repeatable. Default: every skill.
  --mcp           Write the @fyfix/fiai MCP server entry to .mcp.json.
  --global        Install into the home directory
  --dir <path>    Install into this folder instead of an agent's
  --dry-run       Show what would happen

Playground options
  --out <file>    Write the playground to this file

Other
  --help, --version
`
}

export async function run(argv, cwd = process.cwd()) {
  const { flags, positional } = parseArgs(argv)
  const name = positional[0]
  if (flags.version || name === 'version') {
    out(`${NAME} ${VERSION}\n`)
    return 0
  }
  if (!name || flags.help || name === 'help') {
    out(help())
    return name && !flags.help ? 2 : 0
  }
  const command = COMMANDS[name]
  if (!command) {
    err(`Unknown command "${name}".\n\n${help()}`)
    return 2
  }
  try {
    return await command.run({ flags, positional: positional.slice(1), cwd })
  } catch (e) {
    err(`${e.message}\n`)
    return 2
  }
}
