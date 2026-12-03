import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { globToRegExp } from './glob.mjs'
import { CHECKS } from '../checks/index.mjs'
import { DEFAULT_EXCLUDE, PROFILES, SEVERITIES, defaultConfig } from './defaults.mjs'

export { GROUPS, PROFILES, SEVERITIES, defaultConfig, resolveSeverity, severityRank } from './defaults.mjs'

export const CONFIG_NAMES = ['fiai.config.mjs', 'fiai.config.json']

// The lists a word pack may carry. They are the keys of en.json, plus the
// all-caps allow list.
export const PACK_KEYS = new Set(['strong', 'soft', 'cta', 'vague', 'chatbot', 'claims', 'names', 'caps'])

export function findConfig(root) {
  for (const name of CONFIG_NAMES) {
    const p = path.join(root, name)
    if (fs.existsSync(p)) return p
  }
  return null
}

export async function loadConfig(root) {
  const configPath = findConfig(root)
  const warnings = []
  let user = {}
  if (configPath) {
    try {
      if (configPath.endsWith('.mjs')) {
        const mod = await import(pathToFileURL(configPath).href + `?t=${Date.now()}`)
        user = mod.default ?? {}
      } else {
        user = JSON.parse(fs.readFileSync(configPath, 'utf8'))
      }
    } catch (err) {
      warnings.push(`Could not read ${path.basename(configPath)}: ${err.message}`)
    }
  }
  const config = mergeConfig(defaultConfig(), user)
  validate(config, warnings, Boolean(configPath))
  loadPacks(config, path.dirname(configPath || root), warnings)
  config._includeRe = config.include.map(globToRegExp)
  config._excludeRe = config.exclude.map(globToRegExp)
  return { config, path: configPath, warnings }
}

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

function mergeConfig(base, user) {
  const out = { ...base }
  for (const [key, value] of Object.entries(user)) {
    if (isPlainObject(value) && isPlainObject(base[key])) out[key] = { ...base[key], ...value }
    else out[key] = value
  }
  return out
}

// Reads the word packs named in lexicon.packs. Each path is relative to the
// config file. A pack that is missing or malformed is a warning, never a
// failed scan.
function loadPacks(config, baseDir, warnings) {
  const packs = []
  const list = config.lexicon.packs
  if (!Array.isArray(list)) {
    warnings.push('fiai.config: lexicon.packs must be an array of file paths, ignoring it.')
    config.lexicon.packs = []
  } else {
    for (const entry of list) {
      if (typeof entry !== 'string' || entry.trim() === '') {
        warnings.push('fiai.config: lexicon.packs must contain file paths as strings, ignoring one entry.')
        continue
      }
      const file = path.resolve(baseDir, entry)
      let data
      try {
        data = JSON.parse(fs.readFileSync(file, 'utf8'))
      } catch (err) {
        const why = err.code === 'ENOENT' ? 'file not found' : err.message
        warnings.push(`fiai.config: lexicon pack "${entry}" was not loaded: ${why}.`)
        continue
      }
      if (!isPlainObject(data)) {
        warnings.push(`fiai.config: lexicon pack "${entry}" must be a JSON object, ignoring it.`)
        continue
      }
      const clean = {}
      for (const [key, value] of Object.entries(data)) {
        if (!PACK_KEYS.has(key)) {
          warnings.push(`fiai.config: lexicon pack "${entry}" has unknown key "${key}".`)
        } else if (!Array.isArray(value) || value.some((v) => typeof v !== 'string')) {
          warnings.push(`fiai.config: lexicon pack "${entry}": "${key}" must be an array of strings.`)
        } else {
          clean[key] = value
        }
      }
      packs.push({ path: entry, data: clean })
    }
  }
  config.lexicon._packs = packs
}

function validate(config, warnings, hasFile) {
  const where = hasFile ? 'fiai.config' : 'default config'
  if (!PROFILES[config.profile]) {
    warnings.push(`${where}: unknown profile "${config.profile}", using "product".`)
    config.profile = 'product'
  }
  if (!Array.isArray(config.include) || config.include.length === 0) config.include = ['**/*']
  if (!Array.isArray(config.exclude)) config.exclude = [...DEFAULT_EXCLUDE]
  // "off" is not a severity a finding can have, so it cannot be a threshold.
  if (!['info', 'warning', 'error'].includes(config.gate.failOn)) {
    warnings.push(`${where}: gate.failOn must be "info", "warning", or "error", using "error".`)
    config.gate.failOn = 'error'
  }
  if (typeof config.cache !== 'boolean') {
    warnings.push(`${where}: cache must be true or false, using false.`)
    config.cache = false
  }
  const known = new Set(CHECKS.map((c) => c.id))
  for (const id of Object.keys(config.severities)) {
    if (!known.has(id)) warnings.push(`${where}: severities has unknown check "${id}".`)
    else if (!SEVERITIES.includes(config.severities[id])) {
      warnings.push(`${where}: severity for "${id}" must be one of ${SEVERITIES.join(', ')}.`)
      delete config.severities[id]
    }
  }
  for (const id of config.disable) if (!known.has(id)) warnings.push(`${where}: disable has unknown check "${id}".`)
  for (const key of Object.keys(config)) {
    if (key.startsWith('$') || key.startsWith('_')) continue
    if (!(key in defaultConfig())) warnings.push(`${where}: unknown key "${key}".`)
  }
}
