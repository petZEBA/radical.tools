#!/usr/bin/env node
import { runEmaiglioServer } from './emaiglio'

runEmaiglioServer(process.argv.slice(2)).catch((error: unknown) => {
  process.stderr.write(`radical-mcp-emaiglio: ${(error as Error).message}\n`)
  process.exitCode = 1
})
