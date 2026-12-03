import { NAME, REPO, VERSION } from '../meta.mjs'
import { CHECKS } from '../checks/index.mjs'

const LEVEL = { error: 'error', warning: 'warning', info: 'note' }

export function renderSarif(result) {
  const rules = CHECKS.map((c) => ({
    id: c.id,
    name: c.id.replace(/[/-]/g, '_'),
    shortDescription: { text: c.summary },
    defaultConfiguration: { level: LEVEL[c.severity] || 'warning' },
    properties: { rule: c.rule, group: c.group },
  }))
  const results = result.findings.map((f) => ({
    ruleId: f.check,
    level: LEVEL[f.severity] || 'warning',
    message: { text: f.message },
    locations: [
      {
        physicalLocation: {
          artifactLocation: { uri: f.file },
          region: {
            startLine: f.line,
            startColumn: f.col,
            ...(f.endCol ? { endColumn: f.endCol } : {}),
          },
        },
      },
    ],
    partialFingerprints: { 'fiai/v1': `${f.check}:${f.file}:${f.line}:${f.excerpt}` },
  }))
  const body = {
    $schema: 'https://json.schemastore.org/sarif-2.1.0.json',
    version: '2.1.0',
    runs: [
      {
        tool: { driver: { name: NAME, version: VERSION, informationUri: REPO, rules } },
        results,
      },
    ],
  }
  return JSON.stringify(body, null, 2) + '\n'
}
