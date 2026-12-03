import path from 'node:path'
import { SEVERITIES, loadConfig } from '../core/config.mjs'
import { createWatcher } from '../core/watch.mjs'
import { FORMATS, render } from '../report/index.mjs'
import { runScan } from '../scanner.mjs'
import { err, out } from '../term.mjs'

// "fiai scan --watch": report once, then again every time something changes.
// Every report scans the same set of files, so the cache reuses the findings
// of everything that did not change.
async function watch({ root, flags, positional, format, minSeverity, useCache }) {
  const { config } = await loadConfig(root)
  const scope = positional
    .map((p) => path.relative(root, path.resolve(root, p)).split(path.sep).join('/'))
    .filter((p) => p !== '')
  let last = 0
  const report = async (label) => {
    const result = await runScan({
      root,
      paths: scope,
      minSeverity,
      useBaseline: !flags['no-baseline'],
      useCache,
    })
    out(`${label}\n\n`)
    if (flags.quiet) {
      const { error, warning, info } = result.counts
      out(`${error} error(s), ${warning} warning(s), ${info} info. Gate: ${result.gate.passed ? 'PASS' : 'FAIL'}\n`)
    } else {
      out(render(result, format))
    }
    last = result.gate.passed ? 0 : 1
  }
  await report(`Watching ${root} for changes. Press Ctrl+C to stop.`)
  let watcher
  try {
    watcher = createWatcher({
      root,
      config,
      scope,
      onChange: ({ paths, full }) => {
        const what = full ? 'the project settings' : paths.join(', ')
        report(`Changed: ${what}`).catch((e) => err(`${e.message}\n`))
      },
    })
  } catch (e) {
    throw new Error(`Watching is not available here: ${e.message}`)
  }
  return new Promise((resolve) => {
    const stop = () => {
      watcher.close()
      process.off('SIGINT', stop)
      out('\nStopped watching.\n')
      resolve(last)
    }
    process.on('SIGINT', stop)
  })
}

export async function run({ flags, positional, cwd }) {
  const root = path.resolve(cwd, flags.root || '.')
  const format = flags.format || 'text'
  if (!FORMATS.includes(format)) throw new Error(`Unknown format "${format}". Use one of: ${FORMATS.join(', ')}.`)
  const minSeverity = flags.severity || 'info'
  if (!SEVERITIES.includes(minSeverity) || minSeverity === 'off') {
    throw new Error('Severity must be "info", "warning", or "error".')
  }
  if (flags.base === true) throw new Error('Give a git ref after --base, for example --base origin/main.')
  if (flags.base && (flags.changed || flags.staged)) throw new Error('Use --base or --changed, not both.')
  if (flags.watch && (flags.base || flags.changed || flags.staged)) {
    throw new Error('--watch scans the project again on every change, so it cannot be combined with --base, --changed, or --staged.')
  }

  const { config } = await loadConfig(root)
  const useCache = !flags['no-cache'] && Boolean(flags.cache || flags.watch || config.cache)

  if (flags.watch) return watch({ root, flags, positional, format, minSeverity, useCache })

  const result = await runScan({
    root,
    paths: positional,
    minSeverity,
    useBaseline: !flags['no-baseline'],
    changed: Boolean(flags.changed || flags.staged),
    staged: Boolean(flags.staged),
    base: typeof flags.base === 'string' ? flags.base : null,
    useCache,
  })
  for (const warning of result.warnings) err(`config: ${warning}\n`)
  for (const problem of result.ledger.errors) err(`ledger: ${problem}\n`)
  if (flags.quiet) {
    const { error, warning, info } = result.counts
    out(`${error} error(s), ${warning} warning(s), ${info} info. Gate: ${result.gate.passed ? 'PASS' : 'FAIL'}\n`)
  } else {
    out(render(result, format))
  }
  return result.gate.passed ? 0 : 1
}
