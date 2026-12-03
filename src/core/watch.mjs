// Watches a project and reports what changed, in batches. `onChange` gets
// { paths, full }: the files to scan again, and whether the whole project
// has to be scanned because the config, the direction file, or the ledger
// changed. `watch` is injectable, so the logic can be tested without a real
// file system event.

import fs from 'node:fs'
import path from 'node:path'
import { CONFIG_NAMES } from './config.mjs'
import { languageOf } from './lexer.mjs'

const SKIP_DIR = new Set(['.git', 'node_modules', '.fiai'])

export function createWatcher({ root, config, scope = [], onChange, debounce = 150, watch = fs.watch }) {
  const pending = new Set()
  let full = false
  let timer = null
  let closed = false

  const inScope = (rel) => scope.length === 0 || scope.some((s) => rel === s || rel.startsWith(`${s}/`))

  // What an event means: a path to rescan, "full" for the project settings,
  // or null for something the scanner does not read.
  const classify = (filename) => {
    if (!filename) return 'full'
    const rel = filename.split(path.sep).join('/')
    const parts = rel.split('/')
    if (parts.some((part) => SKIP_DIR.has(part))) return null
    const base = parts[parts.length - 1]
    if (CONFIG_NAMES.includes(base) || rel === config.direction || rel === config.evidence) return 'full'
    if (!languageOf(rel)) return null
    if (config._excludeRe.some((re) => re.test(rel))) return null
    if (!inScope(rel)) return null
    return rel
  }

  const flush = () => {
    timer = null
    if (closed) return
    const paths = [...pending].sort()
    const isFull = full
    pending.clear()
    full = false
    if (isFull || paths.length) onChange({ paths, full: isFull })
  }

  const handle = (event, filename) => {
    const what = classify(filename)
    if (!what) return
    if (what === 'full') full = true
    else pending.add(what)
    if (timer) clearTimeout(timer)
    timer = setTimeout(flush, debounce)
  }

  const watcher = watch(root, { recursive: true }, handle)

  return {
    handle,
    flush,
    close() {
      closed = true
      if (timer) clearTimeout(timer)
      watcher.close()
    },
  }
}
