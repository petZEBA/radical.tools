---
id: "0729f37a-b654-4da5-9e85-12573abe4a11"
type: "fitness-fn"
label: "Extension reaches the server"
cadence: "triggered"
characteristic: "maintainability"
invocation: "automated"
scope: "atomic"
trigger: "pull-request"
---

apps/mcp/src/extension.test.ts opens a model with an McpExtension (an in-memory storage, a preset, a read-only and a writing tool) and checks that the model is started with the preset and read and written only through the storage, that the tools are listed with the server's and hinted read-only as marked, that a writing tool goes through the server's write path, and that a tool named as one of the server's or an unknown preset is refused.

Threshold: the tests pass.
