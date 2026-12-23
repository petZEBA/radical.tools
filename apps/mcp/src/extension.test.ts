import { afterEach, describe, expect, it } from 'vitest'
import { mkdtemp, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { runTool } from '@radical/common/ai/tools'
import { builtInC4Metamodel } from '@radical/common/metamodel'
import { deserializeFromMdFolder } from '@radical/common/formats/mdFolder'
import type { MdFolderStorage } from '@radical/common/formats/mdFolderSync'
import { FolderModel, type McpExtension } from './folderModel'
import { toolAnnotations } from './annotations'

const folders: string[] = []
afterEach(async () => { await Promise.all(folders.splice(0).map((folder) => rm(folder, { recursive: true, force: true }))) })

/** The model's files in memory, as a database would keep them. */
function memoryStorage(): { files: Map<string, string>; storage: MdFolderStorage } {
  const files = new Map<string, string>()
  let stamp = 0
  const stamps = new Map<string, string>()
  return {
    files,
    storage: {
      list: async () => Object.fromEntries(stamps),
      read: async (path) => {
        const text = files.get(path)
        if (text === undefined) throw new Error(`no file ${path}`)
        return text
      },
      write: async (path, content) => {
        files.set(path, content)
        stamps.set(path, String(++stamp))
        return String(stamp)
      },
      remove: async (path) => {
        files.delete(path)
        stamps.delete(path)
      },
    },
  }
}

describe('MCP server extension (Server with an extension)', () => {
  it('keeps the model in the storage, starts it with the preset and runs the tools of the extension', async () => {
    const folder = await mkdtemp(join(tmpdir(), 'radical-ext-'))
    folders.push(folder)
    const { files, storage } = memoryStorage()
    const extension: McpExtension = {
      storage: () => storage,
      presets: { plain: () => ({ ...builtInC4Metamodel(), id: 'plain', name: 'Plain' }) },
      tools: [
        {
          def: { name: 'count_nodes', description: 'Counts the nodes.', inputSchema: { type: 'object', properties: {} } },
          readOnly: true,
          run: (_input, ctx) => ({ ok: true, resultText: `${Object.keys(ctx.diagram.getNodes()).length} nodes` }),
        },
        {
          def: { name: 'add_system', description: 'Adds a system.', inputSchema: { type: 'object', properties: { label: { type: 'string' } } } },
          run: (input, ctx) => runTool('add_node', { tempId: 's', type: 'system', label: (input as { label: string }).label }, ctx),
        },
      ],
    }

    const model = await FolderModel.open(folder, { metamodel: 'plain', extension })
    // A new model in the storage, with the preset's metamodel; nothing of it on disk.
    expect(deserializeFromMdFolder(Object.fromEntries(files)).data.metamodel?.id).toBe('plain')
    expect((await readdir(folder)).filter((name) => !name.startsWith('.'))).toEqual([])

    // The extension's tools are listed with the server's, read-only ones hinted so.
    const names = model.tools.map((tool) => tool.name)
    expect(names).toContain('add_node')
    expect(names).toEqual(expect.arrayContaining(['count_nodes', 'add_system']))
    expect(toolAnnotations('count_nodes', model.isReadOnly('count_nodes')).readOnlyHint).toBe(true)
    expect(model.isReadOnly('add_system')).toBe(false)

    // Its write goes through the server's write path into the storage, as add_node's does.
    expect((await model.call('add_system', { label: 'Emaiglio' })).ok).toBe(true)
    expect((await model.call('add_node', { tempId: 'b', type: 'system', label: 'Outlook' })).ok).toBe(true)
    const labels = deserializeFromMdFolder(Object.fromEntries(files)).data.nodes.map((node) => node.label).sort()
    expect(labels).toEqual(['Emaiglio', 'Outlook'])
    expect((await model.call('count_nodes', {})).text).toContain('2 nodes')
    expect((await readdir(folder)).filter((name) => !name.startsWith('.'))).toEqual([])
    await model.close()
  })

  it('refuses an extension tool named as one of the server\'s, and a preset it does not know', async () => {
    const folder = await mkdtemp(join(tmpdir(), 'radical-ext-'))
    folders.push(folder)
    const { storage } = memoryStorage()
    const clash: McpExtension = {
      storage: () => storage,
      tools: [{ def: { name: 'add_node', description: '', inputSchema: { type: 'object' } }, run: () => ({ ok: true, resultText: '' }) }],
    }
    await expect(FolderModel.open(folder, { extension: clash })).rejects.toThrow(/add_node/)
    await expect(FolderModel.open(folder, { metamodel: 'none', extension: { storage: () => memoryStorage().storage } })).rejects.toThrow(/Unknown metamodel none/)
  })
})
