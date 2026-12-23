// The model's files in an Emaiglio project (Emaiglio's ADR 0026): an
// MdFolderStorage over the model_file tools of Emaiglio's MCP server,
// emaiglio-mcp, started as a child process and spoken to in MCP's JSON-RPC,
// one message a line on stdin and stdout.

import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process'
import { createInterface } from 'node:readline'
import type { MdFolderStorage } from '@radical/common/formats/mdFolderSync'

export interface EmaiglioOptions {
  /** The emaiglio-mcp binary; else EMAIGLIO_MCP, else `emaiglio-mcp` on the PATH. */
  command?: string
  /** Its arguments, e.g. `['--db', path]`. */
  args?: string[]
}

/** The storage, and the server behind it: its other tools, and the call that ends it. */
export interface EmaiglioFolderStorage extends MdFolderStorage {
  /** A tool of emaiglio-mcp (get_plan, create_issue, …): its structured result, its error text as the error. */
  call<T>(name: string, args: Record<string, unknown>): Promise<T>
  close(): Promise<void>
}

const PROTOCOL_VERSION = '2025-06-18'

interface ToolResult {
  isError?: boolean
  content?: Array<{ type: string; text?: string }>
  structuredContent?: unknown
}

/** One emaiglio-mcp child: requests by id, answers matched as they come. */
class Connection {
  private next = 1
  private readonly waiting = new Map<number, { resolve: (value: unknown) => void; reject: (error: Error) => void }>()
  private ended: Error | null = null
  private stderr = ''

  constructor(private readonly child: ChildProcessWithoutNullStreams) {
    createInterface({ input: child.stdout }).on('line', (line) => this.answer(line))
    child.stderr.on('data', (chunk: Buffer) => { this.stderr = (this.stderr + chunk.toString()).slice(-2000) })
    const end = (error: Error) => {
      if (this.ended) return
      this.ended = error
      for (const call of this.waiting.values()) call.reject(error)
      this.waiting.clear()
    }
    child.on('error', (error) => end(new Error(`emaiglio-mcp could not be started: ${error.message}`)))
    child.on('exit', (code) => end(new Error(`emaiglio-mcp ended (exit ${code ?? 'signal'})${this.stderr ? `: ${this.stderr.trim()}` : ''}`)))
  }

  private answer(line: string): void {
    if (!line.trim()) return
    let message: { id?: number; result?: unknown; error?: { message?: string } }
    try {
      message = JSON.parse(line) as typeof message
    } catch {
      return
    }
    const call = message.id === undefined ? undefined : this.waiting.get(message.id)
    if (!call) return
    this.waiting.delete(message.id!)
    if (message.error) call.reject(new Error(`emaiglio-mcp: ${message.error.message ?? 'error'}`))
    else call.resolve(message.result)
  }

  request(method: string, params: unknown): Promise<unknown> {
    if (this.ended) return Promise.reject(this.ended)
    const id = this.next++
    return new Promise((resolve, reject) => {
      this.waiting.set(id, { resolve, reject })
      this.child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`)
    })
  }

  notify(method: string): void {
    if (!this.ended) this.child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', method })}\n`)
  }

  /** A tool's structured result; its error text, when it failed, as the error. */
  async call<T>(name: string, args: Record<string, unknown>): Promise<T> {
    const result = await this.request('tools/call', { name, arguments: args }) as ToolResult
    if (result.isError) throw new Error(`${name}: ${result.content?.map((c) => c.text ?? '').join(' ') || 'failed'}`)
    return result.structuredContent as T
  }

  async close(): Promise<void> {
    if (this.ended) return
    const exited = new Promise<void>((resolve) => this.child.once('exit', () => resolve()))
    this.child.stdin.end()
    await exited
  }
}

/** The model's files in Emaiglio project `projectId`, through a new emaiglio-mcp. */
export async function emaiglioFolderStorage(projectId: string, options: EmaiglioOptions = {}): Promise<EmaiglioFolderStorage> {
  const command = options.command ?? process.env.EMAIGLIO_MCP ?? 'emaiglio-mcp'
  const connection = new Connection(spawn(command, options.args ?? [], { stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true }))
  try {
    await connection.request('initialize', {
      protocolVersion: PROTOCOL_VERSION,
      capabilities: {},
      clientInfo: { name: 'radical-emaiglio-storage', version: '1' },
    })
    connection.notify('notifications/initialized')
    // An unknown project fails here, before the server writes a new model.
    await connection.call('model_file_list', { projectId })
  } catch (error) {
    await connection.close()
    throw error
  }
  return {
    list: async () => (await connection.call<{ files: Record<string, string> }>('model_file_list', { projectId })).files,
    read: async (path) => (await connection.call<{ content: string }>('model_file_read', { projectId, path })).content,
    write: async (path, content) => (await connection.call<{ stamp: string }>('model_file_write', { projectId, path, content })).stamp,
    remove: async (path) => { await connection.call('model_file_remove', { projectId, path }) },
    call: (name, args) => connection.call(name, args),
    close: () => connection.close(),
  }
}
