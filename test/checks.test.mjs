import assert from 'node:assert/strict'
import test from 'node:test'
import { CHECKS } from '../src/checks/index.mjs'
import { applyFixes } from '../src/core/fix.mjs'
import { emptyDirection, emptyProject } from '../src/scanner.mjs'
import { ledger, only, scan } from './helpers.mjs'

// Every check needs a case that fires and a case that does not. The ids
// used below are collected and compared with the full list at the end.
const covered = new Set()

function hits(id, source, rel, opts) {
  covered.add(id)
  return only(scan(source, rel, opts), id)
}

function fires(id, source, rel, opts) {
  const found = hits(id, source, rel, opts)
  assert.ok(found.length > 0, `${id} should fire on ${rel}: ${source}`)
  return found
}

function quiet(id, source, rel, opts) {
  const found = hits(id, source, rel, opts)
  assert.deepEqual(found, [], `${id} should not fire on ${rel}: ${source}`)
}

const withTypes = (types) => ({ ...emptyDirection(), exists: true, types: new Set(types) })
const withPalette = (hexes) => ({ ...emptyProject(), hasPalette: true, palette: new Set(hexes) })

test('copy: punctuation and emphasis', () => {
  const dash = fires('copy/em-dash', '<p>Fast — simple</p>', 'a.html')
  assert.equal(dash.length, 1)
  assert.deepEqual(dash[0].fix, { line: 0, start: 7, end: 10, replacement: ', ' })
  quiet('copy/em-dash', '<p>Fast, simple</p>', 'a.html')
  quiet('copy/em-dash', '// a — b', 'a.js')

  fires('copy/emoji-heading', '# Ship it 🚀', 'a.md')
  quiet('copy/emoji-heading', '# Ship it', 'a.md')

  const caps = fires('copy/shouty-caps', '<p>THIS IS GREAT</p>', 'a.html')
  assert.equal(caps.length, 1)
  assert.match(caps[0].message, /GREAT/)
  quiet('copy/shouty-caps', '<p>This is great</p>', 'a.html')
  quiet('copy/shouty-caps', '<p>Read the README and the API docs</p>', 'a.html')
  quiet('copy/shouty-caps', "fetch('/orders', { method: 'POST' })", 'a.js')
  quiet('copy/shouty-caps', '<p>TODO, FIXME, HACK, and README</p>', 'a.html')
})

test('copy: words that say nothing', () => {
  fires('copy/buzzword', '<p>A revolutionary platform</p>', 'a.html')
  fires('copy/buzzword', '<p>The ultimate solution for your team</p>', 'a.html')
  quiet('copy/buzzword', '<p>An invoicing app for small shops</p>', 'a.html')
  quiet('copy/buzzword', 'const revolutionary = 1', 'a.js')

  fires('copy/generic-cta', '<a href="/signup">Get Started</a>', 'a.html')
  fires('copy/generic-cta', '<a href="/signup">Start Now</a>', 'a.html')
  quiet('copy/generic-cta', '<a href="/signup">Create your first invoice</a>', 'a.html')

  const vague = fires('copy/vague-quantifier', '<p>A wide range of features</p>', 'a.html')
  assert.equal(vague[0].severity, 'info')
  quiet('copy/vague-quantifier', '<p>Three features</p>', 'a.html')

  fires('copy/chatbot-voice', 'Certainly! Here is the plan.', 'a.md')
  quiet('copy/chatbot-voice', 'Here is the plan.', 'a.md')
})

test('copy: filler, placeholders, and sample names', () => {
  const lorem = fires('copy/lorem', '<p>Lorem ipsum dolor sit amet</p>', 'a.html')
  assert.equal(lorem[0].severity, 'error')
  quiet('copy/lorem', '<p>Real words about the product</p>', 'a.html')

  const placeholder = fires('copy/placeholder', '<p>[LOGO]</p>', 'a.html')
  assert.equal(placeholder[0].severity, 'info')
  quiet('copy/placeholder', '<p>ShopSphere</p>', 'a.html')

  fires('copy/sample-name', '<p>John Doe, Acme</p>', 'a.html')
  quiet('copy/sample-name', '<p>Dana Whitfield, Northwind Freight</p>', 'a.html')
})

