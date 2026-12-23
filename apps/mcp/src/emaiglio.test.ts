import { afterEach, describe, expect, it } from 'vitest'
import { mkdtemp, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { deserializeFromMdFolder } from '@radical/common/formats/mdFolder'
import type { EmaiglioFolderStorage } from '@radical/emaiglio-storage'
import { FolderModel } from './folderModel'
import { emaiglioExtension, splitArgs } from './emaiglio'

const folders: string[] = []
afterEach(async () => { await Promise.all(folders.splice(0).map((folder) => rm(folder, { recursive: true, force: true }))) })

/** Emaiglio's server as the extension sees it: model files in memory, and its get_plan and create_issue. */
function fakeEmaiglio() {
  const files = new Map<string, string>()
  const stamps = new Map<string, string>()
  const calls: Array<{ name: string; args: Record<string, unknown> }> = []
  let stamp = 0
  const storage: EmaiglioFolderStorage = {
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
    call: async <T>(name: string, args: Record<string, unknown>): Promise<T> => {
      calls.push({ name, args })
      if (name === 'get_plan') {
        return {
          project: { name: 'Payments' },
          milestones: [{ id: 'm1', name: 'Go-live', dueDate: '2027-03-01' }],
          epics: [{ id: 'e1', name: 'Gateway', milestoneId: 'm1' }],
          issues: [{ id: 't1', key: 'PAY-1', title: 'Sandbox account', status: 'todo', epicId: 'e1', blockedBy: ['t0'] }],
        } as T
      }
      if (name === 'create_issue') return { issue: { id: 't2', key: 'PAY-2', title: args.title } } as T
      throw new Error(`project ${String(args.projectId)} not found`)
    },
    close: async () => {},
  }
  return { files, calls, storage }
}

describe('MCP server for an Emaiglio project (Agent on an Emaiglio project)', () => {
  it('keeps the model in the project, reads its plan and files a task for an element', async () => {
    const folder = await mkdtemp(join(tmpdir(), 'radical-emaiglio-'))
    folders.push(folder)
    const { files, calls, storage } = fakeEmaiglio()
    const model = await FolderModel.open(folder, { metamodel: 'emaiglio', extension: emaiglioExtension('p1', storage) })

    // A new model in the project, with the emaiglio metamodel.
    expect(deserializeFromMdFolder(Object.fromEntries(files)).data.metamodel?.id).toBe('emaiglio')

    const plan = await model.call('emaiglio_plan', {})
    expect(plan.ok).toBe(true)
    expect(plan.text).toContain('milestone m1: Go-live (due 2027-03-01)')
    expect(plan.text).toContain('task t1 PAY-1 [todo]: Sandbox account (epic e1) blocked by t0')
    expect(calls[0]).toEqual({ name: 'get_plan', args: { projectId: 'p1' } })

    expect((await model.call('add_node', { tempId: 'g', type: 'system', label: 'Gateway' })).ok).toBe(true)
    const gateway = deserializeFromMdFolder(Object.fromEntries(files)).data.nodes.find((n) => n.label === 'Gateway')!
    const written = new Map(files)
    const task = await model.call('emaiglio_task_for_element', { nodeId: gateway.id, epicId: 'e1' })
    expect(task.ok).toBe(true)
    expect(task.text).toContain('Created task t2 PAY-2: Implement Gateway')
    expect(calls.at(-1)).toEqual({
      name: 'create_issue',
      args: { projectId: 'p1', title: 'Implement Gateway', description: `Architecture element: Gateway (system, ${gateway.id})`, epicId: 'e1' },
    })
    // The task is Emaiglio's: the model is not written again, and clients see the tool as a write.
    expect(files).toEqual(written)
    expect(model.isReadOnly('emaiglio_task_for_element')).toBe(false)
    expect(model.isReadOnly('emaiglio_plan')).toBe(true)

    const missing = await model.call('emaiglio_task_for_element', { nodeId: 'nope' })
    expect(missing).toMatchObject({ ok: false })
    expect(missing.text).toContain('No element nope')
    // The run state's folder holds no model file.
    expect((await readdir(folder)).filter((name) => !name.startsWith('.'))).toEqual([])
    await model.close()
  })

  it('takes its own flags off the command line, inline or not, and refuses one without a value', () => {
    expect(splitArgs(['--emaiglio-project', 'p1', '--folder', 'x', '--emaiglio-db=C:/a b.db'])).toEqual({
      emaiglio: { '--emaiglio-project': 'p1', '--emaiglio-db': 'C:/a b.db' },
      rest: ['--folder', 'x'],
    })
    expect(() => splitArgs(['--emaiglio-project', '--folder', 'x'])).toThrow(/Usage/)
    expect(() => splitArgs(['--emaiglio-mcp'])).toThrow(/Usage/)
  })
})
