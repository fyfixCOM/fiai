import fs from 'node:fs'
import path from 'node:path'
import { NAME } from '../meta.mjs'
import { err, out } from '../term.mjs'

export const HOOK_START = '# fiai:start'
export const HOOK_END = '# fiai:end'

const HOOK_BODY = [
  HOOK_START,
  'if command -v fiai >/dev/null 2>&1; then',
  '  fiai scan --staged --severity error',
  'else',
  '  npx --yes @fyfix/fiai scan --staged --severity error',
  'fi',
  'status=$?',
  'if [ $status -ne 0 ]; then',
  '  echo "fiai: the commit is blocked by findings. Fix them, or run \'fiai baseline\' once to accept the current state." >&2',
  '  exit $status',
  'fi',
  HOOK_END,
].join('\n')

export function hookPath(root) {
  return path.join(root, '.git', 'hooks', 'pre-commit')
}

function hookBlock(text) {
  const lines = text.split(/\r?\n/)
  const start = lines.indexOf(HOOK_START)
  const end = start === -1 ? -1 : lines.indexOf(HOOK_END, start)
  return { lines, start, end }
}

export async function run({ flags, positional, cwd }) {
  const root = path.resolve(cwd, flags.root || '.')
  const action = positional[0] || 'install'
  if (!['install', 'uninstall'].includes(action)) throw new Error('Use "fiai hook install" or "fiai hook uninstall".')
  const file = hookPath(root)
  if (!fs.existsSync(path.dirname(file))) {
    throw new Error('No .git/hooks directory here. Run this from the root of a git repository.')
  }
  const existing = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : ''
  const { lines, start, end } = hookBlock(existing)

  if (action === 'uninstall') {
    if (start === -1 || end === -1) {
      out('The hook is not installed.\n')
      return 0
    }
    lines.splice(start, end - start + 1)
    const text = lines.join('\n').replace(/\n{3,}/g, '\n\n').trim()
    if (!text || text === '#!/bin/sh') {
      fs.rmSync(file)
      out('Removed the pre-commit hook.\n')
    } else {
      fs.writeFileSync(file, `${text}\n`)
      out('Removed the fiai block from the pre-commit hook.\n')
    }
    return 0
  }

  const block = HOOK_BODY.split('\n')
  let next
  if (start !== -1 && end !== -1) {
    lines.splice(start, end - start + 1, ...block)
    next = lines.join('\n')
  } else if (existing.trim() === '') {
    next = `#!/bin/sh\n\n${HOOK_BODY}\n`
  } else {
    const base = lines.join('\n').replace(/\n+$/, '')
    const withShebang = base.startsWith('#!') ? base : `#!/bin/sh\n${base}`
    next = `${withShebang}\n\n${HOOK_BODY}\n`
  }
  fs.writeFileSync(file, next.endsWith('\n') ? next : `${next}\n`)
  fs.chmodSync(file, 0o755)
  out('Installed the pre-commit hook. It scans staged files and blocks the commit on errors.\n')
  return 0
}
