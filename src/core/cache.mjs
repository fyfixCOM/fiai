// A per-file cache of findings, so that a repeated scan only runs the checks
// on the files that changed. An entry is used when the file and everything
// else its findings depend on are the same as when it was stored:
//
//   - the tool version, the config, the ledger, and the direction file. They
//     are the same for every file, so they are hashed once into the context
//     that every entry key carries;
//   - the file's own content, which is in the key as well;
//   - the project-wide facts that the file's checks read, such as the CSS
//     variables or the palette. The checks read them through a recorder, so
//     an entry goes stale only when a fact it actually used has changed.
//
// The project-wide checks are not cached: they look at the whole tree and
// are cheap. The cache is opt-in; see the "cache" setting and "--cache".

import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { checkById } from '../checks/index.mjs'
import { VERSION } from '../meta.mjs'

export const CACHE_DIR = '.fiai/cache'
export const CACHE_FILE = 'scan.json'
export const CACHE_VERSION = 1

export function cachePath(root) {
  return path.join(root, CACHE_DIR, CACHE_FILE)
}

export function loadCache(root) {
  try {
    const data = JSON.parse(fs.readFileSync(cachePath(root), 'utf8'))
    if (!data || data.version !== CACHE_VERSION || !data.entries || typeof data.entries !== 'object') {
      return { version: CACHE_VERSION, entries: {} }
    }
    return data
  } catch {
    return { version: CACHE_VERSION, entries: {} }
  }
}

export function saveCache(root, cache) {
  try {
    fs.mkdirSync(path.dirname(cachePath(root)), { recursive: true })
    fs.writeFileSync(cachePath(root), JSON.stringify(cache))
    return true
  } catch {
    // A tree that cannot be written to is not a reason to fail a scan.
    return false
  }
}

export function clearCache(root) {
  const dir = path.join(root, CACHE_DIR)
  if (!fs.existsSync(dir)) return false
  fs.rmSync(dir, { recursive: true, force: true })
  return true
}

const hash = (parts) => createHash('sha1').update(parts.join('\u0000')).digest('hex').slice(0, 20)

// Everything every file's findings depend on besides the file and the
// project-wide facts.
export function contextKey({ config, ledger, direction }) {
  const settings = {}
  for (const [key, value] of Object.entries(config)) if (!key.startsWith('_')) settings[key] = value
  return hash([
    VERSION,
    JSON.stringify(settings),
    JSON.stringify(ledger.facts),
    JSON.stringify(ledger.claims),
    JSON.stringify(ledger.testimonials),
    JSON.stringify(direction.data),
    [...direction.palette].sort().join(','),
    [...direction.types].sort().join(','),
  ])
}

// One project-wide fact as a stable string. A Map or a Set is sorted, so the
// order in which the files were discovered does not matter.
export function factValue(project, name) {
  const value = project[name]
  if (value instanceof Map) return JSON.stringify([...value.entries()].sort())
  if (value instanceof Set) return JSON.stringify([...value].sort())
  return JSON.stringify(value ?? null)
}

// Hand the checks a view of the project facts that records what they read.
export function trackFacts(project) {
  const read = new Set()
  const tracked = new Proxy(project, {
    get(target, name, receiver) {
      if (typeof name === 'string') read.add(name)
      return Reflect.get(target, name, receiver)
    },
  })
  return { project: tracked, read }
}

// The facts that a file's checks read, in the form an entry stores them.
export function factDeps(project, read) {
  const deps = {}
  for (const name of [...read].sort()) deps[name] = hash([factValue(project, name)])
  return deps
}

// Whether every fact an entry used still has the value it had. A fact that
// nobody read cannot make an entry stale.
export function factsMatch(project, deps) {
  if (!deps || typeof deps !== 'object' || Array.isArray(deps)) return false
  for (const [name, value] of Object.entries(deps)) {
    if (typeof value !== 'string') return false
    if (hash([factValue(project, name)]) !== value) return false
  }
  return true
}

// The key an entry is stored under: the context, the file, and its content.
export function entryId(context, rel, source) {
  return [context, rel, hash([rel, source])].join('\u0000')
}

// A stored finding omits what the file and the check already say.
export function slimFinding(f) {
  const { file, rule, group, ...rest } = f
  return rest
}

export function restoreFinding(rel, f) {
  const check = checkById(f.check)
  return { rule: check ? check.rule : '', group: check ? check.group : '', ...f, file: rel }
}
