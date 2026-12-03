// The Model Context Protocol server. "fiai mcp" speaks JSON-RPC 2.0 over
// standard input and output, so an agent can call the scanner as a tool
// inside its session instead of running a shell command.

import fs from 'node:fs'
import path from 'node:path'
import { renderRule } from './build.mjs'
import { applyFixes, fixKey } from './core/fix.mjs'
import { explainCheck, findCheck, listChecks, listRules } from './core/explain.mjs'
import { checkVerdict, renderVerdict } from './core/verdict.mjs'
import { NAME, VERSION } from './meta.mjs'
import { render } from './report/index.mjs'
import { ruleById } from './rules/index.mjs'
import { runScan } from './scanner.mjs'

export const PROTOCOL = '2025-06-18'
const SUPPORTED = ['2025-06-18', '2025-03-26', '2024-11-05']

const INSTRUCTIONS =
  'fiai checks an interface, copy, and code against its rules. Call fiai_scan on the files you changed before you hand work over, fiai_explain when a finding is unclear, and fiai_verdict on your report before you send it.'

export const TOOLS = [
  {
    name: 'fiai_scan',
    description:
      'Scan files for slop and rule violations. Returns the findings with file, line, check, and rule, and whether the gate passes. Use it on the files you changed before handing work over.',
    inputSchema: {
      type: 'object',
      properties: {
        paths: { type: 'array', items: { type: 'string' }, description: 'Files or folders to scan, relative to the project root. Empty scans the whole project.' },
        severity: { enum: ['info', 'warning', 'error'], description: 'Lowest severity to report. Default: info.' },
        format: { enum: ['text', 'json', 'markdown'], description: 'Output format. Default: text.' },
        changed: { type: 'boolean', description: 'Scan the files changed since the last commit instead of the given paths.' },
        staged: { type: 'boolean', description: 'Scan the files staged for commit.' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'fiai_checks',
    description: 'List the machine checks with their severity, rule, and what they catch.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'fiai_explain',
    description: 'Explain one machine check: what it catches, how to fix it, and the rule it proves.',
    inputSchema: {
      type: 'object',
      properties: { check: { type: 'string', description: 'Check id, such as a11y/contrast.' } },
      required: ['check'],
      additionalProperties: false,
    },
  },
  {
    name: 'fiai_rules',
    description: 'List the 40 rules, or explain one rule with its tier, why it exists, and what fails and passes.',
    inputSchema: {
      type: 'object',
      properties: { rule: { type: 'string', description: 'Rule id, such as F-02. Omit it for the list.' } },
      additionalProperties: false,
    },
  },
  {
    name: 'fiai_fix',
    description:
      'Apply the mechanical fixes. Nothing is written unless apply is true; without it the result says what would change.',
    inputSchema: {
      type: 'object',
      properties: {
        paths: { type: 'array', items: { type: 'string' }, description: 'Files or folders to fix, relative to the project root. Empty means the whole project.' },
        apply: { type: 'boolean', description: 'Write the changes. Default: false.' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'fiai_verdict',
    description: 'Check a verdict report against the hand-over rules. Returns the errors and warnings in the report.',
    inputSchema: {
      type: 'object',
      properties: { report: { type: 'string', description: 'The full text of the verdict report.' } },
      required: ['report'],
      additionalProperties: false,
    },
  },
]

function expectString(value, name) {
  if (typeof value !== 'string' || value === '') throw new Error(`"${name}" must be a non-empty string.`)
  return value
}

function expectStrings(value, name) {
  if (value === undefined) return []
  if (!Array.isArray(value) || value.some((v) => typeof v !== 'string')) {
    throw new Error(`"${name}" must be an array of strings.`)
  }
  return value
}

function expectEnum(value, name, allowed, fallback) {
  if (value === undefined) return fallback
  if (!allowed.includes(value)) throw new Error(`"${name}" must be one of: ${allowed.join(', ')}.`)
  return value
}

function expectBoolean(value, name, fallback) {
  if (value === undefined) return fallback
  if (typeof value !== 'boolean') throw new Error(`"${name}" must be true or false.`)
  return value
}

// Paths are relative to the project root and stay inside it.
function safePaths(root, paths) {
  for (const p of paths) {
    const abs = path.resolve(root, p)
    if (abs !== root && !abs.startsWith(root + path.sep)) {
      throw new Error(`"${p}" is outside the project root.`)
    }
  }
  return paths
}

export async function callTool(name, args = {}, { root }) {
  switch (name) {
    case 'fiai_scan': {
      const paths = safePaths(root, expectStrings(args.paths, 'paths'))
      const minSeverity = expectEnum(args.severity, 'severity', ['info', 'warning', 'error'], 'info')
      const format = expectEnum(args.format, 'format', ['text', 'json', 'markdown'], 'text')
      const changed = expectBoolean(args.changed, 'changed', false)
      const staged = expectBoolean(args.staged, 'staged', false)
      const result = await runScan({ root, paths, minSeverity, changed: changed || staged, staged, useBaseline: true })
      return render(result, format)
    }
    case 'fiai_checks':
      return listChecks()
    case 'fiai_explain': {
      const query = expectString(args.check, 'check')
      const { check, matches } = findCheck(query)
      if (!check) {
        throw new Error(
          matches.length > 1
            ? `"${query}" matches several checks: ${matches.map((c) => c.id).join(', ')}.`
            : `Unknown check "${query}". Use fiai_checks for the list.`,
        )
      }
      return explainCheck(check)
    }
    case 'fiai_rules': {
      if (args.rule === undefined) return listRules()
      const id = expectString(args.rule, 'rule').toUpperCase()
      const rule = ruleById(id)
      if (!rule) throw new Error(`Unknown rule "${id}". Use fiai_rules for the list.`)
      return renderRule(rule, { full: true }) + '\n'
    }
    case 'fiai_fix': {
      const paths = safePaths(root, expectStrings(args.paths, 'paths'))
      const apply = expectBoolean(args.apply, 'apply', false)
      const result = await runScan({ root, paths, minSeverity: 'info', useBaseline: true })
      const byFile = new Map()
      for (const finding of result.findings) {
        if (!finding.fix) continue
        if (!byFile.has(finding.file)) byFile.set(finding.file, new Map())
        byFile.get(finding.file).set(fixKey(finding.fix), finding.fix)
      }
      const lines = []
      const review = []
      let total = 0
      for (const [rel, fixes] of byFile) {
        const abs = path.join(root, rel)
        const source = fs.readFileSync(abs, 'utf8')
        const { text, applied } = applyFixes(source, [...fixes.values()])
        if (applied === 0) continue
        if (apply) fs.writeFileSync(abs, text)
        total += applied
        lines.push(`${apply ? 'fixed' : 'would fix'} ${rel}: ${applied} change(s)`)
        for (const fix of fixes.values()) if (fix.review) review.push(`  ${rel}:${fix.line + 1}  ${fix.review}`)
      }
      if (total === 0) return 'Nothing to fix.\n'
      let text = `${lines.join('\n')}\n\n${total} change(s) ${apply ? 'applied' : 'ready'}. Read the diff before you commit.\n`
      if (review.length) text += `\n${review.length} change(s) need a decision:\n${review.join('\n')}\n`
      return text
    }
    case 'fiai_verdict':
      return renderVerdict(checkVerdict(expectString(args.report, 'report')))
    default:
      throw new Error(`Unknown tool "${name}".`)
  }
}

const ok = (id, result) => ({ jsonrpc: '2.0', id, result })
const fail = (id, code, message) => ({ jsonrpc: '2.0', id, error: { code, message } })

// Handles one JSON-RPC message. Returns the response, or null for a
// notification, which has no response.
export async function handleMessage(message, ctx) {
  if (!message || typeof message !== 'object' || Array.isArray(message) || message.jsonrpc !== '2.0') {
    return fail(null, -32600, 'Invalid Request')
  }
  const { id, method, params } = message
  const isRequest = id !== undefined && id !== null
  if (typeof method !== 'string') return isRequest ? fail(id, -32600, 'Invalid Request: no method') : null
  if (!isRequest) return null
  try {
    switch (method) {
      case 'initialize': {
        const asked = params && typeof params.protocolVersion === 'string' ? params.protocolVersion : PROTOCOL
        return ok(id, {
          protocolVersion: SUPPORTED.includes(asked) ? asked : PROTOCOL,
          capabilities: { tools: {} },
          serverInfo: { name: NAME, version: VERSION },
          instructions: INSTRUCTIONS,
        })
      }
      case 'ping':
        return ok(id, {})
      case 'tools/list':
        return ok(id, { tools: TOOLS })
      case 'tools/call': {
        const name = params && params.name
        if (typeof name !== 'string' || !TOOLS.some((t) => t.name === name)) {
          return fail(id, -32602, `Unknown tool: ${String(name)}`)
        }
        const args = params && params.arguments && typeof params.arguments === 'object' ? params.arguments : {}
        try {
          return ok(id, { content: [{ type: 'text', text: await callTool(name, args, ctx) }], isError: false })
        } catch (err) {
          // A tool that fails is a result with isError, so the model can see
          // what went wrong and try something else.
          return ok(id, { content: [{ type: 'text', text: `Error: ${err.message}` }], isError: true })
        }
      }
      default:
        return fail(id, -32601, `Method not found: ${method}`)
    }
  } catch (err) {
    return fail(id, -32603, `Internal error: ${err.message}`)
  }
}
