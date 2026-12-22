---
id: "9e072c50-0579-4c6b-8ed4-3f582edba368"
type: "scenario"
label: "Counted rule judged by any sensor"
given: "a model with the Module boundaries pack, answered that no old violation may stay"
then: "it reports the condition as not measured, then as failed, then as passed, and the rule names no sensor in any of them"
when: "radical check runs without a measurement, then with a measurement of the pack's metric that a script of the repository wrote, with a cycle and without one"
---
