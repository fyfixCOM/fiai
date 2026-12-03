import assert from 'node:assert/strict'
import test from 'node:test'
import { languageOf, lex } from '../src/core/lexer.mjs'

const views = (source, name) => lex(source, languageOf(name))
const kinds = (line) => line.segments.map((s) => s.kind)

test('languageOf maps extensions to languages', () => {
  assert.equal(languageOf('a.tsx').lang, 'clike')
  assert.equal(languageOf('a.tsx').jsx, true)
  assert.equal(languageOf('a.py').lang, 'hash')
  assert.equal(languageOf('a.py').python, true)
  assert.equal(languageOf('a.html').lang, 'markup')
  assert.equal(languageOf('a.scss').lang, 'css')
  assert.equal(languageOf('a.md').lang, 'markdown')
  assert.equal(languageOf('a.txt').lang, 'text')
  assert.equal(languageOf('a.png'), null)
})

test('clike: a string keeps its quotes and is blanked in the code view', () => {
  const [line] = views("const a = 'hello world'", 'a.js')
  assert.deepEqual(kinds(line), ['code', 'string'])
  assert.equal(line.segments[1].text, "'hello world'")
  assert.equal(line.segments[1].start, 10)
  assert.equal(line.segments[1].end, 23)
  assert.equal(line.code, 'const a = ' + ' '.repeat(13))
  assert.equal(line.plain, "const a = 'hello world'")
  assert.equal(line.copy, ' '.repeat(10) + "'hello world'")
})

test('clike: comments are excluded from the plain and code views', () => {
  const lines = views('// note\nconst x = 1', 'a.js')
  assert.deepEqual(kinds(lines[0]), ['comment'])
  assert.equal(lines[0].segments[0].text, '// note')
  assert.equal(lines[0].plain, '       ')
  assert.equal(lines[0].code, '       ')
  assert.equal(lines[0].comments, '// note')
  assert.equal(lines[1].code, 'const x = 1')
})

test('clike: a block comment spans lines', () => {
  const lines = views('/* a\n b */ const x = 1', 'a.js')
  assert.deepEqual(kinds(lines[0]), ['comment'])
  assert.deepEqual(kinds(lines[1]), ['comment', 'code'])
  assert.equal(lines[1].segments[0].text, ' b */')
  assert.equal(lines[1].code, '      const x = 1')
})

test('clike: a template literal spans lines and ends', () => {
  const lines = views('const s = `a\nb`\nconst t = 1', 'a.js')
  assert.deepEqual(kinds(lines[0]), ['code', 'string'])
  assert.equal(lines[0].segments[1].text, '`a')
  assert.deepEqual(kinds(lines[1]), ['string'])
  assert.equal(lines[1].segments[0].text, 'b`')
  assert.deepEqual(kinds(lines[2]), ['code'])
  assert.equal(lines[2].code, 'const t = 1')
})

test('clike: an escaped quote does not end the string', () => {
  const [line] = views("const a = 'it\\'s here'", 'a.js')
  assert.deepEqual(kinds(line), ['code', 'string'])
  assert.equal(line.segments[1].text, "'it\\'s here'")
})

test('clike: an unterminated quote does not leak into the next line', () => {
  const lines = views("const a = 'oops\nconst b = 2", 'a.js')
  assert.deepEqual(kinds(lines[1]), ['code'])
  assert.equal(lines[1].code, 'const b = 2')
})

test('clike: an attribute name is kept on the string', () => {
  const [line] = views('<input placeholder="Email address" />', 'a.jsx')
  const seg = line.segments.find((s) => s.kind === 'string')
  assert.equal(seg.attr, 'placeholder')
})

test('clike: a class string is marked', () => {
  const [line] = views('<div className="flex gap-2" />', 'a.jsx')
  const seg = line.segments.find((s) => s.kind === 'string')
  assert.equal(seg.class, true)
  assert.equal(seg.attr, 'classname')
})

test('jsx: text between tags is copy', () => {
  const [line] = views('const a = <p>Hello world</p>', 'a.jsx')
  assert.ok(line.segments.some((s) => s.kind === 'text' && s.text === 'Hello world'))
  assert.equal(line.copy.trim(), 'Hello world')
})

test('jsx: a comparison is not read as text', () => {
  const [line] = views('const a = value > max ? <A /> : <B />', 'a.jsx')
  assert.equal(line.copy.trim(), '')
})

