// A small line lexer. It is not a parser: it only tells code, comments,
// strings, markup, and visible copy apart, which is all the checks need to
// avoid flagging a word in an identifier or a comment in a code sample.

// The extension of a file name, lower-cased: ".tsx" for "Card.tsx", and an
// empty string for a name that only starts with a dot. A file name that
// does not end in a known extension is not scanned, so the unusual cases
// ("a.b/c", "x.") end up in the same place.
function extname(fileName) {
  const dot = fileName.lastIndexOf('.')
  return dot <= 0 ? '' : fileName.slice(dot).toLowerCase()
}

const EXT = {
  '.js': 'clike',
  '.mjs': 'clike',
  '.cjs': 'clike',
  '.jsx': 'clike',
  '.ts': 'clike',
  '.mts': 'clike',
  '.cts': 'clike',
  '.tsx': 'clike',
  '.java': 'clike',
  '.c': 'clike',
  '.h': 'clike',
  '.cpp': 'clike',
  '.hpp': 'clike',
  '.cs': 'clike',
  '.go': 'clike',
  '.rs': 'clike',
  '.swift': 'clike',
  '.kt': 'clike',
  '.php': 'clike',
  '.scala': 'clike',
  '.dart': 'clike',
  '.py': 'hash',
  '.rb': 'hash',
  '.sh': 'hash',
  '.bash': 'hash',
  '.zsh': 'hash',
  '.yaml': 'hash',
  '.yml': 'hash',
  '.toml': 'hash',
  '.r': 'hash',
  '.pl': 'hash',
  '.tf': 'hash',
  '.html': 'markup',
  '.htm': 'markup',
  '.vue': 'markup',
  '.svelte': 'markup',
  '.xml': 'markup',
  '.svg': 'markup',
  '.css': 'css',
  '.scss': 'css',
  '.sass': 'css',
  '.less': 'css',
  '.md': 'markdown',
  '.mdx': 'markdown',
  '.txt': 'text',
}

export function languageOf(fileName) {
  const ext = extname(fileName)
  const lang = EXT[ext]
  if (!lang) return null
  return {
    lang,
    ext,
    jsx: ext === '.jsx' || ext === '.tsx',
    python: ext === '.py',
    yaml: ext === '.yaml' || ext === '.yml',
  }
}

const COPY_ATTRS = new Set([
  'alt',
  'title',
  'placeholder',
  'aria-label',
  'aria-description',
  'aria-placeholder',
  'content',
  'label',
  'value',
  'summary',
])

