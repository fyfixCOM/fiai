// A very small bundler for the browser playground. It follows the imports of
// the browser entry point and joins the modules into one script, so that the
// playground needs no build tool and no dependency. It understands the
// import and export forms this codebase uses and refuses anything else.

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const FROM = /^import\s+([\s\S]*?)\s+from\s+(['"])([^'"]+)\2(?:\s+with\s*\{[^}]*\})?\s*;?[ \t]*$/gm
const BARE = /^import\s+(['"])([^'"]+)\1(?:\s+with\s*\{[^}]*\})?\s*;?[ \t]*$/gm
const EXPORT_DECL = /^export\s+(?=(?:async\s+)?function\b|const\b|let\b|var\b|class\b)/gm
const EXPORT_NAME = /^export\s+(?:async\s+)?function\s*\*?\s*([\w$]+)|^export\s+(?:const|let|var|class)\s+([\w$]+)/gm
const EXPORT_LIST = /^export\s*\{([^}]*)\}(?:\s*from\s*(['"])([^'"]+)\2(?:\s+with\s*\{[^}]*\})?)?\s*;?[ \t]*$/gm
const EXPORT_DEFAULT = /^export\s+default\s+/gm
const LEFTOVER = /^[ \t]*(?:import|export)\s/m

const posix = (p) => p.split(path.sep).join('/')

function packageRoot() {
  return path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
}

// "a, b as c" becomes "a, b: c" for a destructuring pattern.
function namesToPattern(list, what) {
  return list
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => {
      const m = /^([\w$]+)(?:\s+as\s+([\w$]+))?$/.exec(s)
      if (!m) throw new Error(`Unsupported ${what}: ${s}`)
      return m[2] ? `${m[1]}: ${m[2]}` : m[1]
    })
}

// "a, b as c" becomes [[a, a], [c, b]]: the name other modules see, and the
// name it has in this module.
function namesToExports(list) {
  return list
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => {
      const m = /^([\w$]+)(?:\s+as\s+([\w$]+))?$/.exec(s)
      if (!m) throw new Error(`Unsupported export name: ${s}`)
      return [m[2] || m[1], m[1]]
    })
}

// The code for an import clause, for example "React, { useState as state }".
function clauseToCode(clause, id) {
  let rest = clause.trim()
  let named = null
  const braces = /\{([\s\S]*)\}/.exec(rest)
  if (braces) {
    named = braces[1]
    rest = (rest.slice(0, braces.index) + rest.slice(braces.index + braces[0].length))
      .trim()
      .replace(/^,|,$/g, '')
      .trim()
  }
  const out = []
  const ns = /^\*\s+as\s+([\w$]+)$/.exec(rest)
  if (ns) {
    out.push(`const ${ns[1]} = __req(${id});`)
  } else if (rest) {
    if (!/^[\w$]+$/.test(rest)) throw new Error(`Unsupported import clause: ${clause}`)
    out.push(`const ${rest} = __req(${id}).default;`)
  }
  if (named !== null) {
    const pattern = namesToPattern(named, 'import name')
    if (pattern.length) out.push(`const { ${pattern.join(', ')} } = __req(${id});`)
  }
  return out.join('\n')
}

// Rewrites one module. `visit` is called for every module it imports, so
// that dependencies are defined before the module that needs them.
function transform(source, file, root, visit) {
  const exports = new Map()
  const resolve = (spec) => {
    if (spec.startsWith('node:') || !spec.startsWith('.')) {
      throw new Error(`${posix(path.relative(root, file))}: "${spec}" cannot run in a browser.`)
    }
    const abs = path.resolve(path.dirname(file), spec)
    visit(abs)
    return JSON.stringify(posix(path.relative(root, abs)))
  }
  let code = source.replace(FROM, (match, clause, quote, spec) => clauseToCode(clause, resolve(spec)))
  code = code.replace(BARE, (match, quote, spec) => `__req(${resolve(spec)});`)
  for (const m of code.matchAll(EXPORT_NAME)) exports.set(m[1] || m[2], m[1] || m[2])
  code = code.replace(EXPORT_DECL, '')
  code = code.replace(EXPORT_LIST, (match, list, quote, spec) => {
    if (spec) {
      const pattern = namesToPattern(list, 'export name')
      // The destructuring above already renames, so the exported name is the
      // local one.
      for (const [name] of namesToExports(list)) exports.set(name, name)
      return pattern.length ? `const { ${pattern.join(', ')} } = __req(${resolve(spec)});` : ''
    }
    for (const [name, local] of namesToExports(list)) exports.set(name, local)
    return ''
  })
  code = code.replace(EXPORT_DEFAULT, '__exp.default = ')
  if (LEFTOVER.test(code)) {
    throw new Error(`${posix(path.relative(root, file))}: an import or export statement was left behind.`)
  }
  const tail = exports.size
    ? `\nObject.assign(__exp, { ${[...exports].map(([name, local]) => (name === local ? name : `${name}: ${local}`)).join(', ')} });`
    : ''
  return code + tail
}

export function bundle(entry = 'src/browser.mjs', root = packageRoot()) {
  const seen = new Set()
  const visiting = new Set()
  const defs = []
  const visit = (file) => {
    const id = posix(path.relative(root, file))
    if (seen.has(id)) return
    if (visiting.has(id)) throw new Error(`Circular import: ${id}`)
    visiting.add(id)
    const source = fs.readFileSync(file, 'utf8')
    const code = file.endsWith('.json')
      ? `__exp.default = ${source.trim()};`
      : transform(source, file, root, visit)
    visiting.delete(id)
    seen.add(id)
    defs.push(`__def(${JSON.stringify(id)}, function (__req, __exp) {\n${code}\n});`)
  }
  visit(path.resolve(root, entry))
  const entryId = JSON.stringify(posix(path.relative(root, path.resolve(root, entry))))
  return [
    "(function () {",
    "'use strict';",
    'const __modules = {};',
    'const __cache = {};',
    'function __def(id, factory) { __modules[id] = factory; }',
    'function __req(id) {',
    '  if (id in __cache) return __cache[id];',
    '  const factory = __modules[id];',
    "  if (!factory) throw new Error('Module not found: ' + id);",
    '  const exports = {};',
    '  __cache[id] = exports;',
    '  factory(__req, exports);',
    '  return exports;',
    '}',
    ...defs,
    `globalThis.FiaiPlayground = __req(${entryId}).playgroundApi();`,
    '})();',
    '',
  ].join('\n')
}
