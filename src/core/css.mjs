// A tolerant CSS block reader. It walks the code view of each line and
// returns rule blocks with their declarations, which is what the contrast,
// sizing, and palette checks need. It does not validate CSS.

export function parseCss(lines) {
  const blocks = []
  const stack = []
  let buf = ''
  let bufLine = 0
  let bufCol = 0

  const addDecl = (frame, text, lineIdx) => {
    const trimmed = text.trim()
    if (!trimmed) return
    const idx = trimmed.indexOf(':')
    if (idx === -1) return
    const offset = text.length - text.trimStart().length
    const col = (bufLine === lineIdx ? bufCol : 0) + offset
    const prop = trimmed.slice(0, idx).trim()
    const value = trimmed.slice(idx + 1).trim()
    const valueOffset = text.indexOf(value, offset + idx)
    frame.block.decls.push({
      prop,
      name: prop.startsWith('--') ? prop : prop.toLowerCase(),
      value,
      line: lineIdx + 1,
      col: col + 1,
      valueCol: (bufLine === lineIdx ? bufCol : 0) + valueOffset + 1,
    })
  }

  for (let i = 0; i < lines.length; i++) {
    const text = lines[i].code
    for (let j = 0; j < text.length; j++) {
      const c = text[j]
      if (c === '{') {
        const selector = buf.trim()
        const startLine = bufLine
        buf = ''
        if (/^@(?:media|supports|container|layer|scope)\b/i.test(selector)) {
          stack.push({ type: 'media', selector })
        } else if (selector.startsWith('@')) {
          stack.push({ type: 'at', selector })
        } else {
          const block = {
            selector,
            decls: [],
            line: startLine + 1,
            media: stack.filter((f) => f.type === 'media').map((f) => f.selector),
            atRule: false,
          }
          blocks.push(block)
          stack.push({ type: 'rule', block })
        }
        continue
      }
      if (c === '}') {
        const top = stack[stack.length - 1]
        if (top && top.type === 'rule' && buf.trim()) addDecl(top, buf, i)
        buf = ''
        stack.pop()
        continue
      }
      if (c === ';') {
        const top = stack[stack.length - 1]
        if (top && top.type === 'rule') addDecl(top, buf, i)
        buf = ''
        continue
      }
      if (buf === '') {
        bufLine = i
        bufCol = j
      }
      buf += c
    }
  }
  return blocks
}

export function declOf(block, name) {
  let found = null
  for (const d of block.decls) if (d.name === name) found = d
  return found
}
