import type { PackSpec } from '../../src/packSpec'
import { OWN_PARTS } from '../../triggers'

const spec: PackSpec = {
  id: 'concern-code-quality',
  name: 'Code quality',
  group: 'delivery',
  concern: 'code-quality',
  formerly: ['code-quality-gate', 'code-style', 'technical-debt'],
  trigger: OWN_PARTS,
  why: 'this code will be read and changed for years, so what counts as clean has to be decided.',
  on: [
    { SIZE: ['small', 'team', 'teams'] },
  ],
  practice: 'A tool, not a reviewer, decides whether code is clean. For what breaks the rules today: {{EXISTING}}.',
  words: ['lint', 'linter', 'static analysis', 'complexity', 'clean code', 'technical debt', 'code style'],
  because: 'People argue about style and tire of repeating it. A tool says the same thing every time, before anyone reads the code.',
  costs: 'The rules have to be agreed once, and a rule nobody believes in has to go.',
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
      id: 'lint',
      label: 'No new linter error',
      rule: 'Linter errors: {{EXISTING}}.',
      measured: 'Count the errors of the language\'s usual linter, with the rules kept in the repository. Where old ones may stay, the count of the main branch is the limit.',
      metrics: { key: 'EXISTING', by: { fix: 'code.linter-errors == 0', freeze: 'code.linter-errors <= baseline' } },
      characteristic: 'maintainability',
    },
    {
      id: 'complexity',
      label: 'Functions stay small',
      rule: 'Functions with a cyclomatic complexity over 15: {{EXISTING}}.',
      measured: 'Count the functions over the limit with the linter or a complexity tool, with the same limit.',
      metrics: { key: 'EXISTING', by: { fix: 'code.complex-functions == 0', freeze: 'code.complex-functions <= baseline' } },
      characteristic: 'maintainability',
    },
  ],
  sources: [
    { title: 'Google Engineering Practices: Code Review', url: 'https://google.github.io/eng-practices/review/' },
    { title: 'ISO/IEC 25010, Maintainability', url: 'https://iso25000.com/index.php/en/iso-25000-standards/iso-25010' },
  ],
}

export default spec