test('ui: the default look', () => {
  fires('ui/default-gradient', '.a { background: linear-gradient(90deg, #6366f1, #a855f7) }', 'a.css')
  quiet('ui/default-gradient', '.a { background: linear-gradient(90deg, #f97316, #facc15) }', 'a.css')
  fires('ui/default-gradient', '<div className="bg-gradient-to-r from-indigo-500 to-purple-600" />', 'a.jsx')
  quiet('ui/default-gradient', '<div className="bg-gradient-to-r from-amber-500 to-orange-600" />', 'a.jsx')

  const glass = '.a { backdrop-filter: blur(12px) }\n.b { backdrop-filter: blur(8px) }\n.c { backdrop-filter: blur(4px) }'
  fires('ui/glass-stack', glass, 'a.css')
  quiet('ui/glass-stack', '.a { backdrop-filter: blur(12px) }', 'a.css')

  const glow = '.a { box-shadow: 0 0 40px rgba(99, 102, 241, 0.5) }\n.b { box-shadow: 0 0 30px #a855f7 }\n.c { text-shadow: 0 0 20px #ec4899 }'
  fires('ui/glow-stack', glow, 'a.css')
  quiet('ui/glow-stack', '.a { box-shadow: 0 0 40px rgba(99, 102, 241, 0.5) }', 'a.css')

  const pills = Array.from({ length: 6 }, () => '<span class="rounded-full">x</span>').join('\n')
  fires('ui/pill-radius', pills, 'a.html')
  quiet('ui/pill-radius', '<span class="rounded-full">x</span>\n<span class="rounded-full">y</span>', 'a.html')

  const grid = '.a { background-image: linear-gradient(to right, #eee 1px, transparent 1px), linear-gradient(to bottom, #eee 1px, transparent 1px) }'
  fires('ui/grid-bg', grid, 'a.css')
  quiet('ui/grid-bg', '.a { background-image: url(x.png) }', 'a.css')
})

test('ui: decoration standing in for a product', () => {
  fires('ui/sparkle-icon', '<Sparkles className="w-4" />', 'a.jsx')
  quiet('ui/sparkle-icon', '<Search className="w-4" />', 'a.jsx')

  fires('ui/fake-terminal', '<pre>$ npm install foo</pre>', 'a.html')
  quiet('ui/fake-terminal', '<pre>npm install foo</pre>', 'a.html')

  const cards = Array.from({ length: 6 }, () => '<div class="card p-4 shadow">x</div>').join('\n')
  fires('ui/uniform-cards', cards, 'a.html')
  quiet('ui/uniform-cards', '<div class="card p-4 shadow">x</div>\n<div class="card p-4 shadow">y</div>', 'a.html')

  const dead = fires('ui/dead-link', '<a href="#">Features</a>', 'a.html')
  assert.equal(dead[0].severity, 'error')
  quiet('ui/dead-link', '<a href="/features">Features</a>', 'a.html')

  const noop = fires('ui/noop-handler', "<button onClick={() => console.log('x')}>x</button>", 'a.jsx')
  assert.equal(noop[0].severity, 'error')
  quiet('ui/noop-handler', '<button onClick={open}>x</button>', 'a.jsx')
})

test('ui: type, palette, and motion', () => {
  fires('ui/default-font', '.a { font-family: Inter, sans-serif }', 'a.css')
  quiet('ui/default-font', '.a { font-family: Inter, sans-serif }', 'a.css', { direction: withTypes(['inter']) })
  quiet('ui/default-font', '.a { font-family: Fraunces, serif }', 'a.css')

  fires('ui/palette-drift', '.a { color: #ff0000 }', 'a.css', { project: withPalette(['#ffffff']) })
  quiet('ui/palette-drift', '.a { color: #ffffff }', 'a.css', { project: withPalette(['#ffffff']) })
  quiet('ui/palette-drift', '.a { color: #ff0000 }', 'a.css')

  fires('ui/infinite-animation', '.a { animation: spin 2s infinite }', 'a.css')
  quiet('ui/infinite-animation', '.a { animation: spin 2s 1 }', 'a.css')
})

