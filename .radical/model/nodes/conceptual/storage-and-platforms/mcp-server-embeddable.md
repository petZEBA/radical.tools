---
id: "d83d6009-e8cf-4561-ae6d-bba2f0506ad6"
type: "requirement"
label: "MCP server embeddable"
action: "The MCP server shall keep the model's files in the extension's storage instead of the folder on disk, offer the extension's metamodels as presets for a new model, and offer the extension's tools next to its own, each call of them reading and writing the model as its own tools do."
ears_type: "event-driven"
rationale: "A product that embeds Radical (Emaiglio keeps a model per project in its database) can then live as new files in a fork, and upstream merges do not conflict."
trigger: "a program starts the MCP server with an extension"
---
