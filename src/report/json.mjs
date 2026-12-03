import { NAME, VERSION } from '../meta.mjs'

export function renderJson(result) {
  const body = {
    tool: NAME,
    version: VERSION,
    files: result.files,
    counts: result.counts,
    gate: result.gate,
    suppressed: result.suppressed,
    base: result.base,
    cache: result.cache,
    warnings: result.warnings,
    findings: result.findings.map((f) => ({
      check: f.check,
      rule: f.rule,
      group: f.group,
      severity: f.severity,
      message: f.message,
      file: f.file,
      line: f.line,
      column: f.col,
      excerpt: f.excerpt,
      hint: f.hint,
      fixable: Boolean(f.fix),
    })),
  }
  return JSON.stringify(body, null, 2) + '\n'
}