test('a11y: contrast and focus', () => {
  const low = fires('a11y/contrast', '.a { color: #9ca3af; background-color: #ffffff }', 'a.css')
  assert.equal(low[0].severity, 'error')
  assert.match(low[0].message, /2\.54:1/)
  quiet('a11y/contrast', '.a { color: #111827; background-color: #ffffff }', 'a.css')
  quiet('a11y/contrast', '.a { color: #9ca3af; background: linear-gradient(90deg, #fff, #000) }', 'a.css')

  fires('a11y/contrast', '<p className="text-gray-400 bg-white">x</p>', 'a.jsx')
  quiet('a11y/contrast', '<p className="text-gray-700 bg-white">x</p>', 'a.jsx')

  const focus = fires('a11y/focus-removed', '.btn { outline: none }', 'a.css')
  assert.equal(focus[0].severity, 'error')
  quiet('a11y/focus-removed', '.btn { outline: none }\n.btn:focus-visible { outline: 2px solid #000 }', 'a.css')
})

test('a11y: semantics and names', () => {
  fires('a11y/positive-tabindex', '<div tabindex="2">x</div>', 'a.html')
  quiet('a11y/positive-tabindex', '<div tabindex="0">x</div>', 'a.html')

  fires('a11y/clickable-div', '<div onClick={open}>x</div>', 'a.jsx')
  quiet('a11y/clickable-div', '<div role="button" tabIndex={0} onClick={open}>x</div>', 'a.jsx')
  quiet('a11y/clickable-div', '<button onClick={open}>x</button>', 'a.jsx')

  const img = fires('a11y/img-no-alt', '<img src="a.png" />', 'a.html')
  assert.equal(img[0].severity, 'error')
  quiet('a11y/img-no-alt', '<img src="a.png" alt="A cat" />', 'a.html')
  quiet('a11y/img-no-alt', '<img src="a.png" alt="" />', 'a.html')

  fires('a11y/icon-button-no-name', '<button><svg viewBox="0 0 24 24" /></button>', 'a.html')
  quiet('a11y/icon-button-no-name', '<button aria-label="Close"><svg /></button>', 'a.html')
  quiet('a11y/icon-button-no-name', '<button><svg /><span>Close</span></button>', 'a.html')

  fires('a11y/input-no-label', '<input type="email" />', 'a.html')
  quiet('a11y/input-no-label', '<label for="e">Email</label>\n<input id="e" type="email" />', 'a.html')
  quiet('a11y/input-no-label', '<input type="email" aria-label="Email" />', 'a.html')
  quiet('a11y/input-no-label', '<input type="hidden" name="csrf" />', 'a.html')

  fires('a11y/button-no-type', '<button>Save</button>', 'a.html')
  quiet('a11y/button-no-type', '<button type="submit">Save</button>', 'a.html')

  const blank = fires('a11y/target-blank', '<a href="https://x.com" target="_blank">x</a>', 'a.html')
  assert.equal(blank[0].severity, 'info')
  quiet('a11y/target-blank', '<a href="https://x.com" target="_blank" rel="noopener">x</a>', 'a.html')
})

test('responsive: width, type, targets, height, hover', () => {
  fires('resp/fixed-width', '.wrap { width: 1200px }', 'a.css')
  quiet('resp/fixed-width', '.wrap { max-width: 1200px }', 'a.css')
  quiet('resp/fixed-width', '@media (min-width: 768px) { .wrap { width: 1200px } }', 'a.css')

  fires('resp/small-type', '.a { font-size: 12px }', 'a.css')
  quiet('resp/small-type', '.a { font-size: 1rem }', 'a.css')

  fires('resp/small-target', '.btn { height: 36px }', 'a.css')
  quiet('resp/small-target', '.btn { height: 44px }', 'a.css')

  fires('resp/viewport-height', '.hero { height: 100vh }', 'a.css')
  quiet('resp/viewport-height', '.hero { height: 100dvh }', 'a.css')

  fires('resp/hover-only', '.menu:hover .sub { display: block }', 'a.css')
  quiet('resp/hover-only', '.menu:hover .sub, .menu:focus-within .sub { display: block }', 'a.css')
})

test('performance: images and scripts', () => {
  fires('perf/img-no-size', '<img src="a.png" alt="A cat" />', 'a.html')
  quiet('perf/img-no-size', '<img src="a.png" alt="A cat" width="800" height="600" />', 'a.html')

  fires('perf/blocking-script', '<script src="a.js"></script>', 'a.html')
  quiet('perf/blocking-script', '<script src="a.js" defer></script>', 'a.html')
  quiet('perf/blocking-script', '<script>console.log(1)</script>', 'a.html')
})

