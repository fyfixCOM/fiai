// A baseline records the findings a project has accepted, so that the gate
// only fails on new ones. A fingerprint survives line moves because it is
// built from the check, the file, and the text of the finding, not its line.

import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

export function fingerprint(f) {
  const text = (f.excerpt || f.message || '').replace(/\s+/g, ' ').trim()
  return createHash('sha1').update(`${f.check}\u0000${f.file}\u0000${text}`).digest('hex').slice(0, 16)
}

export function loadBaseline(root, config) {
  const file = path.join(root, config.baseline)
  if (!fs.existsSync(file)) return null
  try {
    const data = JSON.parse(fs.readFileSync(file, 'utf8'))
    if (!Array.isArray(data.fingerprints)) return null
    return new Set(data.fingerprints)
  } catch {
    return null
  }
}

export function saveBaseline(root, config, findings) {
  const file = path.join(root, config.baseline)
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const fingerprints = [...new Set(findings.map(fingerprint))].sort()
  const body = {
    version: 1,
    generated: new Date().toISOString().slice(0, 10),
    count: fingerprints.length,
    fingerprints,
  }
  fs.writeFileSync(file, JSON.stringify(body, null, 2) + '\n')
  return { file: config.baseline, count: fingerprints.length }
}

export function clearBaseline(root, config) {
  const file = path.join(root, config.baseline)
  if (!fs.existsSync(file)) return false
  fs.rmSync(file)
  return true
}
