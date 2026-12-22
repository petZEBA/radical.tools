import type { PackSpec } from '../../src/packSpec'
import { OWN_PARTS } from '../../triggers'

const spec: PackSpec = {
  id: 'concern-module-boundaries',
  name: 'Module boundaries',
  group: 'delivery',
  concern: 'module-boundaries',
  trigger: OWN_PARTS,
  why: 'several people change this code, so what may use what inside it has to be decided.',
  on: [
    { SIZE: ['team', 'teams'] },
  ],
  practice: 'Modules use each other only through their public API, and never in a cycle. For what breaks this today: {{EXISTING}}.',
  words: ['architecture', 'cycles', 'coupling', 'imports', 'layers', 'packages', 'monorepo', 'modular monolith'],
  because: 'Modules in a cycle cannot be changed, tested or released apart. An import around the API turns every inner detail into a promise.',
  costs: 'Sharing something means putting it in an API first. Your repository has to say what a module is: a package, a folder or a project.',
  questions: [
    {
      key: 'EXISTING',
      title: 'What is there already',
      label: 'What about the violations that are there already?',
      default: 'freeze',
      options: [
        { value: 'fix', label: 'none is allowed, old or new', description: 'Few of them are left, or the project is new.' },
        {
          value: 'freeze',
          label: 'the old ones may only go down, and no new one is allowed',
          description: 'There is existing code; the count today is the limit, and it falls with time.',
        },
      ],
    },
  ],
  rules: [
    {
      id: 'cycles',
      label: 'No new cycle',
      rule: 'Dependency cycles between modules: {{EXISTING}}.',
      measured: 'Count the cycles in the import graph with a tool for your language, for example dependency-cruiser, ArchUnit or import-linter. Where old ones may stay, the count of the main branch is the limit.',
      metrics: { key: 'EXISTING', by: { fix: 'modules.cycles == 0', freeze: 'modules.cycles <= baseline' } },
      characteristic: 'maintainability',
    },
    {
      id: 'api-only',
      label: 'No way around the API',
      rule: 'Imports of another module\'s internals: {{EXISTING}}.',
      measured: 'Count, in the same graph, the imports that reach into another module past its public API, with the same limit.',
      metrics: { key: 'EXISTING', by: { fix: 'modules.internal-imports == 0', freeze: 'modules.internal-imports <= baseline' } },
      characteristic: 'maintainability',
    },
  ],
  sources: [
    { title: 'Design Principles and Design Patterns, Robert C. Martin', url: 'https://objectmentor.com/resources/articles/Principles_and_Patterns.pdf' },
    { title: 'Building Evolutionary Architectures', url: 'https://evolutionaryarchitecture.com/' },
  ],
}

export default spec
