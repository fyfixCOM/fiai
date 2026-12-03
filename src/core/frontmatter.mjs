// A small YAML reader for the front matter of a direction file: nested maps,
// lists of scalars, and lists of maps. It is not a general YAML
// implementation.

export function parseSimpleYaml(src) {
  const root = {}
  const stack = [{ indent: -1, container: root, key: null, parent: null }]
  for (const raw of src.split(/\r?\n/)) {
    const line = stripComment(raw)
    if (!line.trim()) continue
    const indent = line.length - line.trimStart().length
    const t = line.trim()
    while (stack.length > 1 && indent <= stack[stack.length - 1].indent) {
      const top = stack[stack.length - 1]
      const emptyMap = !Array.isArray(top.container) && Object.keys(top.container).length === 0
      if (t.startsWith('- ') && emptyMap) break
      stack.pop()
    }
    const top = stack[stack.length - 1]
    if (t.startsWith('- ')) {
      if (!Array.isArray(top.container)) {
        const arr = []
        if (top.parent) top.parent[top.key] = arr
        top.container = arr
      }
      const item = t.slice(2).trim()
      const pair = /^([^:]+):\s*(.*)$/.exec(item)
      if (pair) {
        const obj = {}
        top.container.push(obj)
        const key = pair[1].trim()
        const value = pair[2].trim()
        if (value) obj[key] = scalar(value)
        else {
          const child = {}
          obj[key] = child
          stack.push({ indent: indent + 2, container: child, key, parent: obj })
        }
        // Keys on the lines after "- name: ..." belong to this item.
        stack.push({ indent, container: obj, key: null, parent: top.container })
      } else {
        top.container.push(scalar(item))
      }
      continue
    }
    const m = /^([^:]+):\s*(.*)$/.exec(t)
    if (!m) continue
    const key = m[1].trim()
    const value = m[2].trim()
    if (Array.isArray(top.container)) continue
    if (value) {
      top.container[key] = scalar(value)
    } else {
      const child = {}
      top.container[key] = child
      stack.push({ indent, container: child, key, parent: top.container })
    }
  }
  return root
}

// A # starts a comment at the start of a line or after a value. It does not
// start one right after a colon or a comma, so `accent: #c2410c` survives.
function stripComment(line) {
  for (let i = 0; i < line.length; i++) {
    if (line[i] !== '#') continue
    if (i > 0 && !/\s/.test(line[i - 1])) continue
    const before = line.slice(0, i).trimEnd()
    if (before.endsWith(':') || before.endsWith(',')) continue
    return line.slice(0, i)
  }
  return line
}

function scalar(v) {
  const s = v.trim()
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    return s.slice(1, -1)
  }
  if (s === 'true') return true
  if (s === 'false') return false
  if (s === 'null' || s === '~') return null
  if (/^-?\d+(\.\d+)?$/.test(s)) return Number(s)
  return s
}
