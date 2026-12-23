---
id: "2aa3582e-3d6a-48c7-b000-8b3d2a5254f4"
type: "scenario"
label: "Model in an Emaiglio project"
given: "an Emaiglio MCP server for a project with no model files"
then: "the files are listed with stamps that move on every write, read back as written, and a refused path comes back as an error naming it"
when: "a model is written through emaiglioFolderStorage, one file rewritten and one removed"
---