const CLASS_CONTEXT =
  /\b(?:class|className)\s*=\s*\{?\s*$|\b(?:cn|clsx|classNames|twMerge|cva)\s*\(\s*$/

export function lex(source, info) {
  const raw = source.split(/\r?\n/)
  const st = {
    block: false,
    quote: null,
    stack: [],
    tplId: 0,
    classOpen: false,
    jsx: { depth: 0, brace: 0 },
    triple: null,
    mdComment: false,
    frontmatter: false,
    fence: null,
    mode: null,
    sub: null,
  }
  const lines = []
  for (let i = 0; i < raw.length; i++) {
    let segments
    switch (info.lang) {
      case 'markdown':
        segments = lexMarkdownLine(raw[i], st, i)
        break
      case 'markup':
        segments = lexMarkupLine(raw[i], st)
        break
      case 'css':
        segments = lexCssLine(raw[i], st)
        break
      case 'hash':
        segments = lexHashLine(raw[i], st, info)
        break
      case 'text':
        segments = [{ kind: 'text', text: raw[i], start: 0, end: raw[i].length }]
        break
      default:
        segments = lexClikeLine(raw[i], st)
        if (info.jsx) segments = mergeSegments(segments, jsxSegments(raw[i], st, segments))
        trackClassContext(segments, st)
    }
    lines.push(withViews({ text: raw[i], segments }, info.lang))
  }
  return lines
}

// Five views of every line, each the same length as the raw line so that a
// column in a view is a column in the file:
//   plain     everything except comments (and, in Markdown, code)
//   code      code only
//   copy      visible copy only: text nodes and strings
//   comments  comments only
//   markup    tags and text nodes only, so that "<button>" inside a regex or
//             a message is not mistaken for a control
function withViews(line, lang) {
  const n = line.text.length
  const plain = new Array(n).fill(' ')
  const code = new Array(n).fill(' ')
  const copy = new Array(n).fill(' ')
  const comments = new Array(n).fill(' ')
  const markup = new Array(n).fill(' ')
  const skipPlain = new Set(['comment', 'doc', 'frontmatter'])
  if (lang === 'markdown') skipPlain.add('code')
  for (const seg of line.segments) {
    const fill = (target) => {
      for (let i = seg.start; i < seg.end && i < n; i++) target[i] = line.text[i]
    }
    if (!skipPlain.has(seg.kind)) fill(plain)
    if (seg.kind === 'code' || seg.kind === 'regex') fill(code)
    if (seg.kind === 'text' || seg.kind === 'string') fill(copy)
    if (seg.kind === 'comment' || seg.kind === 'doc') fill(comments)
    if (seg.kind === 'markup' || seg.kind === 'text') fill(markup)
  }
  line.plain = plain.join('')
  line.code = code.join('')
  line.copy = copy.join('')
  line.comments = comments.join('')
  line.markup = markup.join('')
  return line
}

function mergeSegments(a, b) {
  if (b.length === 0) return a
  return [...a, ...b].sort((x, y) => x.start - y.start)
}

function push(segs, line, kind, start, end) {
  if (end > start) segs.push({ kind, text: line.slice(start, end), start, end })
}

function freshClike() {
  return { stack: [], tplId: 0, classOpen: false }
}

// What may come before a regex literal. Without this, the quotes inside a
// regex would be read as the start of a string and every later line would be
// lexed as string text.
// "<" is left out on purpose: "</" is the start of a closing JSX tag, not a
// regex literal.
const REGEX_BEFORE =
  /(?:^|[=(,:[!&|?{};+\-*%~^>]|\b(?:return|typeof|case|in|of|do|else|yield|await|void|delete|instanceof|new))$/

function regexAllowed(line, i) {
  return REGEX_BEFORE.test(line.slice(0, i).replace(/\s+$/, ''))
}

// The index after the regex literal that starts at i, or -1 when it does not
// close on this line.
function regexEnd(line, i) {
  let j = i + 1
  let inClass = false
  while (j < line.length) {
    const c = line[j]
    if (c === '\\') {
      j += 2
      continue
    }
    if (c === '[') inClass = true
    else if (c === ']') inClass = false
    else if (c === '/' && !inClass) {
      j++
      while (j < line.length && /[a-z]/i.test(line[j])) j++
      return j
    }
    j++
  }
  return -1
}

// The lexer keeps a stack of contexts, so that a template literal can hold
// code in ${...}, and that code can hold another string or template:
//   code      top-level code, or code inside ${...} when interp is true
//   template  inside `...`
//   string    inside '...' or "..."; never survives the end of a line
//   comment   inside // or /* ... */; only the block form survives a line
// A regex literal is its own segment, so that the JSX reader can step over
// it instead of finding a tag in /<button>/.
function lexClikeLine(line, st) {
  if (st.stack.length === 0) st.stack.push({ type: 'code', interp: false, depth: 0 })
  const segs = []
  const top = () => st.stack[st.stack.length - 1]
  const kindNow = () => {
    const type = top().type
    return type === 'code' ? 'code' : type === 'comment' ? 'comment' : 'string'
  }
  let kind = kindNow()
  let start = 0
  let attrName = null
  const close = (end) => {
    if (end <= start) return
    const seg = { kind, text: line.slice(start, end), start, end }
    if (kind === 'string') {
      const frame = top()
      seg.class = frame.class
      if (frame.type === 'template') seg.tpl = frame.id
      if (attrName) seg.attr = attrName
    }
    segs.push(seg)
  }
  // Closes the current segment at `from` and starts a new one there, so the
  // delimiter that opens the context belongs to the new segment.
  const open = (frame, next, from) => {
    close(from)
    st.stack.push(frame)
    kind = next
    start = from
  }
  let i = 0
  while (i < line.length) {
    const c = line[i]
    const frame = top()
    if (frame.type === 'comment') {
      if (!frame.block) {
        i = line.length
        continue
      }
      if (c === '*' && line[i + 1] === '/') {
        i += 2
        close(i)
        st.stack.pop()
        start = i
        kind = kindNow()
        continue
      }
      i++
      continue
    }
    if (frame.type === 'string') {
      if (c === '\\') {
        i += 2
        continue
      }
      if (c === frame.quote) {
        i++
        close(i)
        st.stack.pop()
        start = i
        kind = kindNow()
        attrName = null
        continue
      }
      i++
      continue
    }
    if (frame.type === 'template') {
      if (c === '\\') {
        i += 2
        continue
      }
      if (c === '`') {
        i++
        close(i)
        st.stack.pop()
        start = i
        kind = kindNow()
        attrName = null
        continue
      }
      if (c === '$' && line[i + 1] === '{') {
        i += 2
        close(i)
        st.stack.push({ type: 'code', interp: true, depth: 0 })
        start = i
        kind = 'code'
        continue
      }
      i++
      continue
    }
    if (frame.interp) {
      if (c === '{') {
        frame.depth++
        i++
        continue
      }
      if (c === '}') {
        if (frame.depth === 0) {
          i++
          close(i)
          st.stack.pop()
          start = i
          kind = 'string'
          continue
        }
        frame.depth--
        i++
        continue
      }
    }
    if (c === '/' && line[i + 1] === '/') {
      open({ type: 'comment', block: false }, 'comment', i)
      i += 2
      continue
    }
    if (c === '/' && line[i + 1] === '*') {
      open({ type: 'comment', block: true }, 'comment', i)
      i += 2
      continue
    }
    if (c === '/' && regexAllowed(line, i)) {
      const end = regexEnd(line, i)
      if (end !== -1) {
        close(i)
        segs.push({ kind: 'regex', text: line.slice(i, end), start: i, end })
        start = end
        i = end
        continue
      }
    }
    if (c === '"' || c === "'" || c === '`') {
      const before = line.slice(0, i)
      const isClass = CLASS_CONTEXT.test(before) || st.classOpen
      // Inside an opening tag, "title=" before the quote makes this an
      // attribute value, as in JSX. A plain assignment is not an attribute.
      const attr = /<[A-Za-z][^<>]*$/.test(before) ? /([A-Za-z_:][\w:.-]*)\s*=\s*$/.exec(before) : null
      attrName = attr ? attr[1].toLowerCase() : null
      if (c === '`') open({ type: 'template', id: ++st.tplId, class: isClass }, 'string', i)
      else open({ type: 'string', quote: c, class: isClass }, 'string', i)
      i++
      continue
    }
    i++
  }
  close(line.length)
  // A line comment ends with its line, and an unterminated quoted string is
  // a mistake in the source rather than a string that continues below.
  while (st.stack.length > 1) {
    const frame = top()
    if (frame.type === 'string' || (frame.type === 'comment' && !frame.block)) st.stack.pop()
    else break
  }
  return segs
}

// A class expression can span lines, as in className={cn(\n  'a',\n  'b'\n)}.
// The flag is carried from the line that opens it to the lines that follow.
function trackClassContext(segments, st) {
  const code = segments
    .filter((s) => s.kind === 'code')
    .map((s) => s.text)
    .join(' ')
  const opens = (code.match(/[{(\[]/g) || []).length - (code.match(/[})\]]/g) || []).length
  const starts = /\b(?:class|className)\s*=\s*[{(\[]/.test(code) || /\b(?:cn|clsx|classNames|twMerge|cva)\s*\(/.test(code)
  if (st.classOpen && (opens < 0 || (opens === 0 && !starts))) st.classOpen = false
  if (starts && opens > 0) st.classOpen = true
}

// Tags and visible text in a JSX file.
//
// The element nesting is carried from line to line, so a "<" that follows
// text inside an element is a tag ("<p>Hello <b>world</b></p>"), while a "<"
// that follows a value in code is a comparison or a generic ("a < b",
// "foo<Bar>(x)"). A tag has to open and close on one line to be analysed.
function jsxSegments(line, st, segments) {
  const state = st.jsx
  const tags = []
  const after = []
  const texts = []
  // Strings, comments, and regex literals are opaque: a "<" inside one of
  // them is text or code, never a tag.
  const opaque = segments.filter((s) => s.kind !== 'code' && s.kind !== 'markup' && s.kind !== 'text')
  let brace = state.brace
  let i = 0
  while (i < line.length) {
    const skip = opaque.find((s) => i >= s.start && i < s.end)
    if (skip) {
      i = skip.end
      continue
    }
    const c = line[i]
    if (c === '{') {
      brace++
      i++
      continue
    }
    if (c === '}') {
      brace = Math.max(0, brace - 1)
      i++
      continue
    }
    if (c !== '<') {
      i++
      continue
    }
    if (line.startsWith('<>', i)) {
      state.depth++
      i += 2
      continue
    }
    if (line.startsWith('</>', i)) {
      state.depth = Math.max(0, state.depth - 1)
      i += 3
      continue
    }
    const m = /^<(\/?)([A-Za-z][\w.:-]*)/.exec(line.slice(i))
    if (!m) {
      i++
      continue
    }
    const closing = m[1] === '/'
    if (!closing && (state.depth === 0 || brace > 0)) {
      const before = line.slice(0, i).replace(/\s+$/, '')
      if (before && /[\p{L}\p{N}_$)\]]$/u.test(before)) {
        i++
        continue
      }
    }
    let j = i + m[0].length
    let depth = 0
    let quote = null
    let closed = false
    while (j < line.length) {
      const ch = line[j]
      if (quote) {
        if (ch === '\\') {
          j += 2
          continue
        }
        if (ch === quote) quote = null
        j++
        continue
      }
      if (ch === '"' || ch === "'" || ch === '`') {
        quote = ch
        j++
        continue
      }
      if (ch === '{') depth++
      else if (ch === '}') depth--
      else if (ch === '>' && depth <= 0) {
        j++
        closed = true
        break
      }
      j++
    }
    if (!closed) {
      i++
      continue
    }
    const text = line.slice(i, j)
    tags.push({ kind: 'markup', text, start: i, end: j })
    if (closing) state.depth = Math.max(0, state.depth - 1)
    else if (!/\/\s*>$/.test(text)) state.depth++
    after.push({ depth: state.depth, brace })
    i = j
  }
  // Text between two tags, when it is inside an element and not inside an
  // expression container.
  for (let k = 0; k + 1 < tags.length; k++) {
    if (after[k].depth === 0 || after[k].brace > 0) continue
    const start = tags[k].end
    const end = tags[k + 1].start
    if (end <= start) continue
    const text = line.slice(start, end)
    const plain = text.replace(/&[a-z#0-9]+;/gi, ' ')
    if (!/\p{L}/u.test(plain) || /[{}<>;|&=]/.test(plain)) continue
    texts.push({ kind: 'text', text, start, end })
  }
  // A line with no tags, inside an element and outside an expression, is
  // text: the paragraph of a <p> that sits on its own line.
  if (tags.length === 0 && state.depth > 0 && brace === 0) {
    const trimmed = line.trim()
    if (trimmed && /\p{L}/u.test(trimmed) && !/[{}<>;|&=]/.test(trimmed)) {
      const start = line.indexOf(trimmed)
      texts.push({ kind: 'text', text: trimmed, start, end: start + trimmed.length })
    }
  }
  state.brace = state.depth > 0 ? brace : 0
  return [...tags, ...texts]
}

function lexHashLine(line, st, info) {
  const segs = []
  let i = 0
  let segStart = 0
  let kind = st.triple ? 'doc' : 'code'
  while (i < line.length) {
    const c = line[i]
    if (kind === 'doc') {
      if (line.startsWith(st.triple, i)) {
        i += 3
        push(segs, line, 'doc', segStart, i)
        segStart = i
        kind = 'code'
        st.triple = null
        continue
      }
      i++
      continue
    }
    if (kind === 'string') {
      const q = st.quote
      if (c === '\\') {
        i += 2
        continue
      }
      if (c === q) {
        i++
        push(segs, line, 'string', segStart, i)
        segStart = i
        kind = 'code'
        st.quote = null
        continue
      }
      i++
      continue
    }
    if (c === '#' && (!info.yaml || i === 0 || /\s/.test(line[i - 1]))) {
      push(segs, line, 'code', segStart, i)
      segStart = i
      kind = 'comment'
      i = line.length
      continue
    }
    if (c === '"' || c === "'") {
      if (info.python && line.slice(i, i + 3) === c + c + c) {
        push(segs, line, 'code', segStart, i)
        segStart = i
        kind = 'doc'
        st.triple = c + c + c
        i += 3
        continue
      }
      push(segs, line, 'code', segStart, i)
      segStart = i
      kind = 'string'
      st.quote = c
      i++
      continue
    }
    i++
  }
  if (kind === 'string') st.quote = null
  push(segs, line, kind, segStart, line.length)
  return segs
}

function lexCssLine(line, st) {
  const segs = []
  let i = 0
  let segStart = 0
  let kind = st.block ? 'comment' : 'code'
  while (i < line.length) {
    const c = line[i]
    if (kind === 'comment') {
      const end = line.indexOf('*/', i)
      if (end === -1) {
        i = line.length
        break
      }
      i = end + 2
      push(segs, line, 'comment', segStart, i)
      segStart = i
      kind = 'code'
      st.block = false
      continue
    }
    if (c === '/' && line[i + 1] === '*') {
      push(segs, line, 'code', segStart, i)
      segStart = i
      kind = 'comment'
      st.block = true
      i += 2
      continue
    }
    if (c === '"' || c === "'") {
      const q = c
      i++
      while (i < line.length && line[i] !== q) {
        if (line[i] === '\\') i++
        i++
      }
      i++
      continue
    }
    i++
  }
  push(segs, line, kind, segStart, line.length)
  return segs
}

function lexMarkupLine(line, st) {
  if (st.mode) {
    const close = st.mode === 'script' ? /<\/script\s*>/i : /<\/style\s*>/i
    const m = close.exec(line)
    if (!m) {
      return st.mode === 'script' ? lexClikeLine(line, st.sub) : lexCssLine(line, st.sub)
    }
    const head = line.slice(0, m.index)
    const headSegs = st.mode === 'script' ? lexClikeLine(head, st.sub) : lexCssLine(head, st.sub)
    st.mode = null
    return [...headSegs, ...lexMarkupLine(line.slice(m.index), st)]
  }
  const segs = []
  let i = 0
  let segStart = 0
  let kind = st.block ? 'comment' : st.inTag ? 'markup' : 'text'
  let tagStart = 0
  while (i < line.length) {
    if (kind === 'comment') {
      const end = line.indexOf('-->', i)
      if (end === -1) {
        i = line.length
        break
      }
      i = end + 3
      push(segs, line, 'comment', segStart, i)
      segStart = i
      kind = 'text'
      st.block = false
      continue
    }
    if (kind === 'markup') {
      const c = line[i]
      if (c === '"' || c === "'") {
        const q = c
        i++
        while (i < line.length && line[i] !== q) i++
        i++
        continue
      }
      if (c === '>') {
        i++
        push(segs, line, 'markup', segStart, i)
        const tag = line.slice(tagStart, i)
        const open = /^<\s*(script|style)\b/i.exec(tag)
        if (open && !/\/\s*>$/.test(tag)) {
          st.mode = open[1].toLowerCase()
          st.sub = st.mode === 'script' ? freshClike() : { block: false }
        } else if (/^<\s*\/(?:script|style)\s*>$/i.test(tag)) {
          // The element opened and closed on one line, so no mode is left over.
          st.mode = null
        }
        segStart = i
        kind = 'text'
        st.inTag = false
        continue
      }
      i++
      continue
    }
    if (line.startsWith('<!--', i)) {
      push(segs, line, 'text', segStart, i)
      segStart = i
      kind = 'comment'
      st.block = true
      i += 4
      continue
    }
    if (line[i] === '<') {
      push(segs, line, 'text', segStart, i)
      segStart = i
      tagStart = i
      kind = 'markup'
      st.inTag = true
      i++
      continue
    }
    i++
  }
  push(segs, line, kind, segStart, line.length)
  return withAttributes(segs)
}

function withAttributes(segs) {
  const out = []
  for (const seg of segs) {
    out.push(seg)
    if (seg.kind !== 'markup') continue
    const re = /([A-Za-z_:][\w:.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g
    let m
    while ((m = re.exec(seg.text))) {
      const value = m[2] !== undefined ? m[2] : m[3]
      if (!value) continue
      const name = m[1].toLowerCase()
      const start = seg.start + m.index + m[0].lastIndexOf(value)
      out.push({
        kind: COPY_ATTRS.has(name) ? 'string' : 'attr',
        attr: name,
        text: value,
        start,
        end: start + value.length,
      })
    }
  }
  return out.sort((a, b) => a.start - b.start)
}

function lexMarkdownLine(line, st, index) {
  if (index === 0 && /^---\s*$/.test(line)) {
    st.frontmatter = true
    return [{ kind: 'frontmatter', text: line, start: 0, end: line.length }]
  }
  if (st.frontmatter) {
    if (/^(---|\.\.\.)\s*$/.test(line)) st.frontmatter = false
    return [{ kind: 'frontmatter', text: line, start: 0, end: line.length }]
  }
  const fence = /^\s{0,3}(`{3,}|~{3,})/.exec(line)
  if (st.fence) {
    if (fence && fence[1][0] === st.fence[0] && fence[1].length >= st.fence.length) st.fence = null
    return [{ kind: 'code', text: line, start: 0, end: line.length }]
  }
  if (fence) {
    st.fence = fence[1]
    return [{ kind: 'code', text: line, start: 0, end: line.length }]
  }
  const segs = []
  let i = 0
  let segStart = 0
  let kind = st.mdComment ? 'comment' : 'text'
  while (i < line.length) {
    if (kind === 'comment') {
      const end = line.indexOf('-->', i)
      if (end === -1) {
        i = line.length
        break
      }
      push(segs, line, 'comment', segStart, end + 3)
      i = end + 3
      segStart = i
      kind = 'text'
      st.mdComment = false
      continue
    }
    const c = line[i]
    if (c === '`') {
      let n = 0
      while (line[i + n] === '`') n++
      const close = line.indexOf('`'.repeat(n), i + n)
      if (close !== -1) {
        push(segs, line, 'text', segStart, i)
        push(segs, line, 'code', i, close + n)
        i = close + n
        segStart = i
        continue
      }
      i += n
      continue
    }
    if (line.startsWith('<!--', i)) {
      push(segs, line, 'text', segStart, i)
      segStart = i
      kind = 'comment'
      st.mdComment = true
      i += 4
      continue
    }
    if (c === ']' && line[i + 1] === '(') {
      let j = i + 2
      let depth = 1
      while (j < line.length && depth > 0) {
        if (line[j] === '(') depth++
        else if (line[j] === ')') depth--
        j++
      }
      push(segs, line, 'text', segStart, i + 1)
      push(segs, line, 'code', i + 1, j)
      i = j
      segStart = i
      continue
    }
    if (c === '<' && /[A-Za-z/!]/.test(line[i + 1] || '')) {
      const close = line.indexOf('>', i + 1)
      if (close !== -1) {
        push(segs, line, 'text', segStart, i)
        push(segs, line, 'markup', i, close + 1)
        i = close + 1
        segStart = i
        continue
      }
    }
    i++
  }
  push(segs, line, kind, segStart, line.length)
  return segs
}
