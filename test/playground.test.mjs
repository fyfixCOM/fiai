import assert from 'node:assert/strict'
import path from 'node:path'
import test from 'node:test'
import vm from 'node:vm'
import { bundle } from '../src/bundler.mjs'
import { renderPlayground } from '../src/playground.mjs'
import { tmpDir, write } from './helpers.mjs'

function load(html = renderPlayground()) {
  const scripts = [...html.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)].map((m) => m[1])
  const context = vm.createContext({})
  vm.runInContext(scripts[0], context)
  return { api: context.FiaiPlayground, scripts }
}

test('the bundle holds every module and no module syntax', () => {
  const code = bundle()
  assert.equal(/^[ \t]*(?:import|export)\s/m.test(code), false)
  for (const id of ['src/browser.mjs', 'src/core/lexer.mjs', 'src/checks/a11y.mjs', 'src/lexicon/en.json', 'src/rules/index.mjs']) {
    assert.ok(code.includes(`__def(${JSON.stringify(id)}`), id)
  }
  assert.equal(code.includes('node:'), false)
  assert.ok(code.includes('globalThis.FiaiPlayground'))
})

test('the scanner runs from the bundle', () => {
  const { api } = load()
  assert.deepEqual(Object.keys(api), ['scanText', 'fileTypes', 'samples', 'checks'])
  assert.equal(api.checks.length, 54)
  const page = api.scanText('<h1>Fast — simple</h1>\n<img src="a.png">\n<button>Pay</button>\n', 'index.html')
  // Objects made in the page come from another realm, so they are copied
  // into plain values before they are compared.
  assert.deepEqual({ ...page.counts }, { error: 2, warning: 2, info: 0 })
  assert.deepEqual(Array.from(page.findings, (f) => f.check).sort(), [
    'a11y/button-no-type',
    'a11y/img-no-alt',
    'copy/em-dash',
    'perf/img-no-size',
  ])
  // The ledger and the direction file work the same way in the page.
  const withLedger = api.scanText('<p>Used by 10,000 users</p>', 'index.html', {
    ledger: { facts: [{ claim: '10,000 users', source: 'dashboard' }] },
    direction: '---\nname: X\n---\n',
  })
  assert.equal(withLedger.findings.length, 0)
  const drift = api.scanText('.a { color: #ff0000 }', 'styles.css', { direction: 'name: X\npalette:\n  accent: "#ff0000"' })
  assert.equal(drift.findings.some((f) => f.check === 'ui/palette-drift'), false)
  assert.throws(() => api.scanText('x', 'a.png'), /Unknown file type/)
})

test('the samples each show a different group of checks', () => {
  const { api } = load()
  assert.equal(api.samples.length, 4)
  const groups = new Set()
  for (const sample of api.samples) {
    const result = api.scanText(sample.source, sample.file)
    assert.ok(result.findings.length >= 3, sample.name)
    for (const f of result.findings) groups.add(f.group)
  }
  assert.deepEqual([...groups].sort(), ['a11y', 'code', 'copy', 'perf', 'proof', 'resp', 'ui'])
})

test('the page is one file with no outside resource', () => {
  const html = renderPlayground()
  assert.ok(html.startsWith('<!doctype html>'))
  // Nothing is loaded from anywhere: no script, style, image, or font URL.
  const shell = html.replace(/<script>[\s\S]*?<\/script>/g, '')
  assert.equal(/<script[^>]+src=|<link|<img|url\(|@import|https?:\/\//.test(shell), false)
  assert.ok(html.includes('<textarea id="source"'))
  const { scripts } = load(html)
  assert.equal(scripts.length, 2)
  // A closing script tag inside the bundle would end the inline script early.
  assert.equal(/<\/script/i.test(scripts[0]), false)
  assert.ok(scripts[1].includes('FiaiPlayground'))
})

test('the bundler refuses what it cannot handle', () => {
  const root = tmpDir()
  write(root, 'entry.mjs', "import fs from 'node:fs'\nexport const a = fs\n")
  assert.throws(() => bundle('entry.mjs', root), /cannot run in a browser/)
  write(root, 'entry.mjs', "import { a } from './a.mjs'\nexport const b = a\n")
  write(root, 'a.mjs', "import { b } from './entry.mjs'\nexport const a = 1\n")
  assert.throws(() => bundle('entry.mjs', root), /Circular import/)
  write(root, 'entry.mjs', "export * from './a.mjs'\n")
  assert.throws(() => bundle('entry.mjs', root), /left behind/)
  write(root, 'entry.mjs', "const a = 1\nexport default a\nexport { a as b }\n")
  assert.ok(bundle('entry.mjs', root).includes('__exp.default = a'))
  assert.ok(bundle('entry.mjs', root).includes('b: a'))
  assert.throws(() => bundle('missing.mjs', root), /ENOENT/)
})
