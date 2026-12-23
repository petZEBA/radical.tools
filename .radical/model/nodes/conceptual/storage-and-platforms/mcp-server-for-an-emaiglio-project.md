---
id: "d1192af4-315c-4f1b-8845-d516c68cfd37"
type: "requirement"
label: "MCP server for an Emaiglio project"
action: "The MCP server shall keep the model of that Emaiglio project in Emaiglio, start a new one with the emaiglio metamodel unless --metamodel names another, keep its run state in a folder of its own for the project, and offer emaiglio_plan (the project's milestones, epics and tasks) and emaiglio_task_for_element (a task in the project for an element of the model) next to its own tools."
ears_type: "event-driven"
rationale: "An agent working on an Emaiglio project sees its architecture and its plan in one server, and turns elements into tasks without leaving it."
trigger: "radical-mcp-emaiglio is started with --emaiglio-project <id>"
---
