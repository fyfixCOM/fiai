import path from 'node:path'
import { cachePath, clearCache, loadCache } from '../core/cache.mjs'
import { out } from '../term.mjs'

export async function run({ flags, cwd }) {
  const root = path.resolve(cwd, flags.root || '.')
  const rel = path.relative(root, cachePath(root)).split(path.sep).join('/')
  if (flags.clear) {
    const removed = clearCache(root)
    out(removed ? `Removed ${rel}\n` : `No cache at ${rel}\n`)
    return 0
  }
  const cache = loadCache(root)
  const count = Object.keys(cache.entries).length
  out(
    count
      ? `${rel}: ${count} file(s) cached\n`
      : `No cache at ${rel}. Run "fiai scan --cache" to build one.\n`,
  )
  return 0
}
