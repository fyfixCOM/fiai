import path from 'node:path'
import readline from 'node:readline'
import { handleMessage } from '../mcp.mjs'

export async function run({ flags, cwd }) {
  const ctx = { root: path.resolve(cwd, flags.root || '.') }
  const input = readline.createInterface({ input: process.stdin, terminal: false })
  const write = (message) => process.stdout.write(JSON.stringify(message) + '\n')
  // One message at a time, so that the answers go out in the order the
  // requests came in.
  let queue = Promise.resolve()
  input.on('line', (line) => {
    const text = line.trim()
    if (!text) return
    queue = queue.then(async () => {
      let message
      try {
        message = JSON.parse(text)
      } catch {
        write({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } })
        return
      }
      const response = await handleMessage(message, ctx)
      if (response) write(response)
    })
  })
  await new Promise((resolve) => input.on('close', resolve))
  await queue
  return 0
}
