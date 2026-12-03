// The empty inputs for scanning a string: no ledger, no direction, no
// project. Nothing here touches the file system.

import { EMPTY_LEDGER } from './ledger.mjs'

export { EMPTY_LEDGER }

export function emptyLedger() {
  return { path: 'fiai.evidence.json', exists: false, valid: true, errors: [], facts: [], claims: [], testimonials: [], matchers: [], numbers: new Set() }
}

export function emptyDirection() {
  return { path: 'fiai.direction.md', exists: false, data: {}, palette: new Set(), types: new Set(), language: null, voice: null }
}

export function emptyProject() {
  return {
    cssVars: new Map(),
    palette: new Set(),
    hasPalette: false,
    hasUi: false,
    hasAnimation: false,
    hasReducedMotion: false,
    animationFile: null,
  }
}
