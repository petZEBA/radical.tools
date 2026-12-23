// The MCP server for an Emaiglio project (the petZEBA fork): the model in the
// project, kept by Emaiglio's MCP server (@radical/emaiglio-storage), a new
// one started with the emaiglio metamodel, and tools that reach the
// project's plan. emaiglioBin.ts runs it, built as dist/emaiglio.js (bin
// radical-mcp-emaiglio).

import { mkdir } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { builtInGovernanceMetamodel } from '@radical/common/metamodel'
import { emaiglioFolderStorage, type EmaiglioFolderStorage } from '@radical/emaiglio-storage'
import { runServer, type ExtensionTool, type McpExtension } from './index'

const USAGE = `Usage: radical-mcp-emaiglio --emaiglio-project <id> [--emaiglio-mcp <binary>] [--emaiglio-db <file>] [radical-mcp options]
  --emaiglio-project  the Emaiglio project whose model this is (list_projects of emaiglio-mcp gives the ids)
  --emaiglio-mcp      Emaiglio's MCP server; else EMAIGLIO_MCP, else emaiglio-mcp on the PATH
  --emaiglio-db       the database it opens (its --db); else the installed app's
The run state is in ~/.radical-emaiglio/<project id> unless --folder names a folder.`

const EMAIGLIO_FLAGS = ['--emaiglio-project', '--emaiglio-mcp', '--emaiglio-db'] as const
type EmaiglioFlag = (typeof EMAIGLIO_FLAGS)[number]

/** The Emaiglio flags, and the arguments left for radical-mcp. */
export function splitArgs(args: readonly string[]): { emaiglio: Partial<Record<EmaiglioFlag, string>>; rest: string[] } {
  const emaiglio: Partial<Record<EmaiglioFlag, string>> = {}
  const rest: string[] = []
  for (let i = 0; i < args.length; i++) {
    const [flag, inline] = args[i].split(/=(.*)/s, 2)
    if (!(EMAIGLIO_FLAGS as readonly string[]).includes(flag)) {
      rest.push(args[i])
      continue
    }
    const value = inline ?? args[++i]
    if (!value || value.startsWith('--')) throw new Error(USAGE)
    emaiglio[flag as EmaiglioFlag] = value
  }
  return { emaiglio, rest }
}

/** Radical's governance metamodel under Emaiglio's name. */
const emaiglioMetamodel = () => ({ ...builtInGovernanceMetamodel(), id: 'emaiglio', name: 'Emaiglio' })

interface Plan {
  project: { name: string }
  milestones: Array<{ id: string; name: string; dueDate?: string | null }>
  epics: Array<{ id: string; name: string; milestoneId?: string | null }>
  issues: Array<{ id: string; key?: string; title: string; status: string; epicId?: string | null; blockedBy?: string[] }>
}

const objectSchema = (properties: Record<string, unknown>, required: string[] = []) =>
  ({ type: 'object', properties, required, additionalProperties: false })

/** The tools that reach the project in Emaiglio. Neither writes the model;
 *  emaiglio_task_for_element writes to Emaiglio, so clients see it as a write. */
export function emaiglioTools(projectId: string, emaiglio: Pick<EmaiglioFolderStorage, 'call'>): ExtensionTool[] {
  const failed = (error: unknown) => ({ ok: false, resultText: (error as Error).message })
  return [
    {
      def: {
        name: 'emaiglio_plan',
        description: 'The plan of the Emaiglio project this model belongs to: its milestones, epics and tasks (id, key, title, status, the epic and the tasks blocking it).',
        inputSchema: objectSchema({}),
      },
      readOnly: true,
      run: async () => {
        try {
          const plan = await emaiglio.call<Plan>('get_plan', { projectId })
          const lines = [
            `Project ${plan.project.name}`,
            ...plan.milestones.map((m) => `milestone ${m.id}: ${m.name}${m.dueDate ? ` (due ${m.dueDate})` : ''}`),
            ...plan.epics.map((e) => `epic ${e.id}: ${e.name}${e.milestoneId ? ` (milestone ${e.milestoneId})` : ''}`),
            ...plan.issues.map((t) => `task ${t.id}${t.key ? ` ${t.key}` : ''} [${t.status}]: ${t.title}${t.epicId ? ` (epic ${t.epicId})` : ''}${t.blockedBy?.length ? ` blocked by ${t.blockedBy.join(', ')}` : ''}`),
          ]
          return { ok: true, resultText: lines.join('\n') }
        } catch (error) {
          return failed(error)
        }
      },
    },
    {
      def: {
        name: 'emaiglio_task_for_element',
        description: 'Creates a task in the Emaiglio project for an element of the model (to build, change or check it); its description names the element. Returns the task.',
        inputSchema: objectSchema({
          nodeId: { type: 'string', description: 'the element' },
          title: { type: 'string', description: 'the task; "Implement <label>" without one' },
          description: { type: 'string', description: 'more about the task, before the element it names' },
          epicId: { type: 'string', description: 'an epic of the project (emaiglio_plan lists them)' },
        }, ['nodeId']),
      },
      run: async (input, ctx) => {
        const { nodeId, title, description, epicId } = input as { nodeId: string; title?: string; description?: string; epicId?: string }
        const node = ctx.diagram.getNodes()[nodeId]
        if (!node) return { ok: false, resultText: `No element ${nodeId} in the model.` }
        const element = `Architecture element: ${node.label} (${node.type}, ${node.id})`
        try {
          const { issue } = await emaiglio.call<{ issue: { id: string; key?: string; title: string } }>('create_issue', {
            projectId,
            title: title ?? `Implement ${node.label}`,
            description: description ? `${description}\n\n${element}` : element,
            ...(epicId ? { epicId } : {}),
          })
          // The model is unchanged: nothing to write back.
          return { ok: true, readOnly: true, resultText: `Created task ${issue.id}${issue.key ? ` ${issue.key}` : ''}: ${issue.title}` }
        } catch (error) {
          return failed(error)
        }
      },
    },
  ]
}

/** The extension for project `projectId` over `storage`. */
export function emaiglioExtension(projectId: string, storage: EmaiglioFolderStorage): McpExtension {
  return { storage: () => storage, presets: { emaiglio: emaiglioMetamodel }, tools: emaiglioTools(projectId, storage) }
}

/** Runs the server for the project the command line names. */
export async function runEmaiglioServer(args: string[]): Promise<void> {
  if (args.length === 1 && (args[0] === '--version' || args[0] === '-v')) return runServer(args)
  const { emaiglio, rest } = splitArgs(args)
  const projectId = emaiglio['--emaiglio-project']
  if (!projectId) throw new Error(USAGE)
  const storage = await emaiglioFolderStorage(projectId, {
    command: emaiglio['--emaiglio-mcp'],
    args: emaiglio['--emaiglio-db'] ? ['--db', emaiglio['--emaiglio-db']] : [],
  })
  const named = rest.some((a) => a === '--folder' || a.startsWith('--folder='))
  const folder = join(homedir(), '.radical-emaiglio', projectId)
  if (!named) await mkdir(folder, { recursive: true })
  const metamodel = rest.some((a) => a === '--metamodel' || a.startsWith('--metamodel=')) ? [] : ['--metamodel', 'emaiglio']
  await runServer([...(named ? [] : ['--folder', folder]), ...metamodel, ...rest], emaiglioExtension(projectId, storage))
}
