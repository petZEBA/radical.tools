---
id: "62903215-80eb-41a5-b687-b98915d7a5e3"
type: "scenario"
label: "Server with an extension"
given: "an extension with an in-memory storage, a preset and a tool of its own"
then: "the new model is written to the storage with the preset's metamodel, the tool is listed with the server's tools, its write is in the storage, and nothing of the model is written to the folder on disk"
when: "the MCP server is started with it on an empty storage and the agent calls the extension's tool and add_node"
---
