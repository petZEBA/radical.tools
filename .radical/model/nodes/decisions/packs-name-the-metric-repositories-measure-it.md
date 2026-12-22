---
id: "4cc20122-6aa8-431c-a2a8-7372ce7611f6"
type: "adr"
label: "Packs name the metric, repositories measure it"
alternatives: "The pack brings the sensor: it works in the one stack it was written for. The pack also brings a contract, a field of its own with examples that break and keep the rule, and a command proves each sensor on samples kept in the repository: it would catch a sensor that measures nothing, but adds a property, a command and folders of samples before anyone has asked for them. A metric for every rule, also those about behaviour: a number of failed calls says less than the test that makes them. Words only, as before: the check cannot judge them."
consequences: |
  - An imported rule says what number has to come out, the same in every repository; the script that counts it stays small and is the project's.
  - Nothing is added to the metamodel, the check or the CLI: conditions, baselines, reviews and own metrics exist.
  - A script that always writes 0 keeps a rule green. A person tries a new sensor once on something that breaks the rule.
  - A rule that a test checks still waits for the team to bind its test.
context: "A rule of a Hub pack says in words what to count. Only the few that a built-in sensor measures (GitHub's pull requests, Lighthouse) had a condition radical check can judge. The others came into a model without one, so every team or agent invented a name and a limit of its own, and until then the check had nothing to compare. A pack cannot bring the sensor: which one fits depends on the project's language, tools, folders, CI and access."
date: "2026-12-22"
decision: "Every rule of a pack is checked in one of three ways, and the pack says which by what it brings. A rule that counts something brings its condition: a metric with a fixed name and the limit, from the answers where one sets it (modules.cycles == 0, backup.age <= 24 h), or no more than the main branch has (<= baseline) where old violations may stay. It names no sensor unless a built-in one measures it. A rule kept by a person brings review(<rule>) passed. A rule about behaviour brings no condition: a test checks it, and the team binds its test, whose name a pack cannot know. A metric name means the same in every pack. In the repository a script, or a job of the pipeline, writes the number under that name (radical-metrics/1), or the team changes the condition to the metric of a sensor it has. Until then radical check reports the condition as not measured."
status: "accepted"
---
