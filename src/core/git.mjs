// The few things the scanner asks git for. Every call fails quietly when the
// directory is not a repository, so that a scan outside git still works.

import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

function git(root, args) {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
}

// Files that differ from HEAD (or from the index, with --staged), plus the
// ones git does not track yet. Returns null outside a git repository.
export function gitChanged(root, staged) {
  try {
    const tracked = staged
      ? git(root, ['diff', '--cached', '--name-only', '--diff-filter=ACMR'])
      : git(root, ['diff', '--name-only', '--diff-filter=ACMR', 'HEAD'])
    const untracked = staged ? '' : git(root, ['ls-files', '--others', '--exclude-standard'])
    return [...tracked.split(/\r?\n/), ...untracked.split(/\r?\n/)].filter(Boolean)
  } catch {
    return null
  }
}

// The commit a ref points at, or null when the ref is unknown here.
export function resolveRef(root, ref) {
  try {
    return git(root, ['rev-parse', '--verify', `${ref}^{commit}`]).trim()
  } catch {
    return null
  }
}

// Checks a commit out into a temporary worktree, runs `fn` on it, and
// removes the worktree afterwards. The repository itself is not changed.
export async function withBaseTree(root, ref, fn) {
  const commit = resolveRef(root, ref)
  if (!commit) {
    throw new Error(`Cannot resolve "${ref}" in this repository. Fetch it first, or name a commit that exists.`)
  }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fiai-base-'))
  const tree = path.join(dir, 'tree')
  try {
    git(root, ['worktree', 'add', '--detach', '--quiet', tree, commit])
  } catch (err) {
    fs.rmSync(dir, { recursive: true, force: true })
    throw new Error(`Could not check out "${ref}": ${err.stderr?.toString().trim() || err.message}`)
  }
  try {
    return await fn(tree, commit)
  } finally {
    try {
      git(root, ['worktree', 'remove', '--force', tree])
    } catch {
      fs.rmSync(tree, { recursive: true, force: true })
    }
    fs.rmSync(dir, { recursive: true, force: true })
    try {
      git(root, ['worktree', 'prune'])
    } catch {
      // Nothing to prune.
    }
  }
}
