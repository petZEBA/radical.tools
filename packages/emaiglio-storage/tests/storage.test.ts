import { afterEach, describe, expect, it } from 'vitest'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { emaiglioFolderStorage, type EmaiglioFolderStorage } from '../src/index'

// emaiglio-mcp as its tests describe it (Emaiglio's crates/mcp/tests/server.rs):
// one project "p1", the model_file tools with stamps raised on every write,
// paths outside the folder refused, tool failures as results with isError.
const FAKE_SERVER = String.raw`
import { createInterface } from 'node:readline'
const files = new Map()
const stamps = new Map()
let stamp = 0
const ok = (value) => ({ content: [{ type: 'text', text: JSON.stringify(value) }], structuredContent: value })
const fail = (text) => ({ content: [{ type: 'text', text }], isError: true })
function tool(name, a) {
  if (a.projectId !== 'p1') return fail('not found: project ' + a.projectId)
  if ('path' in a && (a.path.startsWith('/') || a.path.split('/').includes('..'))) return fail("forbidden: model file path '" + a.path + "' is not a relative path inside the model folder")
  switch (name) {
    case 'model_file_list': return ok({ files: Object.fromEntries(stamps) })
    case 'model_file_read': return files.has(a.path) ? ok({ content: files.get(a.path) }) : fail("not found: model file '" + a.path + "'")
    case 'model_file_write': files.set(a.path, a.content); stamps.set(a.path, String(++stamp)); return ok({ stamp: String(stamp) })
    case 'model_file_remove': files.delete(a.path); stamps.delete(a.path); return ok({ removed: true })
  }
}
createInterface({ input: process.stdin }).on('line', (line) => {
  const m = JSON.parse(line)
  if (m.id === undefined) return
  const result = m.method === 'initialize' ? { protocolVersion: m.params.protocolVersion, capabilities: { tools: {} } }
    : m.method === 'tools/call' ? tool(m.params.name, m.params.arguments)
    : m.method === 'exit_now' ? process.exit(3)
    : undefined
  process.stdout.write(JSON.stringify(result ? { jsonrpc: '2.0', id: m.id, result } : { jsonrpc: '2.0', id: m.id, error: { code: -32601, message: 'method ' + m.method + ' not found' } }) + '\n')
})
`

const dirs: string[] = []
const open: EmaiglioFolderStorage[] = []
afterEach(async () => {
  await Promise.all(open.splice(0).map((storage) => storage.close()))
  await Promise.all(dirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })))
})

async function fakeServer(): Promise<{ command: string; args: string[] }> {
  const dir = await mkdtemp(join(tmpdir(), 'emaiglio-mcp-'))
  dirs.push(dir)
  const script = join(dir, 'server.mjs')
  await writeFile(script, FAKE_SERVER)
  return { command: process.execPath, args: [script] }
}

describe('emaiglioFolderStorage (Model in an Emaiglio project)', () => {
  it('lists, reads, writes and removes the model files of the project, with stamps that move on every write', async () => {
    const storage = await emaiglioFolderStorage('p1', await fakeServer())
    open.push(storage)
    expect(await storage.list()).toEqual({})
    const first = await storage.write('nodes/a.md', 'one')
    await storage.write('relations.json', '[]')
    const second = await storage.write('nodes/a.md', 'two')
    expect(second).not.toBe(first)
    expect(await storage.list()).toEqual({ 'nodes/a.md': second, 'relations.json': expect.any(String) })
    expect(await storage.read('nodes/a.md')).toBe('two')
    await storage.remove('nodes/a.md')
    expect(Object.keys(await storage.list())).toEqual(['relations.json'])
    await expect(storage.read('nodes/a.md')).rejects.toThrow(/model_file_read: not found: model file 'nodes\/a.md'/)
  })

  it('rejects a refused path with Emaiglio\'s error, and an unknown project when it opens', async () => {
    const server = await fakeServer()
    const storage = await emaiglioFolderStorage('p1', server)
    open.push(storage)
    await expect(storage.write('../escape.md', 'x')).rejects.toThrow(/model_file_write: forbidden: model file path '..\/escape.md'/)
    await expect(emaiglioFolderStorage('nope', server)).rejects.toThrow(/not found: project nope/)
  })

  it('rejects every call once the server is gone, and a server that cannot be started', async () => {
    const storage = await emaiglioFolderStorage('p1', await fakeServer())
    await storage.close()
    await expect(storage.list()).rejects.toThrow(/emaiglio-mcp ended/)
    await expect(emaiglioFolderStorage('p1', { command: join(tmpdir(), 'no-such-emaiglio-mcp') })).rejects.toThrow(/could not be started|ended/)
  })
})
