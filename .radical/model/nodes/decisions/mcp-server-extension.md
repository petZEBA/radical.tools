---
id: "c62163c9-fcfd-4052-9e57-c9571582f8c9"
type: "adr"
label: "MCP server extension"
alternatives: "A fork editing folderModel.ts and index.ts: conflicts at every upstream merge. A plugin loaded from a path given on the command line: a module loader and its security questions for one known embedder. Emaiglio syncing a folder on disk to its database: two copies and a sync to keep right."
consequences: "A fork adds its storage, presets and tools as new files and a bin of its own; upstream changes to the server merge without conflict as long as these signatures hold. An extension tool goes through Forge's guard and the server's write path like the built-in ones. A storage without lock gets no write turn against other processes."
context: "Emaiglio keeps a Radical model per project in its own database and wants its own tools and metamodel, from a fork of radical.tools merged with upstream regularly. FolderModel opened the folder on disk in three places, PRESETS was a fixed object and the server's tools a fixed list, so every fork change would edit apps/mcp files upstream changes often."
date: "2026-12-21"
decision: "The MCP server takes one McpExtension (apps/mcp/src/folderModel.ts): storage(folder) giving the MdFolderStorage of the model's files, presets (more metamodels for a new model) and tools (a ToolDef plus a run over the same ToolRunContext as the built-in tools; readOnly ones write nothing and pass no Forge guard). runServer(args, extension), exported by apps/mcp/src/index.ts, starts the server; apps/mcp/src/bin.ts, built as dist/index.js, runs it without one. The folder stays the place of the run state (.state, check.json, Assay and Forge runs). An extension tool named as one of the server's is refused."
status: "accepted"
---
