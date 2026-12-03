import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { CHECKS } from './checks/index.mjs'
import { buildLexicon } from './lexicon/index.mjs'
import { loadBaseline, fingerprint } from './core/baseline.mjs'
import {
  CACHE_VERSION,
  contextKey,
  entryId,
  factDeps,
  factsMatch,
  loadCache,
  restoreFinding,
  saveCache,
  slimFinding,
  trackFacts,
} from './core/cache.mjs'
import { parseColor, toHex } from './core/color.mjs'
import { defaultConfig, loadConfig, resolveSeverity, severityRank } from './core/config.mjs'
import { createContext, createProjectContext } from './core/context.mjs'
import { parseCss } from './core/css.mjs'
import { loadDirection } from './core/direction.mjs'
import { discover } from './core/discover.mjs'
import { emptyDirection, emptyLedger, emptyProject } from './core/empty.mjs'
import { loadLedger } from './core/evidence.mjs'
import { gitChanged, withBaseTree } from './core/git.mjs'
import { languageOf, lex } from './core/lexer.mjs'

export { gitChanged } from './core/git.mjs'
export { emptyDirection, emptyLedger, emptyProject } from './core/empty.mjs'

const COLOR_TOKEN = /#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)/

function collectProject(files, sources, config, direction) {
  const cssVars = new Map()
  const palette = new Set(direction.palette)
  for (const hex of config.palette.allow || []) {
    const c = parseColor(hex)
    if (c) palette.add(toHex(c))
  }
  const project = {
    cssVars,
    palette,
    hasPalette: direction.palette.size > 0,
    hasUi: false,
    hasAnimation: false,
    hasReducedMotion: false,
    animationFile: null,
  }
  for (const file of files) {
    const source = sources.get(file.abs)
    if (file.info.lang === 'css') {
      for (const block of parseCss(lex(source, file.info))) {
        for (const decl of block.decls) {
          if (decl.prop.startsWith('--')) cssVars.set(decl.prop, decl.value)
        }
      }
      if (/prefers-reduced-motion/.test(source)) project.hasReducedMotion = true
      if (/\banimation(?:-name)?\s*:|@keyframes/.test(source)) {
        project.hasAnimation = true
        project.animationFile ??= file.rel
      }
      continue
    }
    if (file.info.lang === 'markup' || file.info.jsx) {
      project.hasUi = true
      if (/(?<![\w-])animate-|animation\s*:|@keyframes/.test(source)) {
        project.hasAnimation = true
        project.animationFile ??= file.rel
      }
      if (/prefers-reduced-motion|motion-reduce|motion-safe/.test(source)) project.hasReducedMotion = true
    }
  }
  for (const value of cssVars.values()) {
    const token = COLOR_TOKEN.exec(value)
    const c = token ? parseColor(token[0]) : null
    if (c) palette.add(toHex(c))
  }
  return project
}

function sortFindings(a, b) {
  return (
    a.file.localeCompare(b.file) || a.line - b.line || a.col - b.col || a.check.localeCompare(b.check)
  )
}

function evaluateGate(counts, config) {
  const { failOn, maxWarnings } = config.gate
  const min = severityRank(failOn)
  let failing = 0
  for (const severity of ['info', 'warning', 'error']) {
    if (severityRank(severity) >= min) failing += counts[severity]
  }
  if (failing > 0) return { passed: false, reason: `${failing} finding(s) at ${failOn} or above` }
  if (maxWarnings != null && counts.warning > maxWarnings) {
    return { passed: false, reason: `${counts.warning} warning(s), the limit is ${maxWarnings}` }
  }
  return { passed: true, reason: '' }
}

