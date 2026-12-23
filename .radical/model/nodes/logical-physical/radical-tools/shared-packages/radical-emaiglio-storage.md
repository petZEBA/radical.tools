---
id: "1d8e9e95-fe2c-4f7b-94f1-f996647f0784"
type: "component"
label: "@radical/emaiglio-storage"
technology: "TypeScript, Node child_process, JSON-RPC over stdio"
---

packages/emaiglio-storage (the petZEBA fork): emaiglioFolderStorage(projectId, options) starts emaiglio-mcp (EMAIGLIO_MCP or the command given) and speaks MCP JSON-RPC to it line by line, giving the MdFolderStorage of @radical/common over its model_file tools. A tool error rejects the call; the server exiting rejects every call waiting. close() ends the child.
