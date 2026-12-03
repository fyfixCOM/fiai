// The evidence ledger on disk. The shape and the rules are in ledger.mjs;
// loadLedger() reads the file and hands the data to buildLedger().

import fs from 'node:fs'
import path from 'node:path'
import { buildLedger } from './ledger.mjs'

export { EMPTY_LEDGER, buildLedger, ledgerCovers } from './ledger.mjs'

export function loadLedger(root, config) {
  const file = path.join(root, config.evidence)
  const missing = {
    path: config.evidence,
    exists: false,
    valid: true,
    errors: [],
    facts: [],
    claims: [],
    testimonials: [],
    matchers: [],
    numbers: new Set(),
  }
  if (!fs.existsSync(file)) return missing
  let data
  try {
    data = JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch (err) {
    return { ...missing, exists: true, valid: false, errors: [`Not valid JSON: ${err.message}`] }
  }
  return buildLedger(data, config.evidence)
}
