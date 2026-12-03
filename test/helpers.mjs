import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { defaultConfig } from '../src/core/config.mjs'
import { emptyDirection, emptyLedger, emptyProject, scanSource } from '../src/scanner.mjs'

// Scan one string and return its findings.
export function scan(source, rel, opts = {}) {
  return scanSource({
    source,
    rel,
    config: { ...defaultConfig(), ...(opts.config || {}) },
    ledger: opts.ledger || emptyLedger(),
    direction: opts.direction || emptyDirection(),
    project: opts.project || emptyProject(),
  })
}

export const ids = (findings) => findings.map((f) => f.check)
export const has = (findings, id) => findings.some((f) => f.check === id)
export const only = (findings, id) => findings.filter((f) => f.check === id)

// A ledger built in memory, the way loadLedger returns it.
export function ledger({ facts = [], claims = [], testimonials = [] } = {}) {
  const numbers = new Set()
  const matchers = []
  const add = (kind, entries) => {
    for (const entry of entries) {
      for (const p of entry.match || []) {
        matchers.push({ kind, id: entry.id, re: new RegExp(p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') })
        const digits = p.replace(/\D/g, '')
        if (digits) numbers.add(digits)
      }
    }
  }
  add('fact', facts)
  add('claim', claims)
  return { path: 'fiai.evidence.json', exists: true, valid: true, errors: [], facts, claims, testimonials, matchers, numbers }
}

export function tmpDir(prefix = 'fiai-test-') {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix))
}

// A git repository with a fixed identity, for the tests that need one.
export function gitRepo() {
  const root = tmpDir('fiai-git-')
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
  git('init', '-q', '.')
  git('config', 'user.email', 'test@example.com')
  git('config', 'user.name', 'fiai Test')
  return {
    root,
    git,
    commit(message = 'change') {
      git('add', '-A')
      git('commit', '-qm', message)
    },
  }
}

export function write(root, rel, content) {
  const abs = path.join(root, rel)
  fs.mkdirSync(path.dirname(abs), { recursive: true })
  fs.writeFileSync(abs, content)
  return abs
}

export function read(root, rel) {
  return fs.readFileSync(path.join(root, rel), 'utf8')
}

// Run fn with stdout and stderr captured.
export async function capture(fn) {
  const original = { out: process.stdout.write, err: process.stderr.write }
  let stdout = ''
  let stderr = ''
  process.stdout.write = (chunk) => {
    stdout += chunk
    return true
  }
  process.stderr.write = (chunk) => {
    stderr += chunk
    return true
  }
  let code
  try {
    code = await fn()
  } finally {
    process.stdout.write = original.out
    process.stderr.write = original.err
  }
  return { code, stdout, stderr }
}
