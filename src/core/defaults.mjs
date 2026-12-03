// The pure part of the configuration: the defaults, the profiles, and the
// rule that turns a check into a severity. Nothing here touches the file
// system, so the browser playground can load it too.

export const SEVERITIES = ['off', 'info', 'warning', 'error']
export const GROUPS = ['copy', 'ui', 'a11y', 'resp', 'perf', 'code', 'proof', 'project']

export const PROFILES = {
  product: { groups: GROUPS, description: 'Interfaces, copy, and code.' },
  docs: { groups: ['copy', 'code', 'proof'], description: 'Prose and documentation.' },
  library: { groups: ['code', 'proof'], description: 'Source code with no interface.' },
}

export const DEFAULT_EXCLUDE = [
  '**/node_modules/**',
  '**/.git/**',
  '**/dist/**',
  '**/build/**',
  '**/out/**',
  '**/coverage/**',
  '**/.next/**',
  '**/.nuxt/**',
  '**/.svelte-kit/**',
  '**/.turbo/**',
  '**/.cache/**',
  '**/vendor/**',
  '**/target/**',
  '**/__pycache__/**',
  '**/.venv/**',
  '**/venv/**',
  '**/*.min.*',
  '**/*.map',
  '**/package-lock.json',
  '**/pnpm-lock.yaml',
  '**/yarn.lock',
  '**/.fiai/**',
]

export function defaultConfig() {
  return {
    $schema: './schema/fiai.config.schema.json',
    profile: 'product',
    direction: 'fiai.direction.md',
    evidence: 'fiai.evidence.json',
    include: ['**/*'],
    exclude: [...DEFAULT_EXCLUDE],
    maxFileBytes: 512 * 1024,
    severities: {},
    disable: [],
    lexicon: { extra: [], allow: [], capsAllow: [], packs: [] },
    palette: { allow: [] },
    gate: { failOn: 'error', maxWarnings: null },
    baseline: '.fiai/baseline.json',
    cache: false,
  }
}

// The severity a check runs at, after profile and config are applied.
export function resolveSeverity(check, config) {
  if (!PROFILES[config.profile].groups.includes(check.group)) return 'off'
  let severity = check.severity
  if (config.severities[check.id]) severity = config.severities[check.id]
  if (config.disable.includes(check.id)) severity = 'off'
  return severity
}

export function severityRank(severity) {
  return SEVERITIES.indexOf(severity)
}
