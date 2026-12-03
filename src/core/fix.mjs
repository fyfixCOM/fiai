// Applies the mechanical fixes the checks attach to their findings. Every
// fix is a range on one line plus a replacement; a range that covers the
// whole line with an empty replacement deletes the line.

export function applyFixes(source, fixes) {
  const lines = source.split('\n')
  const byLine = new Map()
  for (const fix of fixes) {
    if (!byLine.has(fix.line)) byLine.set(fix.line, [])
    byLine.get(fix.line).push(fix)
  }
  const remove = new Set()
  let applied = 0
  let skipped = 0
  for (const [index, list] of byLine) {
    const line = lines[index]
    if (line === undefined) {
      skipped += list.length
      continue
    }
    const sorted = [...list].sort((a, b) => b.start - a.start)
    let limit = line.length
    let out = line
    for (const fix of sorted) {
      if (fix.start < 0 || fix.end > limit || fix.end > line.length) {
        skipped++
        continue
      }
      if (fix.start === 0 && fix.end === line.length && fix.replacement === '') {
        remove.add(index)
        applied++
        continue
      }
      out = out.slice(0, fix.start) + fix.replacement + out.slice(fix.end)
      limit = fix.start
      applied++
    }
    lines[index] = out
  }
  return {
    text: lines.filter((_, i) => !remove.has(i)).join('\n'),
    applied,
    skipped,
  }
}

export function fixKey(fix) {
  return `${fix.line}:${fix.start}:${fix.end}:${fix.replacement}`
}
