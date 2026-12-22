import type { PackSpec } from '../../src/packSpec'
import { PAGES } from '../../triggers'

const spec: PackSpec = {
  id: 'concern-accessibility',
  name: 'Accessibility',
  group: 'interface',
  concern: 'accessibility',
  trigger: PAGES,
  applyTo: 'target',
  why: 'anyone may need to use its pages, so how accessible they are has to be decided.',
  on: [
    { USERS: ['public'] },
  ],
  practice: 'Everyone can use our pages, with a keyboard or a screen reader too: they meet WCAG 2.2 AA. For what does not today: {{EXISTING}}.',
  words: ['a11y', 'WCAG', 'screen reader', 'keyboard', 'contrast', 'European Accessibility Act'],
  because: 'One person in six lives with a disability. In the EU the law requires it of most services for consumers.',
  costs: 'Every new component has to work without a mouse before it is done.',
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
      id: 'automated',
      label: 'No new serious violation',
      rule: 'Critical and serious violations on the main pages, open dialogs and error messages included: {{EXISTING}}.',
      measured: 'Run axe-core on each page and state in the browser tests, and count what it finds. Where old ones may stay, the count of the main branch is the limit.',
      metrics: { key: 'EXISTING', by: { fix: 'a11y.violations == 0', freeze: 'a11y.violations <= baseline' } },
      characteristic: 'interaction-capability',
      holistic: true,
    },
    {
      id: 'keyboard',
      label: 'The keyboard is enough',
      rule: 'Every main journey can be finished with the keyboard alone, and it is always visible where you are.',
      measured: 'A browser test goes through each journey without a mouse and checks that the focus can be seen.',
      tested: true,
      characteristic: 'interaction-capability',
      holistic: true,
    },
    {
      id: 'person',
      label: 'A person has tried it',
      rule: 'At least every 180 days a person goes through the main journeys with a screen reader and at 400% zoom.',
      measured: 'Record the date, the journeys and what was found. Tools find only part of the problems.',
      characteristic: 'interaction-capability',
      every: '180d',
      manual: true,
      holistic: true,
    },
  ],
  sources: [
    { title: 'WCAG 2.2', url: 'https://www.w3.org/TR/WCAG22/' },
    { title: 'European Accessibility Act, Directive (EU) 2019/882', url: 'https://eur-lex.europa.eu/eli/dir/2019/882/oj' },
  ],
}

export default spec