test('code: comments', () => {
  const banner = fires('code/banner', '// ===== Helpers =====\nconst a = 1', 'a.js')
  assert.deepEqual(banner[0].fix, { line: 0, start: 0, end: 22, replacement: '' })
  fires('code/banner', '// ---- Section\nconst a = 1', 'a.js')
  quiet('code/banner', '// Helpers\nconst a = 1', 'a.js')
  quiet('code/banner', '// "=====", "==== Helpers ====", "---- Section".', 'a.js')
  quiet('code/banner', '// inside `...`', 'a.js')

  fires('code/emoji-comment', '// 🚀 launch', 'a.js')
  quiet('code/emoji-comment', '// launch', 'a.js')

  fires('code/restated-comment', '// get the user\nconst user = getUser()', 'a.js')
  quiet('code/restated-comment', '// The API rejects batches over 500\nconst user = getUser()', 'a.js')
  quiet('code/restated-comment', '// Keep the order stable\nconst user = getUser()', 'a.js')

  fires('code/narration', '// Now we loop over the items\nfor (const x of xs) {}', 'a.js')
  quiet('code/narration', '// Keep the order stable\nfor (const x of xs) {}', 'a.js')

  const signature = fires('code/ai-signature', '// As an AI, I cannot browse the web.', 'a.js')
  assert.equal(signature.length, 1)
  fires('code/ai-signature', '// Generated by ChatGPT', 'a.js')
  quiet('code/ai-signature', '// Generated by the team', 'a.js')
  quiet('code/ai-signature', '// A sparkle used as an AI ornament', 'a.js')
})

test('code: stubs, leftovers, and hazards', () => {
  const todo = fires('code/todo', '// TODO: fix this', 'a.js')
  assert.equal(todo[0].severity, 'info')
  quiet('code/todo', '// fix this', 'a.js')

  const empty = fires('code/empty-catch', 'try { a() } catch (e) {}', 'a.js')
  assert.equal(empty[0].severity, 'error')
  quiet('code/empty-catch', 'try { a() } catch (e) { report(e) }', 'a.js')

  fires('code/not-implemented', "function a() { throw new Error('Not implemented') }", 'a.js')
  quiet('code/not-implemented', 'function a() { return 1 }', 'a.js')

  fires('code/debug-leftover', "console.log('x')", 'src/app.js')
  quiet('code/debug-leftover', "console.log('x')", 'scripts/build.js')
  quiet('code/debug-leftover', "logger.info('x')", 'src/app.js')

  const secret = fires('code/hardcoded-secret', "const apiKey = 'sk_live_1234567890abcdef'", 'a.js')
  assert.equal(secret[0].severity, 'error')
  quiet('code/hardcoded-secret', 'const apiKey = process.env.API_KEY', 'a.js')
  quiet('code/hardcoded-secret', "const apiKey = 'your-api-key-here'", 'a.js')
  quiet('code/hardcoded-secret', "const apiKey = 'sk_live_1234567890abcdef'", 'test/a.test.js')

  fires('code/eval', 'eval(code)', 'a.js')
  fires('code/eval', "setTimeout('fn()', 100)", 'a.js')
  quiet('code/eval', 'setTimeout(fn, 100)', 'a.js')
  quiet('code/eval', "const s = 'eval(x)'", 'a.js')

  fires('code/unsafe-html', 'el.innerHTML = html', 'a.js')
  quiet('code/unsafe-html', 'el.textContent = text', 'a.js')
})

test('proof: numbers, claims, and testimonials need a ledger entry', () => {
  const number = fires('proof/unverified-number', '<p>Used by 10,000 users</p>', 'a.html')
  assert.equal(number[0].severity, 'error')
  quiet('proof/unverified-number', '<p>Used by 10,000 users</p>', 'a.html', {
    ledger: ledger({ facts: [{ id: 'users', match: ['10,000'], source: 'dashboard' }] }),
  })
  quiet('proof/unverified-number', '<p>Version 2.4.1 was released on 2026-11-03</p>', 'a.html')

  fires('proof/unverified-claim', '<p>We are SOC 2 certified</p>', 'a.html')
  quiet('proof/unverified-claim', '<p>We are SOC 2 certified</p>', 'a.html', {
    ledger: ledger({ claims: [{ id: 'soc2', match: ['SOC 2'], source: 'audit report' }] }),
  })

  fires('proof/unverified-testimonial', '<blockquote>It saved us hours.</blockquote>', 'a.html')
  quiet('proof/unverified-testimonial', '<blockquote>It saved us hours.</blockquote>', 'a.html', {
    ledger: ledger({ testimonials: [{ name: 'Dana', quote: 'It saved us hours.', source: 'interview' }] }),
  })
})