// Scans one tree and returns its findings, before severity, base, and
// baseline filtering. `paths` narrows the scan; `changed` follows git.
async function scanTree({ root, paths = [], changed = false, staged = false, useCache = false }) {
  const { config, path: configPath, warnings } = await loadConfig(root)
  let targets = paths
  if (changed) {
    const list = gitChanged(root, staged)
    if (list === null) throw new Error('Not a git repository, or git is not available.')
    targets = list
  }
  const files = discover(root, config, targets, !changed)
  const sources = new Map()
  for (const file of files) sources.set(file.abs, fs.readFileSync(file.abs, 'utf8'))
  const ledger = loadLedger(root, config)
  const direction = loadDirection(root, config)
  const lexicon = buildLexicon(config)
  const project = collectProject(files, sources, config, direction)

  const customChecks = await loadCustomChecks(root)
  const active = [...CHECKS, ...customChecks]
    .map((check) => ({ check, severity: resolveSeverity(check, config) }))
    .filter((a) => a.severity !== 'off')
  const cache = useCache ? loadCache(root) : null
  const context = cache ? contextKey({ config, ledger, direction }) : null
  const fresh = {}
  let hits = 0
  const findings = []
  for (const file of files) {
    const source = sources.get(file.abs)
    const id = cache ? entryId(context, file.rel, source) : null
    const stored = cache ? cache.entries[id] : null
    if (stored && factsMatch(project, stored.deps) && Array.isArray(stored.findings)) {
      for (const f of stored.findings) findings.push(restoreFinding(file.rel, f))
      fresh[id] = stored
      hits++
      continue
    }
    // The checks read the project facts through a recorder, so that the
    // entry can be validated against exactly the facts it used.
    const facts = cache ? trackFacts(project) : null
    const ctx = createContext({
      abs: file.abs,
      rel: file.rel,
      source,
      info: file.info,
      config,
      ledger,
      direction,
      project: facts ? facts.project : project,
      lexicon,
    })
    for (const { check, severity } of active) {
      if (check.group === 'project') continue
      if (check.langs && !check.langs.includes(ctx.lang)) continue
      ctx.current = check
      ctx.severity = severity
      check.run(ctx)
    }
    findings.push(...ctx.findings)
    if (cache) fresh[id] = { deps: factDeps(project, facts.read), findings: ctx.findings.map(slimFinding) }
  }
  const projectCtx = createProjectContext({ root, config, ledger, direction, project, contexts: [] })
  for (const { check, severity } of active) {
    if (check.group !== 'project') continue
    projectCtx.current = check
    projectCtx.severity = severity
    check.run(projectCtx)
  }
  findings.push(...projectCtx.findings)

  let cacheInfo = null
  if (cache) {
    // A scan of the whole project replaces the cache. A scan of some paths
    // updates the entries for those files under this context and keeps
    // everything else. Every entry is validated against the facts it used,
    // so an entry from a narrower scan is never reused by a wider one that
    // would have different facts.
    let entries = fresh
    if (paths.length > 0 || changed) {
      const touched = new Set(files.map((f) => f.rel))
      entries = {}
      for (const [id, value] of Object.entries(cache.entries)) {
        const [entryContext, rel] = id.split('\u0000')
        if (entryContext === context && touched.has(rel)) continue
        entries[id] = value
      }
      Object.assign(entries, fresh)
    }
    saveCache(root, { version: CACHE_VERSION, context, entries })
    cacheInfo = { hits, misses: files.length - hits, entries: Object.keys(entries).length }
  }
  return { root, files, findings, config, configPath, warnings, ledger, direction, cache: cacheInfo }
}

// Scan a project. `paths` narrows the scan; `changed` follows git; `base`
// keeps only the findings that are not in a base ref; `useCache` reuses the
// findings of files that have not changed.
export async function runScan({
  root,
  paths = [],
  minSeverity = 'info',
  useBaseline = true,
  changed = false,
  staged = false,
  base = null,
  useCache = false,
}) {
  if (base && changed) throw new Error('Use --base or --changed, not both.')
  const tree = await scanTree({ root, paths, changed, staged, useCache })
  let result = tree.findings.filter((f) => severityRank(f.severity) >= severityRank(minSeverity))

  let baseInfo = null
  if (base) {
    const before = result.length
    let commit = ''
    const other = await withBaseTree(root, base, (treeRoot, sha) => {
      commit = sha
      return scanTree({ root: treeRoot })
    })
    const known = new Set(other.findings.filter((f) => severityRank(f.severity) >= severityRank(minSeverity)).map(fingerprint))
    result = result.filter((f) => !known.has(fingerprint(f)))
    baseInfo = { ref: base, commit, hidden: before - result.length }
  }

  let suppressed = 0
  if (useBaseline) {
    const baseline = loadBaseline(root, tree.config)
    if (baseline) {
      const before = result.length
      result = result.filter((f) => !baseline.has(fingerprint(f)))
      suppressed = before - result.length
    }
  }
  result.sort(sortFindings)
  const counts = { error: 0, warning: 0, info: 0 }
  for (const f of result) counts[f.severity]++
  return {
    root,
    files: tree.files.map((f) => f.rel),
    findings: result,
    counts,
    gate: evaluateGate(counts, tree.config),
    suppressed,
    base: baseInfo,
    cache: tree.cache,
    warnings: tree.warnings,
    configPath: tree.configPath,
    config: tree.config,
    ledger: tree.ledger,
    direction: tree.direction,
  }
}

// Scan one string. Used by the tests and by anything that already has the
// source in memory.
export function scanSource({
  source,
  rel = 'sample.md',
  config = defaultConfig(),
  ledger = emptyLedger(),
  direction = emptyDirection(),
  project = emptyProject(),
}) {
  const info = languageOf(rel)
  if (!info) throw new Error(`Unknown file type: ${rel}`)
  const ctx = createContext({
    abs: rel,
    rel,
    source,
    info,
    config,
    ledger,
    direction,
    project,
    lexicon: buildLexicon(config),
  })
  for (const check of CHECKS) {
    if (check.group === 'project') continue
    const severity = resolveSeverity(check, config)
    if (severity === 'off') continue
    if (check.langs && !check.langs.includes(ctx.lang)) continue
    ctx.current = check
    ctx.severity = severity
    check.run(ctx)
  }
  return ctx.findings.sort(sortFindings)
}

async function loadCustomChecks(root) {
  const dir = path.join(root, '.fiai', 'checks')
  if (!fs.existsSync(dir)) return []
  const entries = fs.readdirSync(dir).filter((f) => f.endsWith('.mjs')).sort()
  const loaded = []
  for (const file of entries) {
    try {
      const mod = await import(pathToFileURL(path.join(dir, file)).href)
      const list = Array.isArray(mod.checks) ? mod.checks : mod.default ? [mod.default] : []
      for (const c of list) {
        if (c && typeof c.id === 'string' && typeof c.run === 'function') loaded.push(c)
      }
    } catch {
      // ignore invalid custom check module
    }
  }
  return loaded
}
