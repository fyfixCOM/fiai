import fs from 'node:fs'
import path from 'node:path'
import { globToRegExp } from './glob.mjs'
import { languageOf } from './lexer.mjs'

const ALWAYS_SKIP = new Set(['.git', 'node_modules', '.fiai'])

function toPosix(p) {
  return p.split(path.sep).join('/')
}

function any(regexes, rel) {
  for (const re of regexes) if (re.test(rel)) return true
  return false
}

// A simplified .gitignore: directories, anchored patterns, and negations.
function readGitignore(root) {
  const file = path.join(root, '.gitignore')
  if (!fs.existsSync(file)) return []
  const rules = []
  for (let raw of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    let line = raw.trim()
    if (!line || line.startsWith('#')) continue
    let negate = false
    if (line.startsWith('!')) {
      negate = true
      line = line.slice(1)
    }
    if (line.endsWith('/')) line = line.slice(0, -1)
    const anchored = line.startsWith('/') || line.slice(0, -1).includes('/')
    const base = line.replace(/^\//, '')
    if (!base) continue
    const prefix = anchored ? '' : '**/'
    rules.push({ re: globToRegExp(prefix + base), negate })
    rules.push({ re: globToRegExp(prefix + base + '/**'), negate })
  }
  return rules
}

function ignored(rel, rules) {
  let state = false
  for (const rule of rules) if (rule.re.test(rel)) state = !rule.negate
  return state
}

// `forced` is set when the user named a path that the exclude list or
// .gitignore would skip. That path, and everything under it, is scanned.
function walk(dir, root, config, gitignore, out, forced = false) {
  let entries
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true })
  } catch {
    return
  }
  for (const entry of entries) {
    const abs = path.join(dir, entry.name)
    const rel = toPosix(path.relative(root, abs))
    if (entry.isDirectory()) {
      if (ALWAYS_SKIP.has(entry.name)) continue
      if (!forced && (any(config._excludeRe, rel) || any(config._excludeRe, `${rel}/_`))) continue
      if (!forced && ignored(rel, gitignore)) continue
      walk(abs, root, config, gitignore, out, forced)
      continue
    }
    if (!entry.isFile()) continue
    if (!forced && (any(config._excludeRe, rel) || ignored(rel, gitignore))) continue
    if (!any(config._includeRe, rel)) continue
    const info = languageOf(entry.name)
    if (!info) continue
    let size
    try {
      size = fs.statSync(abs).size
    } catch {
      continue
    }
    if (size > config.maxFileBytes) continue
    out.push({ abs, rel, info, size })
  }
}

// Returns the files to scan. With no paths it walks the project root.
// `explicit` marks paths the user typed. A path that is excluded, or
// gitignored, is scanned anyway when the user names it; a path that is not
// excluded keeps the excludes for whatever is under it.
export function discover(root, config, paths = [], explicit = false) {
  const out = []
  const gitignore = readGitignore(root)
  const targets = paths.length ? paths : ['.']
  for (const p of targets) {
    const abs = path.resolve(root, p)
    let st
    try {
      st = fs.statSync(abs)
    } catch {
      continue
    }
    if (st.isDirectory()) {
      const rel = toPosix(path.relative(root, abs))
      const skipped =
        any(config._excludeRe, rel) || any(config._excludeRe, `${rel}/_`) || ignored(rel, gitignore)
      walk(abs, root, config, gitignore, out, explicit && skipped)
    } else if (st.isFile()) {
      const info = languageOf(abs)
      if (!info || st.size > config.maxFileBytes) continue
      out.push({ abs, rel: toPosix(path.relative(root, abs)), info, size: st.size })
    }
  }
  const seen = new Set()
  return out
    .filter((f) => (seen.has(f.abs) ? false : seen.add(f.abs)))
    .sort((a, b) => a.rel.localeCompare(b.rel))
}
