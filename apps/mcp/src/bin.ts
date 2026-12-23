#!/usr/bin/env node
import { runServer } from './index'

runServer(process.argv.slice(2)).catch((error: unknown) => {
  process.stderr.write(`radical-mcp: ${(error as Error).message}\n`)
  process.exitCode = 1
})