test('markup checks ignore a tag mentioned in code', () => {
  const source = "const re = /<button>/g\nconst label = 'A <button> with no type'\nconst title = `Use a <button> here`"
  assert.deepEqual(only(scan(source, 'a.js'), 'a11y/button-no-type'), [])
  assert.deepEqual(only(scan(source, 'a.jsx'), 'a11y/button-no-type'), [])
})

test('jsx: text with a name is not an icon-only control', () => {
  quiet('a11y/icon-button-no-name', '<button><span>Close</span></button>', 'a.jsx')
  fires('a11y/icon-button-no-name', '<button><svg /></button>', 'a.jsx')
  quiet('a11y/icon-button-no-name', '<button>{label}</button>', 'a.jsx')
})

test('jsx: copy on its own line is still copy', () => {
  const source = 'return (\n  <p>\n    Fast — simple and revolutionary\n  </p>\n)'
  const found = scan(source, 'a.jsx')
  assert.equal(only(found, 'copy/em-dash').length, 1)
  assert.equal(only(found, 'copy/buzzword').length, 1)
})

test('a string in code is only copy when it reads like a phrase', () => {
  const found = scan("const method = 'POST'\nconst title = 'Get Started'", 'a.js')
  assert.equal(only(found, 'copy/shouty-caps').length, 0)
  assert.equal(only(found, 'copy/generic-cta').length, 1)
})

test('inline suppression silences a check on its line', () => {
  const source = '<p>Fast — simple</p> <!-- fiai-ignore copy/em-dash -->\n<p>Fast — simple</p>'
  const found = only(scan(source, 'a.html'), 'copy/em-dash')
  assert.equal(found.length, 1)
  assert.equal(found[0].line, 2)
})

test('every file check is covered by a test', () => {
  // Project checks need a whole project; they are covered in scanner.test.mjs.
  const missing = CHECKS.filter((c) => c.group !== 'project')
    .map((c) => c.id)
    .filter((id) => !covered.has(id))
  assert.deepEqual(missing, [])
})

test('a11y: the mechanical fixes are safe, and the rest is left to a person', () => {
  const source = [
    '<button class="a">Save</button>',
    '<form>',
    '  <button>Send</button>',
    '</form>',
    '<img src="a.png" />',
    '<a href="https://x.com" target="_blank">x</a>',
    '<a href="/y" target="_blank" rel="nofollow">y</a>',
    '<a href="/z" target="_blank" rel={r}>z</a>',
  ].join('\n')
  const found = scan(source, 'a.html')

  const button = only(found, 'a11y/button-no-type')
  assert.equal(button.length, 2)
  assert.deepEqual(button[0].fix, { line: 0, start: 7, end: 7, replacement: ' type="button"' })
  assert.equal(button[1].fix, undefined)
  assert.match(button[1].hint, /submits a form by default/)

  const img = only(found, 'a11y/img-no-alt')
  assert.deepEqual(img[0].fix, {
    line: 4,
    start: 4,
    end: 4,
    replacement: ' alt=""',
    review: 'decorative alt text: describe the image if it carries meaning',
  })

  const blank = only(found, 'a11y/target-blank')
  assert.equal(blank.length, 3)
  assert.equal(blank[2].fix, undefined)
  assert.match(blank[2].hint, /Add noopener to the rel attribute/)

  const fixed = applyFixes(source, found.filter((f) => f.fix).map((f) => f.fix))
  assert.equal(fixed.applied, 4)
  assert.equal(fixed.skipped, 0)
  assert.equal(
    fixed.text,
    [
      '<button type="button" class="a">Save</button>',
      '<form>',
      '  <button>Send</button>',
      '</form>',
      '<img alt="" src="a.png" />',
      '<a href="https://x.com" target="_blank" rel="noopener">x</a>',
      '<a href="/y" target="_blank" rel="nofollow noopener">y</a>',
      '<a href="/z" target="_blank" rel={r}>z</a>',
    ].join('\n'),
  )

  const after = scan(fixed.text, 'a.html')
  assert.equal(only(after, 'a11y/img-no-alt').length, 0)
  assert.equal(only(after, 'a11y/button-no-type').length, 1)
  assert.equal(only(after, 'a11y/target-blank').length, 1)
})
