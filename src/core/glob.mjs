// Minimal glob matching for include and exclude patterns.
// Supports **, *, ?, [abc], and {a,b}. Patterns always use forward slashes.

const cache = new Map()

export function globToRegExp(pattern) {
  let re = cache.get(pattern)
  if (!re) {
    re = new RegExp('^' + translate(pattern) + '$')
    cache.set(pattern, re)
  }
  return re
}

export function matchesAny(rel, patterns) {
  for (const p of patterns) if (globToRegExp(p).test(rel)) return true
  return false
}

function translate(p) {
  let out = ''
  let i = 0
  while (i < p.length) {
    const c = p[i]
    if (c === '*') {
      if (p[i + 1] === '*') {
        const atStart = i === 0 || p[i - 1] === '/'
        if (atStart && p[i + 2] === '/') {
          out += '(?:.*/)?'
          i += 3
        } else {
          out += '.*'
          i += 2
        }
        continue
      }
      out += '[^/]*'
      i++
      continue
    }
    if (c === '?') {
      out += '[^/]'
      i++
      continue
    }
    if (c === '[') {
      const end = p.indexOf(']', i + 1)
      if (end > i) {
        let cls = p.slice(i + 1, end)
        if (cls.startsWith('!')) cls = '^' + cls.slice(1)
        out += '[' + cls + ']'
        i = end + 1
        continue
      }
      out += '\\['
      i++
      continue
    }
    if (c === '{') {
      const end = p.indexOf('}', i + 1)
      if (end > i) {
        const alts = p.slice(i + 1, end).split(',')
        out += '(?:' + alts.map(translate).join('|') + ')'
        i = end + 1
        continue
      }
      out += '\\{'
      i++
      continue
    }
    out += c.replace(/[.+^$()|\\]/g, '\\$&')
    i++
  }
  return out
}