test('clike: code inside ${...} is code, and a nested template closes', () => {
  const [line] = views("const s = `a ${x + 'b'} c`", 'a.js')
  assert.deepEqual(
    line.segments.map((s) => [s.kind, s.text]),
    [
      ['code', 'const s = '],
      ['string', '`a ${'],
      ['code', 'x + '],
      ['string', "'b'"],
      ['code', '}'],
      ['string', ' c`'],
    ],
  )
  const lines = views('const s = `a ${`b ${c}`} d`\nconst t = 1', 'a.js')
  assert.deepEqual(kinds(lines[1]), ['code'])
  assert.equal(lines[1].code, 'const t = 1')
})

test('clike: an interpolation can span lines', () => {
  const lines = views('const s = `a ${\n  x\n} b`\nconst t = 1', 'a.js')
  assert.deepEqual(kinds(lines[1]), ['code'])
  assert.deepEqual(kinds(lines[2]), ['code', 'string'])
  assert.equal(lines[2].segments[1].text, ' b`')
  assert.deepEqual(kinds(lines[3]), ['code'])
})

test('clike: the quotes in a regex literal do not start a string', () => {
  const lines = views("const re = /['\"]/g\nconst y = 2", 'a.js')
  assert.deepEqual(kinds(lines[0]), ['code', 'regex'])
  assert.equal(lines[0].segments[1].text, "/['\"]/g")
  assert.equal(lines[0].code, "const re = /['\"]/g")
  assert.deepEqual(kinds(lines[1]), ['code'])
})

test('clike: division is not a regex literal', () => {
  const [line] = views("const x = a / b / 'c'", 'a.js')
  assert.deepEqual(kinds(line), ['code', 'string'])
  assert.equal(line.segments[1].text, "'c'")
})

test('jsx: tags are markup and the text between them is copy', () => {
  const [line] = views('const a = <button onClick={() => go()}>Go</button>', 'a.jsx')
  const markup = line.segments.filter((s) => s.kind === 'markup').map((s) => s.text)
  assert.deepEqual(markup, ['<button onClick={() => go()}>', '</button>'])
  assert.ok(line.segments.some((s) => s.kind === 'text' && s.text === 'Go'))
  assert.equal(line.markup.replace(/ /g, ''), '<buttononClick={()=>go()}>Go</button>')
})

test('jsx: a comparison is not a tag, and text before a tag is copy', () => {
  assert.equal(views('const ok = a < b && c > d', 'a.jsx')[0].markup.trim(), '')
  assert.equal(views('const ok = a <b && c > d', 'a.jsx')[0].markup.trim(), '')
  const [line] = views('const a = <p>Hello <b>world</b> and more</p>', 'a.jsx')
  const text = line.segments.filter((s) => s.kind === 'text').map((s) => s.text)
  assert.deepEqual(text, ['Hello ', 'world', ' and more'])
})

test('jsx: a tag inside a string, a comment, or a regex is not a tag', () => {
  const lines = views("const re = /<button>/g\nconst s = '<button>'\n// <button>\nconst a = <button>x</button>", 'a.jsx')
  assert.equal(lines[0].markup.trim(), '')
  assert.equal(lines[1].markup.trim(), '')
  assert.equal(lines[2].markup.trim(), '')
  assert.equal(lines[3].markup.replace(/ /g, ''), '<button>x</button>')
})

test('jsx: a line of text inside an element is copy', () => {
  const lines = views('return (\n  <p>\n    A paragraph — with a dash.\n  </p>\n)', 'a.jsx')
  assert.ok(lines[2].segments.some((s) => s.kind === 'text' && s.text === 'A paragraph — with a dash.'))
  assert.equal(lines[2].copy.trim(), 'A paragraph — with a dash.')
})

test('jsx: a line of code inside an expression is not copy', () => {
  const lines = views('<div>\n  {items.map((i) => {\n    const label = i.name\n    return <li key={i}>{label}</li>\n  })}\n</div>', 'a.jsx')
  assert.equal(lines[2].copy.trim(), '')
  assert.equal(lines[3].copy.trim(), '')
})

test('the markup view holds tags and text, not code or strings in code', () => {
  const [html] = views('<p class="a">Hi</p><!-- note -->', 'a.html')
  assert.equal(html.markup, '<p class="a">Hi</p>' + ' '.repeat(13))
  const [js] = views("const s = '<button>Save</button>'", 'a.js')
  assert.equal(js.markup.trim(), '')
  const [jsx] = views("const s = '<button>Save</button>'", 'a.jsx')
  assert.equal(jsx.markup.trim(), '')
})

