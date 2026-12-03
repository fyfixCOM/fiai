#!/usr/bin/env node
import { run } from '../src/cli.mjs'
import { err } from '../src/term.mjs'

// A reader that goes away ("fiai rules | head") is a normal way to stop
// reading, not a crash. Exit quietly when the pipe closes.
for (const stream of [process.stdout, process.stderr]) {
  stream.on('error', (error) => {
    if (error.code === 'EPIPE') process.exit(0)
    err(`${error.stack || error}\n`)
    process.exit(2)
  })
}

run(process.argv.slice(2)).then(
  (code) => {
    process.exitCode = code
  },
  (error) => {
    err(`${error?.stack || error}\n`)
    process.exitCode = 2
  },
)
