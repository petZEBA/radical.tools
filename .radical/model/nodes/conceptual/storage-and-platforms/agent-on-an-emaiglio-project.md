---
id: "8d51a6b0-48ac-44ab-ab93-9ff24f9b3a85"
type: "scenario"
label: "Agent on an Emaiglio project"
given: "an Emaiglio project with a milestone, an epic and a task, and no model"
then: "the model is in the project with the emaiglio metamodel, the plan lists the milestone, epic and task, the new task names the system and the model is not written again; the folder of the run state holds no model file"
when: "the server is opened for it, the agent asks for the plan, adds a system and makes a task for the system"
---
