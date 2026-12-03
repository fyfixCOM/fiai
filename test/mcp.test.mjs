import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import path from 'node:path'
import test from 'node:test'
import { packageRoot } from '../src/build.mjs'
import { PROTOCOL, TOOLS, callTool, handleMessage } from '../src/mcp.mjs'
import { read, tmpDir, write } from './helpers.mjs'

const PAGE = '<!doctype html>\n<html lang="en">\n<body>\n  <h1>Fast — simple</h1>\n  <img src="a.png" />\n</body>\n</html>\n'

function project() {
  const root = tmpDir()
  write(root, 'index.html', PAGE)
  return { root, ctx: { root } }
}

const ask = (method, params, id = 1) => handleMessage({ jsonrpc: '2.0', id, method, params }, { root: process.cwd() })

test('the handshake answers with a protocol version the client asked for', async () => {
  const own = await ask('initialize', { protocolVersion: PROTOCOL })
  assert.equal(own.result.protocolVersion, PROTOCOL)
  assert.deepEqual(own.result.capabilities, { tools: {} })
  assert.equal(own.result.serverInfo.name, 'fiai')
  const older = await ask('initialize', { protocolVersion: '2024-11-05' })
  assert.equal(older.result.protocolVersion, '2024-11-05')
  const unknown = await ask('initialize', { protocolVersion: '1999-01-01' })
  assert.equal(unknown.result.protocolVersion, PROTOCOL)
  assert.deepEqual((await ask('ping')).result, {})
})

test('a notification gets no answer, and a bad message is an error', async () => {
  assert.equal(await handleMessage({ jsonrpc: '2.0', method: 'notifications/initialized' }, { root: '.' }), null)
  assert.equal((await handleMessage({ id: 1, method: 'ping' }, { root: '.' })).error.code, -32600)
  assert.equal((await handleMessage('ping', { root: '.' })).error.code, -32600)
  assert.equal((await ask('nope')).error.code, -32601)
  assert.equal((await ask('tools/call', { name: 'nope' })).error.code, -32602)
  assert.equal((await ask('tools/call', { name: 'fiai_scan', arguments: { severity: 'loud' } })).result.isError, true)
})

test('the tool list is well formed', async () => {
  const { tools } = (await ask('tools/list')).result
  assert.deepEqual(tools.map((t) => t.name), TOOLS.map((t) => t.name))
  assert.deepEqual(tools.map((t) => t.name), ['fiai_scan', 'fiai_checks', 'fiai_explain', 'fiai_rules', 'fiai_fix', 'fiai_verdict'])
  for (const tool of tools) {
    assert.ok(tool.description.length > 20, tool.name)
    assert.equal(tool.inputSchema.type, 'object')
    assert.equal(tool.inputSchema.additionalProperties, false)
  }
})

test('the tools scan, explain, list, check a verdict, and fix on request', async () => {
  const { root, ctx } = project()
  const scan = await callTool('fiai_scan', { format: 'json' }, ctx)
  const parsed = JSON.parse(scan)
  assert.deepEqual(parsed.files, ['index.html'])
  assert.ok(parsed.findings.some((f) => f.check === 'copy/em-dash'))
  assert.match(await callTool('fiai_scan', { severity: 'error', paths: ['index.html'] }, ctx), /2 error\(s\)/)
  assert.match(await callTool('fiai_checks', {}, ctx), /56 machine checks/)
  assert.match(await callTool('fiai_explain', { check: 'img-no-alt' }, ctx), /^a11y\/img-no-alt/)
  assert.match(await callTool('fiai_rules', {}, ctx), /40 rules/)
  assert.match(await callTool('fiai_rules', { rule: 'f-02' }, ctx), /Every number has a source/)
  assert.match(await callTool('fiai_verdict', { report: 'fiai verdict: PASS' }, ctx), /not valid/)

  const dry = await callTool('fiai_fix', {}, ctx)
  assert.match(dry, /would fix index\.html: 2 change\(s\)/)
  assert.match(dry, /need a decision/)
  assert.equal(read(root, 'index.html'), PAGE)
  const applied = await callTool('fiai_fix', { apply: true }, ctx)
  assert.match(applied, /fixed index\.html/)
  assert.match(read(root, 'index.html'), /Fast, simple/)
  assert.match(read(root, 'index.html'), /<img alt=""/)
  assert.equal(await callTool('fiai_fix', {}, ctx), 'Nothing to fix.\n')
})

test('a tool refuses what it cannot do', async () => {
  const { ctx } = project()
  await assert.rejects(() => callTool('fiai_scan', { paths: ['../..'] }, ctx), /outside the project root/)
  await assert.rejects(() => callTool('fiai_scan', { paths: [7] }, ctx), /array of strings/)
  await assert.rejects(() => callTool('fiai_scan', { format: 'sarif' }, ctx), /must be one of/)
  await assert.rejects(() => callTool('fiai_explain', {}, ctx), /non-empty string/)
  await assert.rejects(() => callTool('fiai_explain', { check: 'nope' }, ctx), /Unknown check/)
  await assert.rejects(() => callTool('fiai_rules', { rule: 'Z-99' }, ctx), /Unknown rule/)
  await assert.rejects(() => callTool('fiai_fix', { apply: 'yes' }, ctx), /true or false/)
  await assert.rejects(() => callTool('nope', {}, ctx), /Unknown tool/)
})

test('the mcp command answers over standard input and output', async () => {
  const { root } = project()
  const bin = path.join(packageRoot(), 'bin', 'fiai.mjs')
  const child = spawn(process.execPath, [bin, 'mcp', '--root', root], { stdio: ['pipe', 'pipe', 'pipe'] })
  let stdout = ''
  let stderr = ''
  child.stdout.setEncoding('utf8')
  child.stderr.setEncoding('utf8')
  child.stdout.on('data', (chunk) => {
    stdout += chunk
  })
  child.stderr.on('data', (chunk) => {
    stderr += chunk
  })
  child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2024-11-05' } }) + '\n')
  child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n')
  child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'fiai_scan', arguments: { severity: 'error', format: 'markdown' } } }) + '\n')
  child.stdin.write('not json\n')
  child.stdin.end()
  const code = await new Promise((resolve) => child.on('close', resolve))
  assert.equal(code, 0)
  assert.equal(stderr, '')
  const messages = stdout.trim().split('\n').map((line) => JSON.parse(line))
  assert.deepEqual(messages.map((m) => m.id), [1, 2, null])
  assert.equal(messages[0].result.protocolVersion, '2024-11-05')
  assert.match(messages[1].result.content[0].text, /2 error\(s\)/)
  assert.equal(messages[2].error.code, -32700)
})
