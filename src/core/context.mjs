import { lex } from './lexer.mjs'
import { parseCss } from './css.mjs'

const MAX_PER_CHECK = 40

// One scanning context per file. Checks read the line views, push findings,
// and never touch the file system.
export function createContext({ abs, rel, source, info, config, ledger, direction, project, lexicon }) {
  const lines = lex(source, info)
  const ctx = {
    abs,
    rel,
    source,
    info,
    lang: info.lang,
    ext: info.ext,
    lines,
    config,
    ledger,
    direction,
    project,
    lexicon,
    findings: [],
    current: null,
    severity: 'warning',
    counts: new Map(),
    blocks: info.lang === 'css' ? parseCss(lines) : null,
    classValues: collectClassValues(lines),
    ignores: buildIgnores(lines),
    _plainAll: null,
    _copyAll: null,
    _codeAll: null,
    _markupAll: null,
    plainAll() {
      this._plainAll ??= lines.map((l) => l.plain).join('\n')
      return this._plainAll
    },
    copyAll() {
      this._copyAll ??= lines.map((l) => l.copy).join('\n')
      return this._copyAll
    },
    codeAll() {
      this._codeAll ??= lines.map((l) => l.code).join('\n')
      return this._codeAll
    },
    markupAll() {
      this._markupAll ??= lines.map((l) => l.markup).join('\n')
      return this._markupAll
    },
    isIgnored(checkId, lineIdx) {
      const rule = this.ignores[lineIdx]
      if (!rule) return false
      return rule === '*' || rule.has(checkId)
    },
    add(f) {
      const check = ctx.current
      if (!check) throw new Error('ctx.add called outside a check')
      const severity = f.severity || ctx.severity
      if (severity === 'off') return
      const lineIdx = f.line ?? 0
      if (ctx.isIgnored(check.id, lineIdx)) return
      const seen = ctx.counts.get(check.id) || 0
      if (seen >= MAX_PER_CHECK) return
      ctx.counts.set(check.id, seen + 1)
      const line = ctx.lines[lineIdx]
      const col = (f.col ?? 0) + 1
      const finding = {
        check: check.id,
        rule: check.rule,
        group: check.group,
        severity,
        message: f.message,
        file: ctx.rel,
        line: lineIdx + 1,
        col,
        excerpt: f.excerpt ?? trimExcerpt(line ? line.text : ''),
      }
      if (f.endCol != null) finding.endCol = f.endCol + 1
      if (f.hint) finding.hint = f.hint
      if (f.fix) finding.fix = f.fix
      ctx.findings.push(finding)
    },
  }
  return ctx
}

// A context for checks that look at the whole project rather than one file.
export function createProjectContext({ root, config, ledger, direction, project, contexts }) {
  return {
    root,
    config,
    ledger,
    direction,
    project,
    contexts,
    findings: [],
    current: null,
    severity: 'warning',
    counts: new Map(),
    add(f) {
      const check = this.current
      if (!check) throw new Error('ctx.add called outside a check')
      const severity = f.severity || this.severity
      if (severity === 'off') return
      const seen = this.counts.get(check.id) || 0
      if (seen >= MAX_PER_CHECK) return
      this.counts.set(check.id, seen + 1)
      this.findings.push({
        check: check.id,
        rule: check.rule,
        group: check.group,
        severity,
        message: f.message,
        file: f.file || config.direction,
        line: f.line || 1,
        col: 1,
        excerpt: f.excerpt || '',
        hint: f.hint,
      })
    },
  }
}

function trimExcerpt(s, max = 160) {
  const t = s.trim()
  return t.length > max ? t.slice(0, max - 1) + '…' : t
}

// Class attribute values, with the line and column of the value. A template
// literal that spans lines is joined into one value.
function collectClassValues(lines) {
  const out = []
  const templates = new Map()
  for (let i = 0; i < lines.length; i++) {
    for (const seg of lines[i].segments) {
      const isAttr = (seg.kind === 'attr' || seg.kind === 'string') && (seg.attr === 'class' || seg.attr === 'classname')
      const isClass = isAttr || (seg.kind === 'string' && seg.class)
      if (!isClass) continue
      if (seg.tpl) {
        const open = templates.get(seg.tpl)
        if (open) open.text += ' ' + seg.text
        else templates.set(seg.tpl, { text: seg.text, line: i, col: seg.start })
        continue
      }
      const { text, col } = unquote(seg.text, seg.start)
      out.push({ text, line: i, col })
    }
  }
  for (const t of templates.values()) {
    const { text, col } = unquote(t.text, t.col)
    out.push({ ...t, text, col })
  }
  return out.sort((a, b) => a.line - b.line || a.col - b.col)
}

// A string segment carries its quotes. A class value is the text between
// them, and its column moves past the opening quote.
function unquote(text, start) {
  let s = text
  let col = start
  if (s.length && /['"`]/.test(s[0])) {
    s = s.slice(1)
    col += 1
  }
  if (s.length && /['"`]/.test(s[s.length - 1])) s = s.slice(0, -1)
  return { text: s, col }
}

// Inline suppression. A comment that contains
//   fiai-ignore                 silences every check on its line
//   fiai-ignore check/a, check/b silences the named checks on its line
//   fiai-ignore-next-line ...   does the same for the following line
function buildIgnores(lines) {
  const ignores = new Array(lines.length).fill(null)
  const directive = (i) => {
    const line = lines[i]
    if (!line) return null
    for (const seg of line.segments) {
      if (seg.kind !== 'comment' && seg.kind !== 'doc') continue
      const m = /fiai-ignore(-next-line)?\b(.*)/.exec(seg.text)
      if (!m) continue
      const list = m[2].replace(/(-->|\*\/).*$/, '').trim()
      return { next: Boolean(m[1]), all: list === '', ids: list ? list.split(/[\s,]+/) : [] }
    }
    return null
  }
  for (let i = 0; i < lines.length; i++) {
    const d = directive(i)
    if (!d) continue
    const target = d.next ? i + 1 : i
    if (target >= lines.length) continue
    if (d.all) {
      ignores[target] = '*'
    } else if (ignores[target] !== '*') {
      const set = ignores[target] || new Set()
      for (const id of d.ids) set.add(id)
      ignores[target] = set
    }
  }
  return ignores
}