test('hash: a hash inside a string is not a comment', () => {
  const lines = views("# note\nx = 'a # b'", 'a.py')
  assert.deepEqual(kinds(lines[0]), ['comment'])
  assert.deepEqual(kinds(lines[1]), ['code', 'string'])
  assert.equal(lines[1].segments[1].text, "'a # b'")
})

test('hash: a docstring is one segment with its quotes', () => {
  const lines = views('def f():\n    """Doc."""\n    return 1', 'a.py')
  assert.deepEqual(kinds(lines[1]), ['code', 'doc'])
  assert.equal(lines[1].segments[1].text, '"""Doc."""')
})

test('css: a block comment is separate from the code', () => {
  const [line] = views('/* c */ .a { color: red }', 'a.css')
  assert.deepEqual(kinds(line), ['comment', 'code'])
  assert.equal(line.code, '        .a { color: red }')
})

test('markup: text, tags, attributes, and comments', () => {
  const [line] = views('<p class="x">Hello <b>world</b></p>', 'a.html')
  assert.deepEqual(kinds(line), ['markup', 'attr', 'text', 'markup', 'text', 'markup', 'markup'])
  assert.equal(line.copy.slice(13, 19), 'Hello ')
  assert.equal(line.copy.slice(22, 27), 'world')
  const comment = views('<!-- note --><p>Hi</p>', 'a.html')[0]
  assert.deepEqual(kinds(comment), ['comment', 'markup', 'text', 'markup'])
  assert.equal(comment.copy.trim(), 'Hi')
})

test('markup: a copy attribute is a string, other attributes are not', () => {
  const [line] = views('<img src="a.png" alt="A cat" />', 'a.html')
  const alt = line.segments.find((s) => s.attr === 'alt')
  const src = line.segments.find((s) => s.attr === 'src')
  assert.equal(alt.kind, 'string')
  assert.equal(src.kind, 'attr')
  assert.equal(line.copy.trim(), 'A cat')
})

test('markup: script and style switch the lexer and switch back', () => {
  const lines = views("<script>\nconst a = 'x'\n</script>\n<p>after</p>", 'a.html')
  assert.deepEqual(kinds(lines[1]), ['code', 'string'])
  assert.deepEqual(kinds(lines[2]), ['markup'])
  assert.equal(lines[3].copy.trim(), 'after')
})

test('markup: a script that opens and closes on one line leaves no mode behind', () => {
  const lines = views('<script src="x.js"></script>\n<p>after</p>', 'a.html')
  assert.equal(lines[1].copy.trim(), 'after')
})

test('markdown: front matter is not copy', () => {
  const lines = views('---\ntitle: Hi\n---\n# Head', 'a.md')
  assert.deepEqual(kinds(lines[0]), ['frontmatter'])
  assert.deepEqual(kinds(lines[1]), ['frontmatter'])
  assert.equal(lines[1].copy, '         ')
  assert.equal(lines[3].copy, '# Head')
})

test('markdown: inline code and link targets are code, not copy', () => {
  const [line] = views('`code` and [link](https://x.com)', 'a.md')
  assert.deepEqual(kinds(line), ['code', 'text', 'code'])
  assert.equal(line.plain, ' '.repeat(6) + ' and [link]' + ' '.repeat(15))
  assert.equal(line.copy, line.plain)
})

test('markdown: a fenced block is code until the fence closes', () => {
  const lines = views('```js\nconst a = 1\n```\nafter', 'a.md')
  assert.deepEqual(kinds(lines[1]), ['code'])
  assert.equal(lines[1].copy, '           ')
  assert.equal(lines[3].copy, 'after')
})

test('every view has the same length as its line', () => {
  const samples = [
    ["const a = 'x' // c", 'a.js'],
    ['<p class="a">Hi</p><!-- c -->', 'a.html'],
    ['.a { color: red } /* c */', 'a.css'],
    ['# Head `x` [l](u)', 'a.md'],
    ['x = "a" # c', 'a.py'],
  ]
  for (const [source, name] of samples) {
    for (const line of views(source, name)) {
      for (const view of ['plain', 'code', 'copy', 'comments', 'markup']) {
        assert.equal(line[view].length, line.text.length, `${name} ${view}: ${line.text}`)
      }
      for (const seg of line.segments) {
        assert.equal(seg.text, line.text.slice(seg.start, seg.end))
      }
    }
  }
})
