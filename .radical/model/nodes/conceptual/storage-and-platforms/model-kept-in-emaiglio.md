---
id: "8d670218-f801-4b91-9735-378b1efc594b"
type: "requirement"
label: "Model kept in Emaiglio"
action: "The MCP server shall read and write the model's files in that project of Emaiglio's database through Emaiglio's MCP server (model_file_list, model_file_read, model_file_write, model_file_remove), and report a tool error Emaiglio returns as the failure of the read or write."
ears_type: "event-driven"
rationale: "Emaiglio keeps a model per project with its backups and exports; the fork reaches it the way agents do, as a child process over stdio, not through its database file."
trigger: "the MCP server is started with emaiglioFolderStorage for an Emaiglio project"
---
