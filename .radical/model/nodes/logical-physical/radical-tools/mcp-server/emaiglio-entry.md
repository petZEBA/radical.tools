---
id: "54beb310-161d-4239-b493-f113f5864d49"
type: "component"
label: "Emaiglio entry"
technology: "TypeScript"
---

apps/mcp/src/emaiglio.ts (the petZEBA fork), run by apps/mcp/src/emaiglioBin.ts, built as dist/emaiglio.js, bin radical-mcp-emaiglio: reads --emaiglio-project, --emaiglio-mcp and --emaiglio-db, opens emaiglioFolderStorage for the project and runs runServer with an extension: that storage, the emaiglio preset (Radical's governance metamodel under its own name) as the default for a new model, and the tools emaiglio_plan (read only) and emaiglio_task_for_element (writes a task to Emaiglio, not the model). The run state is in ~/.radical-emaiglio/<project id> unless --folder names one.
